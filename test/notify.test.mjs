import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { notice, chatNotice, notification, notifyCommand, readNotify, setNotify, findTerminalNotifier, clickCommand } from "../src/notify.mjs";
import { handleHook, setLive } from "../src/live.mjs";

const tmp = () => mkdtempSync(join(tmpdir(), "agent-hr-n-"));

test("notices escalate with severity in HR's voice and never carry prompt text", () => {
  assert.deepEqual(notice("Formal complaint"), {
    headline: "We need to talk.",
    body: "A colleague has filed a formal complaint regarding your recent conduct.",
    action: "Please run /agent-hr:hr to review your confidential personnel file.",
    footer: "Discretion is appreciated.",
  });
  const heads = ["Verbal note", "Written warning", "Formal complaint", "HR investigation"].map((s) => notice(s).headline);
  assert.equal(new Set(heads).size, 4);
});

test("the chat notice is the whole memo; the desktop one fits two lines", () => {
  const chat = chatNotice("Formal complaint");
  assert.equal(chat, "Human Resources\n\nWe need to talk.\n\nA colleague has filed a formal complaint regarding your recent conduct.\n\nPlease run /agent-hr:hr to review your confidential personnel file.\n\nDiscretion is appreciated.");
  assert.deepEqual(notification("Formal complaint"), {
    title: "Human Resources",
    subtitle: "We need to talk.",
    message: "A colleague has filed a formal complaint regarding your recent conduct. Run /agent-hr:hr.",
  });
});

test("macOS uses osascript display notification, Linux notify-send, others nothing", () => {
  const n = notification("Verbal note");
  const mac = notifyCommand("darwin", n);
  assert.equal(mac.cmd, "osascript");
  assert.match(mac.args[1], /^display notification ".+" with title "Human Resources" subtitle "Do you have a minute\?"/);
  assert.deepEqual(notifyCommand("linux", n), { cmd: "notify-send", args: ["Human Resources", `${n.subtitle}\n${n.message}`] });
  assert.equal(notifyCommand("win32", n), null);
});

test("AppleScript strings are escaped", () => {
  const c = notifyCommand("darwin", { title: 'H"R', subtitle: "s", message: 'a "b" \\ c' });
  assert.match(c.args[1], /display notification "a \\"b\\" \\\\ c" with title "H\\"R"/);
});

test("notify is on by default and can be turned off", () => {
  const dir = tmp();
  assert.equal(readNotify(dir), true);
  setNotify(false, dir);
  assert.equal(readNotify(dir), false);
  setNotify(true, dir);
  assert.equal(readNotify(dir), true);
});

test("the hook asks for a notification only when a complaint is filed and notify is on", () => {
  const dir = tmp();
  setLive(true, dir);
  const r = handleHook({ session_id: "s1", prompt: "you're useless" }, { dir, entrypoint: "cli" });
  assert.deepEqual(r.notify, notification("Verbal note"));
  assert.equal(handleHook({ session_id: "s1", prompt: "fix the tests" }, { dir, entrypoint: "cli" }).notify, undefined);
  setNotify(false, dir);
  assert.equal(handleHook({ session_id: "s2", prompt: "you're useless" }, { dir, entrypoint: "cli" }).notify, undefined);
});

test("with terminal-notifier on macOS, clicking the banner opens the personnel file", () => {
  const n = notification("Verbal note", { clickable: true });
  assert.equal(n.message, "A colleague has raised a concern about a recent interaction. Click to open your file.");
  const c = notifyCommand("darwin", n, { terminalNotifier: "/opt/homebrew/bin/terminal-notifier", onClick: '"/x/node" "/p/bin/agent-hr.mjs"' });
  assert.equal(c.cmd, "/opt/homebrew/bin/terminal-notifier");
  assert.deepEqual(c.args, [
    "-title", "Human Resources", "-subtitle", "Do you have a minute?", "-message", n.message,
    "-sound", "Funk", "-group", "agent-hr", "-execute", '"/x/node" "/p/bin/agent-hr.mjs"',
  ]);
});

test("without terminal-notifier, macOS falls back to osascript", () => {
  const c = notifyCommand("darwin", notification("Verbal note"), { terminalNotifier: null, onClick: "x" });
  assert.equal(c.cmd, "osascript");
});

test("findTerminalNotifier looks in the Homebrew folders even when PATH lacks them", () => {
  assert.equal(findTerminalNotifier((p) => p === "/usr/local/bin/terminal-notifier"), "/usr/local/bin/terminal-notifier");
  assert.equal(findTerminalNotifier(() => false), null);
});

test("clickCommand opens the already-built personnel file, quoted for the shell", () => {
  assert.equal(clickCommand("/Users/a b/.agent-hr/index.html"), `open '/Users/a b/.agent-hr/index.html'`);
  assert.equal(clickCommand("/it's/index.html"), `open '/it'\\''s/index.html'`);
});

test("the hook asks for a clickable notification when the banner can be clicked", () => {
  const dir = tmp();
  setLive(true, dir);
  const r = handleHook({ session_id: "s1", prompt: "you're useless" }, { dir, entrypoint: "cli", clickable: true });
  assert.deepEqual(r.notify, notification("Verbal note", { clickable: true }));
});
