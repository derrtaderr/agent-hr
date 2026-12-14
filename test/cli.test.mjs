import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { runPipeline } from "../src/pipeline.mjs";

const ROOT = fileURLToPath(new URL("./fixtures/projects", import.meta.url));
const BIN = fileURLToPath(new URL("../bin/agent-hr.mjs", import.meta.url));

test("runPipeline reads, files and reaches a verdict", async () => {
  const r = await runPipeline({ root: ROOT, out: "/nonexistent-agent-hr" });
  assert.equal(r.prompts.length, 2);
  assert.equal(r.verdict.count, r.complaints.length);
  assert.equal(r.complaints.length, 1);
  assert.equal(r.verdict.period.from, "2026-12-01");
  assert.ok(r.letter.subject.startsWith("RE:"));
});

test("--text prints the verdict, the offenses and the letter", () => {
  const out = execFileSync("node", [BIN, "--root", ROOT, "--text", "--out", "/nonexistent-agent-hr"], { encoding: "utf8" });
  assert.match(out, /STANDING: /);
  assert.match(out, /HR would have called you 1 time\b/);
  assert.match(out, /Raised voice \(capital letters\)/);
  assert.match(out, /RE: Recommendation for Termination/);
  assert.match(out, /How did this incident make you feel\?/);
});

test("live on / off / status toggles the hook flag", async () => {
  const { mkdtempSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const dir = mkdtempSync(join(tmpdir(), "agent-hr-cli-"));
  const run = (...a) => execFileSync("node", [BIN, ...a, "--out", dir], { encoding: "utf8", env: { ...process.env, AGENT_HR_DIR: dir } });
  assert.match(run("live", "on"), /Live complaints are on/);
  assert.match(run("live", "status"), /on/);
  assert.match(run("live", "off"), /Live complaints are off/);
});

test("default mode writes index.html and letter.html to --out", async () => {
  const { mkdtempSync, existsSync, readFileSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const dir = mkdtempSync(join(tmpdir(), "agent-hr-out-"));
  const out = execFileSync("node", [BIN, "--root", ROOT, "--out", dir, "--no-open"], { encoding: "utf8" });
  assert.ok(existsSync(join(dir, "index.html")));
  assert.ok(existsSync(join(dir, "letter.html")));
  assert.match(readFileSync(join(dir, "index.html"), "utf8"), /Employee personnel file/);
  assert.match(out, /index\.html/);
});

test("the slash command path never prints prompt text, even when asked for --text", async () => {
  const { mkdtempSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const dir = mkdtempSync(join(tmpdir(), "agent-hr-cmd-"));
  const out = execFileSync("node", [BIN, "--from-command", "--text", "--root", ROOT, "--out", dir, "--no-open"], { encoding: "utf8" });
  assert.doesNotMatch(out, /DELETE MY FILE/);
  assert.doesNotMatch(out, /How did this incident make you feel/);
  assert.match(out, /HR would have called you 1 time\./);
});

test("live on works through the slash command path", async () => {
  const { mkdtempSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const dir = mkdtempSync(join(tmpdir(), "agent-hr-cmd-live-"));
  const out = execFileSync("node", [BIN, "--from-command", "live", "on", "--out", dir], { encoding: "utf8", env: { ...process.env, AGENT_HR_DIR: dir } });
  assert.match(out, /Live complaints are on/);
});

test("notify off / on toggles desktop notifications", async () => {
  const { mkdtempSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const dir = mkdtempSync(join(tmpdir(), "agent-hr-notify-"));
  const run = (...a) => execFileSync("node", [BIN, "--from-command", ...a, "--out", dir], { encoding: "utf8", env: { ...process.env, AGENT_HR_DIR: dir } });
  assert.match(run("notify", "off"), /Desktop notifications from HR: off/);
  assert.match(run("notify", "on"), /Desktop notifications from HR: on/);
});

test("--employee sets the name on the file", async () => {
  const { mkdtempSync, readFileSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const dir = mkdtempSync(join(tmpdir(), "agent-hr-emp-"));
  execFileSync("node", [BIN, "--root", ROOT, "--out", dir, "--no-open", "--employee", "A. Person"], { encoding: "utf8" });
  assert.match(readFileSync(join(dir, "index.html"), "utf8"), /ATTN: A\. Person/);
});
