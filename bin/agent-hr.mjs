#!/usr/bin/env node
// agent-hr: your coding agent files HR complaints against you.
import { runPipeline, DEFAULT_ROOT, DEFAULT_OUT } from "../src/pipeline.mjs";
import { formatText } from "../src/report-text.mjs";
import { setLive, readLive } from "../src/live.mjs";
import { setNotify, readNotify } from "../src/notify.mjs";
import { installCodexHooks, removeCodexHooks, codexHooks } from "../src/codex-hooks.mjs";
import { DEFAULT_CODEX_HOME } from "../src/read-codex.mjs";
import { fileURLToPath } from "node:url";
import { renderFile, renderLetter } from "../src/render.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { userInfo } from "node:os";
import { spawn } from "node:child_process";

export function parseArgs(argv) {
  const a = { root: DEFAULT_ROOT, codexHome: DEFAULT_CODEX_HOME, out: DEFAULT_OUT, text: false, open: true };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--root") a.root = argv[++i];
    else if (k === "--out") a.out = argv[++i];
    else if (k === "--codex-home") a.codexHome = argv[++i];
    else if (k === "--since") a.since = argv[++i];
    else if (k === "--threshold") a.threshold = Number(argv[++i]);
    else if (k === "--top") a.top = Number(argv[++i]);
    else if (k === "--text") a.text = true;
    else if (k === "--no-open") a.open = false;
    else if (k === "--from-command") a.fromCommand = true;
    else if (k === "--employee") a.employee = argv[++i];
  }
  return a;
}

const fromCommand = process.argv.includes("--from-command");
const argv = process.argv.slice(2).filter((a) => a !== "--from-command");
if (argv[0] === "live") {
  const dir = parseArgs(argv.slice(2)).out;
  const mode = argv[1];
  if (mode === "on" || mode === "off") setLive(mode === "on", dir);
  const on = readLive(dir);
  process.stdout.write(
    mode === "on" || mode === "off"
      ? `Live complaints are ${on ? "on" : "off"}.${on ? " Your agent may now file complaints as they happen." : ""}\n`
      : `Live complaints: ${on ? "on" : "off"}\n`,
  );
  process.exit(0);
}
if (argv[0] === "codex") {
  // Live complaints in Codex: Agent HR's hooks go into Codex's own hooks.json, which Codex reviews once.
  const a = parseArgs(argv.slice(2));
  const mode = argv[1];
  const pluginRoot = dirname(dirname(fileURLToPath(import.meta.url)));
  if (mode === "on") {
    installCodexHooks(a.codexHome, pluginRoot);
    setLive(true, a.out);
  } else if (mode === "off") removeCodexHooks(a.codexHome);
  const on = codexHooks(a.codexHome);
  process.stdout.write(
    mode === "on"
      ? "Live complaints in Codex are on.\nCodex reviews new hooks before it runs them: open Codex, type /hooks, and approve Agent HR's two hooks.\n"
      : mode === "off"
        ? "Live complaints in Codex are off.\n"
        : `Live complaints in Codex: ${on ? "on" : "off"}\n`,
  );
  process.exit(0);
}
if (argv[0] === "notify") {
  const dir = parseArgs(argv.slice(2)).out;
  const mode = argv[1];
  if (mode === "on" || mode === "off") setNotify(mode === "on", dir);
  process.stdout.write(`Desktop notifications from HR: ${readNotify(dir) ? "on" : "off"}\n`);
  process.exit(0);
}
const args = { ...parseArgs(argv), fromCommand };
const result = await runPipeline(args);
// From the /hr slash command, output lands in the model's context: counts only, never prompt text.
if (args.fromCommand) args.text = false;
if (args.text) {
  process.stdout.write(formatText(result, { top: args.top ?? 20 }) + "\n");
} else {
  let employee = args.employee || "Employee";
  if (!args.employee) {
    try {
      employee = userInfo().username || employee;
    } catch {}
  }
  const full = { ...result, employee };
  mkdirSync(args.out, { recursive: true });
  const index = join(args.out, "index.html");
  writeFileSync(index, renderFile(full));
  writeFileSync(join(args.out, "letter.html"), renderLetter(full));
  process.stdout.write(`${result.verdict.standing}. HR would have called you ${result.verdict.count} ${result.verdict.count === 1 ? "time" : "times"}.\nYour personnel file: ${index}\n`);
  if (args.open) {
    const cmd = process.platform === "darwin" ? "open" : process.platform === "win32" ? "cmd" : "xdg-open";
    const a = process.platform === "win32" ? ["/c", "start", "", index] : [index];
    try {
      spawn(cmd, a, { stdio: "ignore", detached: true }).unref();
    } catch {}
  }
}
