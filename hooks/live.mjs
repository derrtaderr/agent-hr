#!/usr/bin/env node
// Agent HR live hook (UserPromptSubmit). Files the complaint; the memo waits for hooks/stop.mjs.
// Always exits 0 and never blocks the prompt.
import { appendFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { spawn } from "node:child_process";
import { handleHook, defaultDir, savePending } from "../src/live.mjs";
import { notifyCommand, findTerminalNotifier, clickCommand } from "../src/notify.mjs";
import { fileURLToPath } from "node:url";

// --agent codex: registered in Codex's hooks.json by `agent-hr codex on`.
const agent = process.argv.includes("codex") ? "Codex" : "Claude Code";
let raw = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (d) => (raw += d));
process.stdin.on("end", () => {
  try {
    const dir = defaultDir();
    const terminalNotifier = process.platform === "darwin" ? findTerminalNotifier() : null;
    const r = handleHook(JSON.parse(raw), { dir, agent, clickable: Boolean(terminalNotifier) });
    if (r.append) {
      mkdirSync(dir, { recursive: true });
      appendFileSync(join(dir, "complaints.jsonl"), JSON.stringify(r.append) + "\n");
    }
    const quiet = process.env.AGENT_HR_NO_DESKTOP;
    // Rebuild the personnel file in the background so a click opens it at once.
    if (r.append && !quiet) {
      const cli = join(dirname(dirname(fileURLToPath(import.meta.url))), "bin", "agent-hr.mjs");
      spawn(process.execPath, [cli, "--no-open"], { stdio: "ignore", detached: true }).on("error", () => {}).unref();
    }
    // HR does not interrupt the work: the memo and the banner wait for the Stop hook.
    if (r.append) {
      const onClick = clickCommand(join(dir, "index.html"));
      const command = r.notify ? notifyCommand(process.platform, r.notify, { terminalNotifier, onClick }) : null;
      savePending(r.append.sessionId, { stdout: r.stdout, command }, dir);
    }
  } catch {}
  process.exit(0);
});
