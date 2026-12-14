import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, mkdirSync, chmodSync, statSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync, execFileSync } from "node:child_process";
import { privateDir, writePrivate, appendPrivate } from "../src/private.mjs";
import { setLive, savePending } from "../src/live.mjs";
import { setNotify } from "../src/notify.mjs";

const mode = (p) => statSync(p).mode & 0o777;
const tmp = () => mkdtempSync(join(tmpdir(), "agent-hr-priv-"));
const HOOK = fileURLToPath(new URL("../hooks/live.mjs", import.meta.url));
const BIN = fileURLToPath(new URL("../bin/agent-hr.mjs", import.meta.url));
const ROOT = fileURLToPath(new URL("./fixtures/projects", import.meta.url));

test("privateDir creates a folder only the owner can open", () => {
  const d = join(tmp(), "hr");
  privateDir(d);
  assert.equal(mode(d), 0o700);
});

test("privateDir locks a folder an older version left open", () => {
  const d = join(tmp(), "hr");
  mkdirSync(d, { mode: 0o755 });
  chmodSync(d, 0o755);
  privateDir(d);
  assert.equal(mode(d), 0o700);
});

test("writePrivate creates and locks files, including ones that were open", () => {
  const d = tmp();
  const f = join(d, "a.html");
  writePrivate(f, "x");
  assert.equal(mode(f), 0o600);
  writeFileSync(f, "old");
  chmodSync(f, 0o644);
  writePrivate(f, "new");
  assert.equal(mode(f), 0o600);
  assert.equal(readFileSync(f, "utf8"), "new");
});

test("appendPrivate appends and locks the log", () => {
  const d = tmp();
  const f = join(d, "complaints.jsonl");
  writeFileSync(f, "1\n");
  chmodSync(f, 0o644);
  appendPrivate(f, "2\n");
  assert.equal(mode(f), 0o600);
  assert.equal(readFileSync(f, "utf8"), "1\n2\n");
});

test("config and pending memos are private", () => {
  const d = join(tmp(), "hr");
  setLive(true, d);
  setNotify(false, d);
  savePending("s1", { stdout: "x" }, d);
  assert.equal(mode(d), 0o700);
  assert.equal(mode(join(d, "config.json")), 0o600);
  assert.equal(mode(join(d, "pending")), 0o700);
  assert.equal(mode(join(d, "pending", "s1.json")), 0o600);
});

test("the live hook writes the complaint log privately", () => {
  const d = join(tmp(), "hr");
  setLive(true, d);
  const input = { hook_event_name: "UserPromptSubmit", session_id: "p1", prompt: "you're useless", cwd: "/tmp/x" };
  const env = { ...process.env, AGENT_HR_DIR: d, AGENT_HR_NO_DESKTOP: "1" };
  const r = spawnSync("node", [HOOK], { input: JSON.stringify(input), env, encoding: "utf8" });
  assert.equal(r.status, 0);
  assert.equal(mode(join(d, "complaints.jsonl")), 0o600);
});

test("the personnel file and letter are private", () => {
  const d = join(tmp(), "hr");
  execFileSync("node", [BIN, "--root", ROOT, "--out", d, "--no-open"], { encoding: "utf8", env: { ...process.env, CODEX_HOME: "/nonexistent-agent-hr-codex" } });
  assert.equal(mode(d), 0o700);
  assert.equal(mode(join(d, "index.html")), 0o600);
  assert.equal(mode(join(d, "letter.html")), 0o600);
});
