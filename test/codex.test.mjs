import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readCodex } from "../src/read-codex.mjs";
import { codexHooks, installCodexHooks, removeCodexHooks } from "../src/codex-hooks.mjs";
import { fileComplaints } from "../src/complaints.mjs";
import { renderFile } from "../src/render.mjs";
import { verdict, letter } from "../src/verdict.mjs";
import { runPipeline } from "../src/pipeline.mjs";
import { handleHook, setLive } from "../src/live.mjs";

const tmp = () => mkdtempSync(join(tmpdir(), "agent-hr-codex-"));
const BIN = fileURLToPath(new URL("../bin/agent-hr.mjs", import.meta.url));
const ROOT = fileURLToPath(new URL("..", import.meta.url));

// A made-up Codex home: history.jsonl holds typed prompts; each session file starts with its cwd.
function codexHome() {
  const home = tmp();
  const s1 = "01a00000-0000-7000-8000-000000000001";
  const s2 = "01a00000-0000-7000-8000-000000000002";
  writeFileSync(join(home, "history.jsonl"), [
    { session_id: s1, ts: 1796000000, text: "add a dark mode toggle" },
    { session_id: s1, ts: 1796000100, text: "WHY DID YOU DELETE MY MIGRATIONS!!!" },
    { session_id: s2, ts: 1796000200, text: "   " },
    { session_id: s2, ts: 1796000300, text: "you're useless, read the error" },
  ].map((o) => JSON.stringify(o)).join("\n") + "\n");
  const day = join(home, "sessions", "2026", "12", "01");
  mkdirSync(day, { recursive: true });
  writeFileSync(join(day, `rollout-2026-12-01T10-00-00-${s1}.jsonl`), JSON.stringify({ type: "session_meta", payload: { id: s1, cwd: "/Users/alex/checkout-app", originator: "codex-tui" } }) + "\n");
  writeFileSync(join(day, `rollout-2026-12-01T11-00-00-${s2}.jsonl`), JSON.stringify({ type: "session_meta", payload: { id: s2, cwd: "/Users/alex/blog", originator: "codex-tui" } }) + "\n");
  return { home, s1, s2 };
}

test("readCodex reads typed prompts from history.jsonl, with each session's project", async () => {
  const { home, s1, s2 } = codexHome();
  const p = await readCodex(home);
  assert.equal(p.length, 3);
  assert.deepEqual(p[1], { text: "WHY DID YOU DELETE MY MIGRATIONS!!!", ts: new Date(1796000100 * 1000).toISOString(), project: "checkout-app", sessionId: s1, agent: "Codex" });
  assert.equal(p[2].project, "blog");
  assert.equal(p[2].sessionId, s2);
  assert.equal((await readCodex(home, { since: new Date(1796000250 * 1000).toISOString() })).length, 1);
  assert.deepEqual(await readCodex(join(home, "missing")), []);
});

test("each incident report names the agent that filed it", () => {
  const prompts = [
    { text: "you're useless", ts: "2026-12-01T10:00:00Z", project: "blog", sessionId: "c1", agent: "Codex" },
    { text: "WHY IS THIS BROKEN AGAIN!!!", ts: "2026-12-01T11:00:00Z", project: "-Users-x-shop", sessionId: "k1", agent: "Claude Code" },
  ];
  const complaints = fileComplaints(prompts);
  assert.deepEqual(complaints.map((c) => c.agent), ["Codex", "Claude Code"]);
  const v = verdict(complaints, 10, { from: "2026-12-01", to: "2026-12-01" });
  const html = renderFile({ prompts, complaints, verdict: v, letter: letter(v), employee: "alex" });
  assert.match(html, /Reporting employee<\/span><span class="typed">Codex</);
  assert.match(html, /Reporting employee<\/span><span class="typed">Claude Code</);
});

test("the pipeline files one personnel file across Claude Code and Codex", async () => {
  const { home } = codexHome();
  const out = tmp();
  const r = await runPipeline({ root: join(tmp(), "no-claude"), codexHome: home, out });
  assert.equal(r.prompts.length, 3);
  assert.equal(r.complaints.length, 2);
  assert.ok(r.complaints.every((c) => c.agent === "Codex"));
});

test("Codex hooks are added to hooks.json beside the user's own, once, and removed cleanly", () => {
  const home = tmp();
  const mine = { type: "command", command: "echo mine" };
  writeFileSync(join(home, "hooks.json"), JSON.stringify({ hooks: { Stop: [{ hooks: [mine] }] } }));
  installCodexHooks(home, "/opt/agent hr");
  installCodexHooks(home, "/opt/agent hr");
  const h = JSON.parse(readFileSync(join(home, "hooks.json"), "utf8")).hooks;
  assert.equal(h.UserPromptSubmit.length, 1);
  assert.equal(h.UserPromptSubmit[0].hooks[0].command, 'node "/opt/agent hr/hooks/live.mjs" --agent codex');
  assert.equal(h.Stop.length, 2);
  assert.deepEqual(h.Stop[0].hooks[0], mine);
  assert.equal(h.Stop[1].hooks[0].command, 'node "/opt/agent hr/hooks/stop.mjs" --agent codex');
  assert.equal(codexHooks(home), true);
  removeCodexHooks(home);
  const after = JSON.parse(readFileSync(join(home, "hooks.json"), "utf8")).hooks;
  assert.deepEqual(after, { Stop: [{ hooks: [mine] }] });
  assert.equal(codexHooks(home), false);
});

test("a Codex hook files under Codex, takes a thread id, and ignores scripted runs", () => {
  const dir = tmp();
  setLive(true, dir);
  const r = handleHook({ thread_id: "t9", prompt: "you're useless" }, { dir, agent: "Codex", entrypoint: undefined });
  assert.equal(r.append.agent, "Codex");
  assert.equal(r.append.sessionId, "t9");
  const quiet = handleHook({ thread_id: "t9", prompt: "you're useless" }, { dir, agent: "Codex", nonInteractive: "1" });
  assert.deepEqual(quiet, { stdout: "" });
});

test("agent-hr codex on registers the hooks and says how to approve them; off removes them", () => {
  const home = tmp();
  const dir = tmp();
  const env = { ...process.env, CODEX_HOME: home, AGENT_HR_DIR: dir };
  const on = execFileSync("node", [BIN, "codex", "on"], { encoding: "utf8", env });
  assert.match(on, /\/hooks/);
  assert.equal(codexHooks(home), true);
  assert.equal(JSON.parse(readFileSync(join(dir, "config.json"), "utf8")).live, true);
  assert.match(execFileSync("node", [BIN, "codex", "status"], { encoding: "utf8", env }), /on/);
  execFileSync("node", [BIN, "codex", "off"], { encoding: "utf8", env });
  assert.equal(codexHooks(home), false);
});

test("the Codex manifest and its hr skill ship with the plugin, at the package version", () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  const manifest = JSON.parse(readFileSync(join(ROOT, "plugin.json"), "utf8"));
  assert.equal(manifest.name, "agent-hr");
  assert.equal(manifest.version, pkg.version);
  assert.equal(manifest.skills, "./codex/skills/");
  const skill = readFileSync(join(ROOT, "codex/skills/hr/SKILL.md"), "utf8");
  assert.match(skill, /^---\nname: hr\n/);
  assert.match(skill, /bin\/agent-hr\.mjs/);
  assert.ok(!existsSync(join(ROOT, "skills")), "a root skills/ folder would also load in Claude Code");
});

test("the real hook script files a Codex complaint from Codex's hook input", () => {
  const dir = tmp();
  setLive(true, dir);
  const env = { ...process.env, AGENT_HR_DIR: dir, AGENT_HR_NO_DESKTOP: "1" };
  delete env.CODEX_NON_INTERACTIVE;
  delete env.CLAUDE_CODE_ENTRYPOINT;
  const r = spawnSync("node", [join(ROOT, "hooks/live.mjs"), "--agent", "codex"], { input: JSON.stringify({ hook_event_name: "UserPromptSubmit", session_id: "c7", prompt: "you're useless", cwd: "/Users/a/blog" }), env, encoding: "utf8" });
  assert.equal(r.status, 0);
  const log = readFileSync(join(dir, "complaints.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  assert.equal(log[0].agent, "Codex");
  assert.equal(log[0].project, "blog");
});

test("a session file whose first line is huge still gives its project", async () => {
  const { home } = codexHome();
  const s3 = "01a00000-0000-7000-8000-000000000003";
  const day = join(home, "sessions", "2026", "12", "02");
  mkdirSync(day, { recursive: true });
  const meta = { timestamp: "x", type: "session_meta", payload: { session_id: s3, id: s3, cwd: "/Users/alex/api", base_instructions: { text: "x".repeat(200000) } } };
  writeFileSync(join(day, `rollout-2026-12-02T10-00-00-${s3}.jsonl`), JSON.stringify(meta) + "\n");
  writeFileSync(join(home, "history.jsonl"), JSON.stringify({ session_id: s3, ts: 1796000400, text: "STOP. DO NOT TOUCH THE CONFIG" }) + "\n");
  const [p] = await readCodex(home);
  assert.equal(p.project, "api");
});

test("a Codex memo tells you what to ask Codex, never the Claude Code command", async () => {
  const { chatNotice, notification } = await import("../src/notify.mjs");
  const memo = chatNotice("Verbal note", "Codex");
  assert.match(memo, /Ask Codex to open your HR file to review your confidential personnel file\./);
  assert.doesNotMatch(memo, /agent-hr:hr/);
  assert.equal(notification("Verbal note", { agent: "Codex" }).message, "A colleague has raised a concern about a recent interaction. Ask Codex to open your HR file.");
  assert.match(chatNotice("Verbal note"), /Please run \/agent-hr:hr/);
  const dir = tmp();
  setLive(true, dir);
  const r = handleHook({ session_id: "c1", prompt: "you're useless" }, { dir, agent: "Codex" });
  assert.doesNotMatch(JSON.parse(r.stdout).systemMessage, /agent-hr:hr/);
  assert.match(r.notify.message, /Ask Codex/);
});
