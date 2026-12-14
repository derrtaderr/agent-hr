#!/usr/bin/env node
// Agent HR Stop hook: when the agent has finished the work, HR asks if you have a minute.
// Delivers the memo held by hooks/live.mjs, at most once per complaint. Always exits 0.
import { spawn } from "node:child_process";
import { defaultDir, takePending } from "../src/live.mjs";

// --agent codex: registered in Codex's hooks.json by `agent-hr codex on`.
const agent = process.argv.includes("codex") ? "Codex" : "Claude Code";
let raw = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (d) => (raw += d));
process.stdin.on("end", () => {
  try {
    const input = JSON.parse(raw);
    const notice = takePending(input.session_id ?? input.thread_id ?? "", defaultDir());
    if (notice) {
      const c = notice.command;
      if (c && !process.env.AGENT_HR_NO_DESKTOP) spawn(c.cmd, c.args, { stdio: "ignore", detached: true }).on("error", () => {}).unref();
      if (notice.stdout) process.stdout.write(notice.stdout);
    }
  } catch {}
  process.exit(0);
});
