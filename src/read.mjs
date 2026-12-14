// Reads the prompts you typed yourself from Claude Code's saved sessions.
// Top-level sessions only (never subagents/), interactive only (entrypoint "cli"):
// scripted runs carry prompts a script wrote and would file complaints you never earned.
import { createReadStream } from "node:fs";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { createInterface } from "node:readline";

const SNIFF_LINES = 20;
const CONTINUED = "This session is being continued";

function textOf(content) {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return null;
  if (content.some((b) => b?.type === "tool_result")) return null;
  const parts = content.filter((b) => b?.type === "text").map((b) => b.text ?? "");
  return parts.length ? parts.join(" ") : null;
}

export function isTyped(entry) {
  if (entry?.type !== "user" || entry.entrypoint !== "cli" || entry.isMeta) return false;
  const text = textOf(entry.message?.content);
  if (text == null || !text.trim()) return false;
  const t = text.trimStart();
  return !t.startsWith("<") && !t.startsWith(CONTINUED);
}

// Pasted material and quotations are not the user talking.
export function stripPasted(text) {
  return text
    .replace(/<pasted_content\b[^>]*>[\s\S]*?<\/pasted_content[^>]*>/g, "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/^\s*>.*$/gm, "")
    .replace(/“[^”]*”/g, "")
    .replace(/"[^"\n]*\s[^"\n]*\s[^"\n]*"/g, "");
}

async function readFile(path, project, since) {
  const out = [];
  const rl = createInterface({ input: createReadStream(path), crlfDelay: Infinity });
  let n = 0;
  let interactive = false;
  for await (const line of rl) {
    n++;
    if (!interactive) {
      if (/"entrypoint":\s*"cli"/.test(line)) interactive = true;
      else if (n >= SNIFF_LINES) break;
      else continue;
    }
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue;
    }
    if (!isTyped(entry)) continue;
    const ts = entry.timestamp ?? "";
    if (since && ts < since) continue;
    out.push({ text: textOf(entry.message.content), ts, project, sessionId: entry.sessionId ?? "", agent: "Claude Code" });
  }
  rl.close();
  return out;
}

export async function readSessions(root, { since } = {}) {
  let projects;
  try {
    projects = await readdir(root, { withFileTypes: true });
  } catch {
    return [];
  }
  const all = [];
  for (const p of projects) {
    if (!p.isDirectory()) continue;
    const dir = join(root, p.name);
    let files;
    try {
      files = (await readdir(dir, { withFileTypes: true })).filter((f) => f.isFile() && f.name.endsWith(".jsonl"));
    } catch {
      continue; // unreadable folder
    }
    for (const f of files) {
      try {
        all.push(...(await readFile(join(dir, f.name), p.name, since)));
      } catch {
        // deleted or unreadable between listing and opening
      }
    }
  }
  return all.sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0));
}
