// The whole run: read the sessions, file complaints, reach a verdict, write the letter.
import { homedir } from "node:os";
import { join } from "node:path";
import { readSessions } from "./read.mjs";
import { readCodex, DEFAULT_CODEX_HOME } from "./read-codex.mjs";
import { fileComplaints } from "./complaints.mjs";
import { verdict, letter } from "./verdict.mjs";
import { readLog } from "./live.mjs";

export const DEFAULT_ROOT = join(homedir(), ".claude", "projects");
export const DEFAULT_OUT = process.env.AGENT_HR_DIR || join(homedir(), ".agent-hr");

export async function runPipeline({ root = DEFAULT_ROOT, codexHome = DEFAULT_CODEX_HOME, out = DEFAULT_OUT, since, threshold = 30 } = {}) {
  // One personnel file across both coworkers: Claude Code sessions and Codex history.
  const prompts = [...(await readSessions(root, { since })), ...(await readCodex(codexHome, { since }))]
    .sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0));
  const filed = fileComplaints(prompts, { threshold });
  // Live complaints outlast Claude Code's own history. Count each prompt once: a live entry only
  // adds to the file beyond what backfill already found for the same session and text.
  const seen = {};
  for (const c of filed) seen[c.key] = (seen[c.key] ?? 0) + 1;
  const extra = [];
  const from = prompts[0]?.ts;
  for (const c of readLog(out)) {
    // Counted only inside the window the prompt count covers, so old live complaints never
    // inflate the share once Claude Code has deleted the history they came from.
    if (!from || c.ts < from || (since && c.ts < since)) continue;
    if (seen[c.key] > 0) seen[c.key]--;
    else extra.push(c);
  }
  const complaints = [...filed, ...extra]
    .sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0))
    .map((c, i) => ({ ...c, incident: `HR-${(c.ts || "0000").slice(0, 4)}-${String(i + 1).padStart(6, "0")}` }));
  const day = (ts) => (ts || "").slice(0, 10);
  const period = { from: day(prompts[0]?.ts), to: day(prompts.at(-1)?.ts) };
  const v = verdict(complaints, prompts.length, period);
  return { prompts, complaints, verdict: v, letter: letter(v), out };
}
