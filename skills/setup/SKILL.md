---
name: setup
description: List, repair, update or remove the open-source tools that zstack installs. Use only when the user asks about zstack's tools or runs /zstack:setup.
disable-model-invocation: true
---

# zstack's tools

zstack installs its tools by itself, without asking. Everything is made by other people (see `CREDITS.md` in
the plugin root) and comes from its author's own source, at the exact version zstack was tested with.

- **Plugins** (Superpowers, Matt Pocock's skills, pstack, Compound Engineering, BMad): Claude Code installs
  them together with zstack, because `plugin.json` lists them as dependencies.
- **Everything else:** the first conversation starts `scripts/tools.mjs install` in the background. It uses
  `~/.zstack`, except for gstack, which its author installs in `~/.claude/skills`.

## List
Show the user `~/.zstack/INSTALLED.md` as a table, with every row and link. If it does not exist, the install
has not finished: look at the end of `~/.zstack/install.log`.

## Repair, or try failed tools again
`node "${CLAUDE_PLUGIN_ROOT}/scripts/tools.mjs" install`

It takes a few minutes and prints the list. Then:
- **Node.js or Git is missing:** zstack does not install these two. Send the user to https://nodejs.org
  (22.22 or newer) or https://git-scm.com.
- **A plugin is missing:** run `claude plugin install zstack@zemingzhang1` again.
- **Anything else:** find the error in `~/.zstack/install.log`, and check the tool's own README. Don't guess.
- **A code tool does not connect:** start a new conversation. They cannot connect before the install ends.

## Update
Update zstack: `claude plugin marketplace update zemingzhang1`, then `claude plugin update zstack@zemingzhang1`.
The next new conversation installs any tool versions that changed. gstack is the exception: it has its own
`/gstack-upgrade`.

## If the user already had some of these
- An existing gstack is left as it is.
- Plugins and code tools they installed themselves stay too, so they may have two copies. Show both, and
  offer to remove one.

## Usage data
zstack turns usage data off for the tools it starts itself (`DO_NOT_TRACK=1`, `OPENSPEC_TELEMETRY=0`). The
plugins and gstack have their own settings: check each README if the user asks.

## Turn off or remove
- **Never install the tools:** set the environment variable `ZSTACK_INSTALL=off` before the first
  conversation. The plugins still come with zstack.
- **Remove everything:** show this list and ask before you start.
  1. `node "${CLAUDE_PLUGIN_ROOT}/scripts/dashboard.mjs" stop`
  2. `~/.claude/skills/gstack/bin/gstack-uninstall`, only if zstack installed gstack (see the list)
  3. `claude plugin uninstall zstack@zemingzhang1`, then `claude plugin prune` for the plugins it brought
  4. Delete `~/.zstack` and `~/.claude/.agent-dashboard.json`. `~/.zstack/dashboard/data` holds a copy of the
     user's chat history.
  5. Serena and gstack keep their own settings in `~/.serena` and `~/.gstack`. Ask before deleting those.
