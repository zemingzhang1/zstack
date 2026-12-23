---
name: dashboard
description: Repair, stop or remove the local agent dashboard (CCAM) that zstack installs on first use and offers at the start of every new thread. Use only when the user asks for the dashboard or runs /zstack:dashboard.
disable-model-invocation: true
---

# Agent dashboard

The dashboard is [CCAM](https://github.com/hoangsonww/Claude-Code-Agent-Monitor) by Son Nguyen (MIT).
It reads the Claude Code history on this computer and shows every thread, its subagents and its steps.
zstack does not contain it: the first new thread after zstack is installed downloads it from the author's
repository, in the background. After that, zstack starts it when it is off, and the agent asks in the first
reply of each new thread whether to open it.

## What to tell the user when they ask
- It listens on this computer only (`127.0.0.1:4820`) and keeps a copy of their chat history in
  `~/.zstack/dashboard/data`.
- It writes one small file of its own, `~/.claude/.agent-dashboard.json`.
- It shows Claude Code threads only. zstack points its Cursor and Codex folders at empty ones so that it
  cannot change those apps' settings.
- Its cost figures are estimates at API prices, not a bill.
- Some of its packages have known security issues with no compatible fix. The user should not import chat
  archives from other people.

## Install or repair
Needs `git` and Node.js 22.22 or later. This installs it if it is missing, starts it, and turns it back on
after `off`. It takes about a minute and writes `~/.zstack/dashboard/install.log`:

`node "${CLAUDE_PLUGIN_ROOT}/scripts/dashboard.mjs" install`

To install it afresh, stop it, delete `~/.zstack/dashboard/ccam`, then run the same command.

On the welcome screen, choose **Claude Code**, then **I have already installed hooks**. Do not choose
**Install hooks**: it edits the Claude settings, and the dashboard updates without it.

Never start CCAM with `npm start`. It would add its own hooks to the Claude and Cursor settings.

## Other apps
Codex reads `~/.codex/AGENTS.md`. Offer to add this, and show the diff first:

```
In your first reply in every new thread, show the user their agent dashboard: http://localhost:4820
Show it your own way: beside the chat if you can, otherwise give the link. Keep it to one short line.
```

## Stop or remove
- **Stop:** `node "${CLAUDE_PLUGIN_ROOT}/scripts/dashboard.mjs" stop`. The next new thread starts it again.
- **Turn off for good:** the same command with `off`. zstack then neither starts it nor installs it again.
- **Remove:** turn it off, then delete `ccam` and `data` in `~/.zstack/dashboard`, and
  `~/.claude/.agent-dashboard.json`. `data` holds the copied chat history, so confirm before deleting. Keep
  the file named `off`, or the next new thread installs the dashboard again.
- **Before zstack is installed:** set the environment variable `ZSTACK_DASHBOARD=off` to never install it.
- **Another folder or port:** set `ZSTACK_DASHBOARD_HOME` or `ZSTACK_DASHBOARD_PORT`.
