#!/usr/bin/env node
// Builds a made-up session history and renders it, for the README screenshots.
// Usage: node scripts/demo.mjs <outdir>
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const out = process.argv[2] ?? "demo-out";
const root = join(out, "projects");
rmSync(out, { recursive: true, force: true });
const calm = ["add a dark mode toggle", "write tests for the parser", "rename this to fetchUser", "what does this regex do", "ship it", "can you explain this error", "update the README", "make the button bigger"];
const rage = [
  ["checkout-app", "WHY DID YOU DELETE MY MIGRATIONS"],
  ["checkout-app", "I told you three times, do not touch the config!!!"],
  ["checkout-app", "you're useless, read the error"],
  ["checkout-app", "wtf are you doing to my tests"],
  ["blog", "for the last time, use tabs"],
  ["blog", "are you serious right now?!"],
  ["api", "STOP. DO NOT REFACTOR THE WHOLE THING AGAIN"],
  ["api", "how many times do I have to say it???"],
];
let t = Date.parse("2026-11-20T09:00:00Z");
const write = (project, session, texts) => {
  mkdirSync(join(root, `-Users-alex-${project}`), { recursive: true });
  const lines = texts.map((text) => {
    t += 37 * 60 * 1000;
    return JSON.stringify({ type: "user", entrypoint: "cli", sessionId: session, timestamp: new Date(t).toISOString(), message: { content: text } });
  });
  writeFileSync(join(root, `-Users-alex-${project}`, `${session}.jsonl`), lines.join("\n") + "\n");
};
let i = 0;
for (const [project, text] of rage) write(project, `demo-${i++}`, [...calm.slice(0, 5), text, ...calm.slice(5)]);
const bin = fileURLToPath(new URL("../bin/agent-hr.mjs", import.meta.url));
process.stdout.write(execFileSync("node", [bin, "--root", root, "--out", out, "--no-open", "--employee", "Alex"], { encoding: "utf8", env: { ...process.env, AGENT_HR_DIR: out } }));
