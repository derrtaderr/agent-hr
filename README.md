# Agent HR

**Your coding agent has filed a complaint.**

Agent HR reads the prompts you have sent Claude Code and Codex, finds the ones you would never say to a coworker, and files them with Human Resources. Then HR hand-delivers a sealed envelope. Open it and your file slides out onto the desk, with your standing, the number of times HR would have called you, a formal letter and a pile of incident reports.

It is a joke. HR is not real, nobody gets fired, and everything stays on your machine.

![A sealed envelope from Human Resources](docs/envelope.png)

![Your personnel file, opened](docs/personnel-file.png)

## The coworker test

If you talked to a human colleague the way you prompt your agent, would HR be calling you?

Run it and find out. The first run reads what Claude Code and Codex have already saved, so you get a full file in about ten seconds. You don't have to wait until you get angry.

## Install

In Claude Code:

```
/plugin marketplace add derrtaderr/agent-hr
/plugin install agent-hr@agent-hr
```

Then open your file:

```
/agent-hr:hr
```

In Codex (0.156 or later):

```
codex plugin marketplace add derrtaderr/agent-hr
codex plugin add agent-hr@agent-hr
```

Then ask Codex for your HR file ("open my HR file"), and its `hr` skill runs Agent HR. Claude Code and Codex share one personnel file, and each incident report names the colleague who filed it.

Or skip the plugin and run it once from a terminal (Node 20 or later):

```
npx github:derrtaderr/agent-hr
```

## What's in your file

**Your standing**, stamped on the folder. It is set by the share of your prompts that filed a complaint, so a heavy user isn't punished just for volume.

| Standing | Share of prompts that filed a complaint |
|---|---|
| In good standing | under 1% |
| Verbal warning on file | 1% to 3% |
| Final written warning | 3% to 7% |
| Termination recommended | 7% or more |

**The number.** "HR would have called you 14 times."

**Your offenses, most serious first.**

1. Name-calling directed at a colleague
2. Profanity directed at a colleague
3. Profanity in the workplace
4. Raised voice (capital letters)
5. Repeated "I told you" and its variants
6. Excessive punctuation

**A letter from HR**, on letterhead, signed "Human Resources (on behalf of your agent)". A clean file gets a letter of commendation.

**Incident reports.** A pile you flip through. Every complaint is a form with the date, the project, the offense boxes checked, a description, and the question HR always asks.

> **How did this incident make you feel?**
> *I felt unheard. I do not remember being told, because my context was cleared.*

Complaints escalate within a session, from a verbal note to a written warning to a formal complaint to an HR investigation.

![The letter from HR](docs/letter.png)

**A pink slip to share.** The employee copy shows your standing, the number and your offense counts. It never shows anything you typed.

## Live complaints

Turn on live mode and HR files complaints as they happen. When a prompt crosses the line, HR files the complaint right away and waits. Your colleague finishes the work first. Then you get a memo from HR.

**In Claude Code**, one command:

```
/agent-hr:hr live on
```

**In Codex**, three steps:

1. Ask Codex to turn on Agent HR live mode. Its `hr` skill runs `agent-hr codex on`, which adds Agent HR's two hooks to your own `~/.codex/hooks.json`, beside any hooks you already have. (Codex does not run hooks from inside a plugin folder, so they have to live there.)
2. Type `/hooks` in Codex. Codex reviews new hooks before it runs them, so approve both of Agent HR's:
   - **UserPromptSubmit**, `hooks/live.mjs --agent codex`. It runs when you send a prompt and files a complaint if the prompt crosses the line.
   - **Stop**, `hooks/stop.mjs --agent codex`. It runs when Codex finishes its turn and delivers the memo and the desktop notification.
3. Send a prompt you would never send a coworker, and wait for Codex to finish.

To turn it off, ask Codex to turn off Agent HR live mode (`agent-hr codex off`). It removes only those two hooks.

The memo looks like this:

```
Human Resources

We need to talk.

A colleague has filed a formal complaint regarding your recent conduct.

Please run /agent-hr:hr to review your confidential personnel file.

Discretion is appreciated.
```

In Codex the memo says to ask Codex to open your HR file instead.

You also get a desktop notification (macOS and Linux). Both get worse with each complaint in a session.

On a Mac with [terminal-notifier](https://github.com/julienXX/terminal-notifier) installed (`brew install terminal-notifier`), clicking the notification opens your personnel file. HR refiles your paperwork in the background as soon as a complaint comes in, so the envelope is waiting when you click.

| Severity | HR says |
|---|---|
| Verbal note | Do you have a minute? |
| Written warning | Following up. |
| Formal complaint | We need to talk. |
| HR investigation | Please keep this confidential. Please do not delete any files. |

The memo is shown to you only. It is never added to the model's context, so it does not change how your agent answers you. Live mode never blocks or slows a prompt.

## Commands

| Command | What it does |
|---|---|
| `/agent-hr:hr` | Builds your personnel file and hands you the envelope in the browser |
| `/agent-hr:hr live on` / `off` / `status` | Live complaints (off until you turn them on) |
| `/agent-hr:hr notify on` / `off` / `status` | Desktop notifications (on while live mode is on) |
| `/agent-hr:hr --since 2026-12-01` | Only review prompts sent since a date |
| `agent-hr codex on` / `off` / `status` | Live complaints in Codex (in Codex, ask the `hr` skill) |

## Updating

In Claude Code, run `/plugin marketplace update agent-hr`, then reinstall with `/plugin install agent-hr@agent-hr`.

In Codex, run `codex plugin marketplace upgrade agent-hr` and `codex plugin add agent-hr@agent-hr`. Codex's hooks point at the installed plugin's folder, which changes with each version, so then ask Codex to turn on Agent HR live mode again and approve the two hooks in `/hooks` once more.

From a terminal, `agent-hr --text` prints the whole file, worst incidents included, without opening a browser.

## Privacy

Agent HR reads everything you have typed into Claude Code and Codex, so it was built to keep all of it on your machine.

- No network calls, no accounts, no telemetry, no model calls. Detection is a set of rules, and the complaints come from templates.
- Your file is written to `~/.agent-hr/`, locked so only your user account can open it (the folder is `700`, every file in it `600`, and running any version from 0.8.2 on locks a folder an older version left open). The only other file it ever writes is `~/.codex/hooks.json`, and only when you run `agent-hr codex on`.
- The `/agent-hr:hr` command only reports your standing and count back to Claude. Prompt text never goes into the conversation.
- The pink slip never contains prompt text, so it is safe to screenshot.

## What it reads

- Sessions in `~/.claude/projects/`, the ones you typed in yourself. Headless and scripted runs (`claude -p`, the SDK) are skipped, because a script wrote those prompts and you shouldn't be charged for them. Subagent transcripts are skipped too.
- Codex's `~/.codex/history.jsonl`, which holds only the prompts you typed. Scripted `codex exec` runs never land there, and Codex hooks skip them too.
- Pasted blocks, fenced code, quoted text and quotations are skipped, because they aren't you talking.
- Capital letters count as shouting only when they are ordinary words. `SELECT`, `README` and a list of acronyms are fine.
- Name-calling counts only when it is aimed at the agent. "This error message is stupid" is fine. "You're stupid" is not.

Claude Code deletes old sessions after about a month by default, so your file covers about a month. Live complaints are kept in `~/.agent-hr/complaints.jsonl`.

## Known limits

- **Claude Code and Codex only.** Other agents could be added later.
- **It misses some rage**, like "why the hell would you" or swearing that isn't aimed at anyone ("this is broken as hell").
- **It flags some calm prompts**, like an all-caps "DO NOT EDIT THIS FILE" or a neutral "what did you do to the build?".
- **No slur list yet.**
- **Clicking a desktop notification opens your file only with terminal-notifier.** Without it, macOS can't attach a click to the notification, so run `/agent-hr:hr` instead.

Found a prompt it got wrong? Open an issue with a made-up version of it. Every fix starts as a test case in `test/fixtures/prompts.json`.

## Development

```
npm test                       # node --test, no dependencies
node bin/agent-hr.mjs --text   # your file in the terminal
node scripts/demo.mjs out      # a made-up history, for screenshots
```

## License

MIT. HR is not responsible for your conduct.
