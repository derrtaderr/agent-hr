---
description: Open your HR file in the browser, or switch live complaints and HR desktop notifications (live on|off|status, notify on|off|status)
argument-hint: "[live on|off|status] [notify on|off|status] [--since YYYY-MM-DD]"
allowed-tools: Bash(node:*)
---
!`node "${CLAUDE_PLUGIN_ROOT}/bin/agent-hr.mjs" --from-command $ARGUMENTS`

Show the output above to the user exactly as printed, in a code block. Do not comment on it, summarize it, or apologize for anything in it.
