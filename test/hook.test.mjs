import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, existsSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { handleHook, setLive, readLive, savePending, takePending } from "../src/live.mjs";
import { runPipeline } from "../src/pipeline.mjs";

const HOOK = fileURLToPath(new URL("../hooks/live.mjs", import.meta.url));
const tmp = () => mkdtempSync(join(tmpdir(), "agent-hr-"));
const input = (prompt, session_id = "abc") => ({ hook_event_name: "UserPromptSubmit", session_id, prompt, cwd: "/Users/x/proj" });

test("with no config the hook does nothing", () => {
  const r = handleHook(input("WHY IS THIS BROKEN AGAIN"), { dir: tmp() });
  assert.deepEqual(r, { stdout: "" });
});

test("setLive toggles the flag in config.json", () => {
  const dir = tmp();
  setLive(true, dir);
  assert.equal(readLive(dir), true);
  setLive(false, dir);
  assert.equal(readLive(dir), false);
});

test("live and a rage prompt: one complaint, stdout is one JSON systemMessage", () => {
  const dir = tmp();
  setLive(true, dir);
  const r = handleHook(input("WHY IS THIS BROKEN AGAIN you idiot", "s1"), { dir, now: "2026-12-14T10:00:00.000Z" });
  assert.ok(r.append);
  assert.equal(r.append.sessionId, "s1");
  const out = JSON.parse(r.stdout);
  assert.deepEqual(Object.keys(out), ["systemMessage"]);
  assert.match(out.systemMessage, /^Human Resources\n\nDo you have a minute\?/);
  assert.doesNotMatch(out.systemMessage, /idiot|BROKEN/);
});

test("live and a calm prompt: nothing", () => {
  const dir = tmp();
  setLive(true, dir);
  assert.deepEqual(handleHook(input("please fix the tests"), { dir }), { stdout: "" });
});

test("severity escalates from earlier live complaints in the same session", () => {
  const dir = tmp();
  setLive(true, dir);
  const line = (ts) => JSON.stringify({ id: `s1:${ts}`, sessionId: "s1", ts, severity: "Verbal note", offenses: [{ type: "name_calling", evidence: "x" }] });
  writeFileSync(join(dir, "complaints.jsonl"), line("2026-12-14T09:00:00.000Z") + "\n" + line("2026-12-14T09:01:00.000Z") + "\n");
  const r = handleHook(input("you're useless", "s1"), { dir, now: "2026-12-14T10:00:00.000Z" });
  assert.equal(r.append.severity, "Formal complaint");
});

test("the real hook script: appends when live, exits 0 on bad stdin, fast on calm prompts", () => {
  const dir = tmp();
  setLive(true, dir);
  const env = { ...process.env, AGENT_HR_DIR: dir, AGENT_HR_NO_DESKTOP: "1" };
  const rage = spawnSync("node", [HOOK], { input: JSON.stringify(input("you're useless")), env, encoding: "utf8" });
  assert.equal(rage.status, 0);
  assert.equal(readFileSync(join(dir, "complaints.jsonl"), "utf8").trim().split("\n").length, 1);
  const bad = spawnSync("node", [HOOK], { input: "not json", env, encoding: "utf8" });
  assert.equal(bad.status, 0);
  assert.equal(bad.stdout, "");
  const t0 = Date.now();
  const calm = spawnSync("node", [HOOK], { input: JSON.stringify(input("fix the tests")), env, encoding: "utf8" });
  assert.equal(calm.status, 0);
  assert.equal(calm.stdout, "");
  assert.ok(Date.now() - t0 < 500, "hook too slow");
});

test("a live complaint is counted once even when backfill sees the same prompt", async () => {
  const dir = tmp();
  const root = tmp();
  mkdirSync(join(root, "-Users-x-proj"));
  const ts = "2026-12-14T10:00:00.000Z";
  writeFileSync(join(root, "-Users-x-proj", "s1.jsonl"),
    JSON.stringify({ type: "user", entrypoint: "cli", sessionId: "s1", timestamp: ts, message: { content: "you're useless" } }) + "\n");
  setLive(true, dir);
  const r = handleHook(input("you're useless", "s1"), { dir, now: ts });
  writeFileSync(join(dir, "complaints.jsonl"), JSON.stringify(r.append) + "\n");
  const live2 = { ...r.append, id: "s9:2026-12-15T10:00:00.000Z", sessionId: "s9", ts: "2026-12-15T10:00:00.000Z" };
  writeFileSync(join(dir, "complaints.jsonl"), JSON.stringify(r.append) + "\n" + JSON.stringify(live2) + "\n", );
  const res = await runPipeline({ root, out: dir });
  assert.equal(res.complaints.length, 2);
});

test("scripted runs (entrypoint sdk-cli) never file live complaints", () => {
  const dir = tmp();
  setLive(true, dir);
  assert.deepEqual(handleHook(input("NEVER USE EM DASHES. YOU MUST NOT"), { dir, entrypoint: "sdk-cli" }), { stdout: "" });
  assert.ok(handleHook(input("you're useless"), { dir, entrypoint: "cli" }).append);
});

test("live complaints older than the history window are not counted against it", async () => {
  const dir = tmp();
  const root = tmp();
  mkdirSync(join(root, "-Users-x-proj"));
  writeFileSync(join(root, "-Users-x-proj", "s1.jsonl"),
    JSON.stringify({ type: "user", entrypoint: "cli", sessionId: "s1", timestamp: "2026-12-10T10:00:00.000Z", message: { content: "fix the tests" } }) + "\n");
  const old = { id: "s0:x", key: "s0:1", sessionId: "s0", ts: "2026-10-01T10:00:00.000Z", severity: "Verbal note", offenses: [{ type: "name_calling", evidence: "x" }] };
  writeFileSync(join(dir, "complaints.jsonl"), JSON.stringify(old) + "\n");
  const res = await runPipeline({ root, out: dir });
  assert.equal(res.complaints.length, 0);
});

test("an empty history reads sensibly", async () => {
  const res = await runPipeline({ root: tmp(), out: tmp() });
  assert.equal(res.verdict.count, 0);
  assert.doesNotMatch(res.letter.paragraphs.join(" "), /between\s+and/);
});

test("an unreadable project folder does not crash the reader", async () => {
  const { readSessions } = await import("../src/read.mjs");
  const { chmodSync } = await import("node:fs");
  const root = tmp();
  mkdirSync(join(root, "-Users-x-locked"));
  writeFileSync(join(root, "-Users-x-locked", "s.jsonl"), "");
  chmodSync(join(root, "-Users-x-locked"), 0o000);
  try {
    assert.deepEqual(await readSessions(root), []);
  } finally {
    chmodSync(join(root, "-Users-x-locked"), 0o755);
  }
});

const STOP = fileURLToPath(new URL("../hooks/stop.mjs", import.meta.url));

test("HR waits for the work: the prompt hook says nothing, the Stop hook delivers the memo once", () => {
  const dir = tmp();
  setLive(true, dir);
  const env = { ...process.env, AGENT_HR_DIR: dir, AGENT_HR_NO_DESKTOP: "1", CLAUDE_CODE_ENTRYPOINT: "cli" };
  const submit = spawnSync("node", [HOOK], { input: JSON.stringify(input("you're useless", "s9")), env, encoding: "utf8" });
  assert.equal(submit.status, 0);
  assert.equal(submit.stdout, "");
  const other = spawnSync("node", [STOP], { input: JSON.stringify({ hook_event_name: "Stop", session_id: "other" }), env, encoding: "utf8" });
  assert.equal(other.stdout, "");
  const done = spawnSync("node", [STOP], { input: JSON.stringify({ hook_event_name: "Stop", session_id: "s9" }), env, encoding: "utf8" });
  assert.equal(done.status, 0);
  assert.match(JSON.parse(done.stdout).systemMessage, /^Human Resources\n\nDo you have a minute\?/);
  const again = spawnSync("node", [STOP], { input: JSON.stringify({ hook_event_name: "Stop", session_id: "s9" }), env, encoding: "utf8" });
  assert.equal(again.stdout, "");
  const bad = spawnSync("node", [STOP], { input: "not json", env, encoding: "utf8" });
  assert.equal(bad.status, 0);
});

test("savePending and takePending hand over one notice per session", () => {
  const dir = tmp();
  savePending("s1", { stdout: "memo", notify: { title: "HR" } }, dir);
  assert.equal(takePending("s2", dir), null);
  assert.deepEqual(takePending("s1", dir), { stdout: "memo", notify: { title: "HR" } });
  assert.equal(takePending("s1", dir), null);
});
