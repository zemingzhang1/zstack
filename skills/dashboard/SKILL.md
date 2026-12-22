---
name: dashboard
description: Install, stop or remove the local agent dashboard (CCAM) that zstack offers at the start of every new thread. Use only when the user asks for the dashboard or runs /zstack:dashboard.
disable-model-invocation: true
---

# Agent dashboard

The dashboard is [CCAM](https://github.com/hoangsonww/Claude-Code-Agent-Monitor) by Son Nguyen (MIT).
It reads the Claude Code history on this computer and shows every thread, its subagents and its steps.
zstack does not include it: this skill installs it from the author's repository.

Once it is installed, zstack's startup hook starts it when it is off, and the agent asks in
the first reply of each new thread whether to open it. Until then the hook does nothing.

## Before installing, tell the user
- It listens on this computer only (`127.0.0.1:4820`) and keeps a copy of their chat history in
  `~/.zstack/dashboard/data`.
- It writes one small file of its own, `~/.claude/.agent-dashboard.json`.
- It shows Claude Code threads only. zstack points its Cursor and Codex folders at empty ones so that it
  cannot change those apps' settings.
- Its cost figures are estimates at API prices, not a bill.

Then show the commands below and wait for a yes.

## Install
Needs `git` and Node.js 22.22 or later. The folder is `~/.zstack/dashboard/ccam`.

1. Clone `https://github.com/hoangsonww/Claude-Code-Agent-Monitor.git` into it and check out
   `d0af34a68472921bd7e1689a67d2e2a1702800aa`, the version zstack was tested with.
2. In that folder: `npm ci --ignore-scripts --omit=dev`, then `npm audit fix --ignore-scripts --omit=dev`
   (it exits with 1 when some issues have no compatible fix; that is expected).
3. In its `client` folder: `npm ci --ignore-scripts`, then `npm run build`.
4. Run `npm audit --omit=dev` in both and report what is left. Some known issues have no compatible fix.
   Tell the user not to import chat archives from other people.
5. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/dashboard.mjs"` and check that `http://localhost:4820` loads.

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
- **Remove:** stop it, then delete `~/.zstack/dashboard` and `~/.claude/.agent-dashboard.json`. The first
  folder holds the copied chat history, so confirm before deleting.
- **Another folder or port:** set `ZSTACK_DASHBOARD_HOME` or `ZSTACK_DASHBOARD_PORT`.
