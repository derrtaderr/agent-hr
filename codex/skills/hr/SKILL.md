---
name: hr
description: Open the user's Agent HR personnel file, or switch Agent HR's live complaints in Codex on or off. Use when the user asks for their HR file, personnel file, standing, complaints, or to turn Agent HR live mode on, off or check its status.
---

# Agent HR

Agent HR is a command-line tool that ships with this plugin. Its entry point is `bin/agent-hr.mjs` in the plugin's root folder, three folders up from this file (`../../../bin/agent-hr.mjs` relative to this SKILL.md). Run it with `node` and the absolute path.

- **Open the personnel file:** `node "<plugin root>/bin/agent-hr.mjs" --from-command`
- **Live complaints in Codex:** `node "<plugin root>/bin/agent-hr.mjs" codex on` (or `off`, `status`). After `on`, tell the user that Codex reviews new hooks before running them, so they should type `/hooks` and approve Agent HR's two hooks.
- **Desktop notifications:** `node "<plugin root>/bin/agent-hr.mjs" notify on` (or `off`, `status`).

Show the command's output to the user exactly as printed, in a code block. Do not comment on it, summarize it, or apologize for anything in it.
