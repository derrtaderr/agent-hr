// Desktop notifications, written the way real HR writes: vague, and worse with each severity.
// The text is fixed copy, never anything the user typed. On by default when live mode is on.
import { readFileSync, existsSync } from "node:fs";
import { privateDir, writePrivate } from "./private.mjs";
import { join } from "node:path";
import { defaultDir } from "./paths.mjs";

// Where to go next depends on which colleague filed it: Claude Code has the /agent-hr:hr command,
// Codex has the hr skill, which runs when you ask for your file.
const ACTION = {
  "Claude Code": "Please run /agent-hr:hr to review your confidential personnel file.",
  Codex: "Ask Codex to open your HR file to review your confidential personnel file.",
};
const SHORT = { "Claude Code": "Run /agent-hr:hr.", Codex: "Ask Codex to open your HR file." };

const NOTICES = {
  "Verbal note": {
    headline: "Do you have a minute?",
    body: "A colleague has raised a concern about a recent interaction.",
    footer: "This is not a disciplinary matter at this time.",
  },
  "Written warning": {
    headline: "Following up.",
    body: "A second concern has been raised about your conduct in this session. A written warning has been added to your file.",
    footer: "Please do not discuss this with your colleague.",
  },
  "Formal complaint": {
    headline: "We need to talk.",
    body: "A colleague has filed a formal complaint regarding your recent conduct.",
    footer: "Discretion is appreciated.",
  },
  "HR investigation": {
    headline: "Please keep this confidential.",
    body: "HR has opened an investigation into your working relationship with a colleague.",
    footer: "Please do not delete any files.",
  },
};

export function notice(severity, agent = "Claude Code") {
  const n = NOTICES[severity] ?? NOTICES["Verbal note"];
  return { headline: n.headline, body: n.body, action: ACTION[agent] ?? ACTION["Claude Code"], footer: n.footer };
}

// The line shown in Claude Code: the whole memo.
export function chatNotice(severity, agent) {
  const n = notice(severity, agent);
  return ["Human Resources", n.headline, n.body, n.action, n.footer].join("\n\n");
}

// The desktop notification: about two lines. Clickable banners open the file themselves.
export function notification(severity, { clickable = false, agent = "Claude Code" } = {}) {
  const n = notice(severity);
  const tail = clickable ? "Click to open your file." : SHORT[agent] ?? SHORT["Claude Code"];
  return { title: "Human Resources", subtitle: n.headline, message: `${n.body} ${tail}` };
}

// Hooks run with a thin PATH, so look in the Homebrew folders directly.
const NOTIFIER_PATHS = ["/opt/homebrew/bin/terminal-notifier", "/usr/local/bin/terminal-notifier"];
export function findTerminalNotifier(exists = existsSync) {
  return NOTIFIER_PATHS.find((p) => exists(p)) ?? null;
}

const sh = (s) => `'${String(s).replace(/'/g, "'\\''")}'`;
// The shell command a click runs: open the personnel file the hook rebuilt in the background.
export function clickCommand(file) {
  return `open ${sh(file)}`;
}

const applescript = (s) => `"${String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

export function notifyCommand(platform, { title, subtitle, message }, { terminalNotifier = null, onClick = null } = {}) {
  if (platform === "darwin" && terminalNotifier)
    return {
      cmd: terminalNotifier,
      args: ["-title", title, "-subtitle", subtitle, "-message", message, "-sound", "Funk", "-group", "agent-hr", ...(onClick ? ["-execute", onClick] : [])],
    };
  if (platform === "darwin")
    return {
      cmd: "osascript",
      args: ["-e", `display notification ${applescript(message)} with title ${applescript(title)}${subtitle ? ` subtitle ${applescript(subtitle)}` : ""} sound name "Funk"`],
    };
  if (platform === "linux") return { cmd: "notify-send", args: [title, subtitle ? `${subtitle}\n${message}` : message] };
  return null;
}

function readConfig(dir) {
  try {
    return JSON.parse(readFileSync(join(dir, "config.json"), "utf8"));
  } catch {
    return {};
  }
}

export function readNotify(dir = defaultDir()) {
  return readConfig(dir).notify !== false;
}

export function setNotify(on, dir = defaultDir()) {
  privateDir(dir);
  writePrivate(join(dir, "config.json"), JSON.stringify({ ...readConfig(dir), notify: Boolean(on) }, null, 2) + "\n");
}
