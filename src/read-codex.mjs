// Reads the prompts you typed into Codex. Codex writes every typed prompt to
// $CODEX_HOME/history.jsonl ({session_id, ts in seconds, text}); scripted `codex exec` runs never
// land there, so it holds only you talking. Each session's folder comes from the first line of its
// session file (sessions/YYYY/MM/DD/rollout-<time>-<session id>.jsonl).
import { createReadStream, openSync, readSync, closeSync } from "node:fs";
import { readdir } from "node:fs/promises";
import { join, basename } from "node:path";
import { homedir } from "node:os";
import { createInterface } from "node:readline";

export const DEFAULT_CODEX_HOME = process.env.CODEX_HOME || join(homedir(), ".codex");

async function sessionFiles(dir) {
  const out = [];
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await sessionFiles(p)));
    else if (e.isFile() && e.name.startsWith("rollout-") && e.name.endsWith(".jsonl")) out.push(p);
  }
  return out;
}

// The session_meta line can run to hundreds of kilobytes (it carries the base instructions), but the
// folder comes early in it, so read the head of the file and pick the cwd out of it.
function cwdOf(path) {
  const fd = openSync(path, "r");
  try {
    const buf = Buffer.alloc(65536);
    const head = buf.subarray(0, readSync(fd, buf, 0, buf.length, 0)).toString("utf8").split("\n")[0];
    const m = head.match(/"cwd":"((?:[^"\\]|\\.)*)"/);
    return m ? JSON.parse(`"${m[1]}"`) : null;
  } finally {
    closeSync(fd);
  }
}

async function projectsBySession(home) {
  const map = {};
  for (const f of await sessionFiles(join(home, "sessions"))) {
    const id = basename(f, ".jsonl").slice(-36);
    try {
      const cwd = cwdOf(f);
      if (cwd) map[id] = basename(cwd);
    } catch {}
  }
  return map;
}

export async function readCodex(home = DEFAULT_CODEX_HOME, { since } = {}) {
  let input;
  try {
    input = createReadStream(join(home, "history.jsonl"));
    await new Promise((ok, fail) => input.once("open", ok).once("error", fail));
  } catch {
    return [];
  }
  const projects = await projectsBySession(home);
  const out = [];
  for await (const line of createInterface({ input, crlfDelay: Infinity })) {
    let e;
    try {
      e = JSON.parse(line);
    } catch {
      continue;
    }
    if (typeof e.text !== "string" || !e.text.trim() || e.text.trimStart().startsWith("<")) continue;
    const ts = new Date(Number(e.ts) * 1000).toISOString();
    if (since && ts < since) continue;
    out.push({ text: e.text, ts, project: projects[e.session_id] ?? "", sessionId: e.session_id ?? "", agent: "Codex" });
  }
  return out;
}
