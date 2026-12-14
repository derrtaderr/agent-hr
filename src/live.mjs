// Live mode: the UserPromptSubmit hook files a complaint the moment a rage prompt is sent, and HR
// holds the memo until the agent finishes the work; the Stop hook delivers it.
// Off unless ~/.agent-hr/config.json says {"live": true}. Never blocks, never adds to the model's context.
import { readFileSync, unlinkSync } from "node:fs";
import { privateDir, writePrivate } from "./private.mjs";
import { join, basename } from "node:path";
import { fileComplaints } from "./complaints.mjs";
import { defaultDir } from "./paths.mjs";
import { notification, chatNotice, readNotify } from "./notify.mjs";

export { defaultDir };

export function readLive(dir = defaultDir()) {
  try {
    return JSON.parse(readFileSync(join(dir, "config.json"), "utf8")).live === true;
  } catch {
    return false;
  }
}

export function setLive(on, dir = defaultDir()) {
  privateDir(dir);
  let config = {};
  try {
    config = JSON.parse(readFileSync(join(dir, "config.json"), "utf8"));
  } catch {}
  writePrivate(join(dir, "config.json"), JSON.stringify({ ...config, live: Boolean(on) }, null, 2) + "\n");
}

export function readLog(dir = defaultDir()) {
  let raw = "";
  try {
    raw = readFileSync(join(dir, "complaints.jsonl"), "utf8");
  } catch {
    return [];
  }
  const out = [];
  for (const line of raw.split("\n")) {
    if (!line.trim()) continue;
    try {
      out.push(JSON.parse(line));
    } catch {}
  }
  return out;
}

export function handleHook(input, { dir = defaultDir(), now = new Date().toISOString(), entrypoint = process.env.CLAUDE_CODE_ENTRYPOINT, nonInteractive = process.env.CODEX_NON_INTERACTIVE, agent = "Claude Code", clickable = false } = {}) {
  // Scripted runs carry prompts a script wrote; only an interactive session is you talking.
  if (agent === "Codex" ? nonInteractive : entrypoint && entrypoint !== "cli") return { stdout: "" };
  if (!readLive(dir) || typeof input?.prompt !== "string") return { stdout: "" };
  const sessionId = input.session_id ?? input.thread_id ?? "";
  const prior = readLog(dir).filter((c) => c.sessionId === sessionId).length;
  const project = input.cwd ? `-live-${basename(input.cwd)}` : "";
  const [c] = fileComplaints([{ text: input.prompt, ts: now, project, sessionId }], { priorCounts: { [sessionId]: prior } });
  if (!c) return { stdout: "" };
  const append = { ...c, agent, project: input.cwd ? basename(input.cwd) : c.project, source: "live" };
  const r = { append, stdout: JSON.stringify({ systemMessage: chatNotice(c.severity, agent) }) };
  if (readNotify(dir)) r.notify = notification(c.severity, { clickable, agent });
  return r;
}

// The memo waits here between the prompt and the end of the agent's turn.
const pendingFile = (sessionId, dir) => join(dir, "pending", `${String(sessionId).replace(/[^\w-]/g, "_")}.json`);

export function savePending(sessionId, notice, dir = defaultDir()) {
  privateDir(dir);
  privateDir(join(dir, "pending"));
  writePrivate(pendingFile(sessionId, dir), JSON.stringify(notice));
}

export function takePending(sessionId, dir = defaultDir()) {
  const f = pendingFile(sessionId, dir);
  try {
    const notice = JSON.parse(readFileSync(f, "utf8"));
    unlinkSync(f);
    return notice;
  } catch {
    return null;
  }
}
