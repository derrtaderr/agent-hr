// Codex does not run hooks shipped inside a plugin from a plugin-relative path, so Agent HR adds its
// two hooks to the user's own $CODEX_HOME/hooks.json by absolute path, beside any hooks already
// there. Codex then asks the user to review new hooks once (/hooks) before it runs them.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { DEFAULT_CODEX_HOME } from "./read-codex.mjs";

const MARK = "--agent codex";
const ours = (h) => typeof h?.command === "string" && /hooks\/(live|stop)\.mjs" --agent codex$/.test(h.command);

function read(home) {
  try {
    return JSON.parse(readFileSync(join(home, "hooks.json"), "utf8"));
  } catch {
    return {};
  }
}

function write(home, cfg) {
  mkdirSync(home, { recursive: true });
  writeFileSync(join(home, "hooks.json"), JSON.stringify(cfg, null, 2) + "\n");
}

function strip(cfg) {
  const hooks = { ...(cfg.hooks ?? {}) };
  for (const [event, groups] of Object.entries(hooks)) {
    const kept = (groups ?? []).map((g) => ({ ...g, hooks: (g.hooks ?? []).filter((h) => !ours(h)) })).filter((g) => g.hooks.length);
    if (kept.length) hooks[event] = kept;
    else delete hooks[event];
  }
  return { ...cfg, hooks };
}

export function installCodexHooks(home = DEFAULT_CODEX_HOME, pluginRoot) {
  const cfg = strip(read(home));
  const add = (event, file) => {
    const group = { hooks: [{ type: "command", command: `node "${pluginRoot}/hooks/${file}" ${MARK}`, timeout: 5 }] };
    cfg.hooks[event] = [...(cfg.hooks[event] ?? []), group];
  };
  add("UserPromptSubmit", "live.mjs");
  add("Stop", "stop.mjs");
  write(home, cfg);
}

export function removeCodexHooks(home = DEFAULT_CODEX_HOME) {
  write(home, strip(read(home)));
}

export function codexHooks(home = DEFAULT_CODEX_HOME) {
  const groups = Object.values(read(home).hooks ?? {}).flat();
  return groups.some((g) => (g?.hooks ?? []).some(ours));
}
