---
name: setup
description: Install the open-source tools that the zstack pipeline uses, each from its author's own official source, with the user's approval. Use only when the user asks to set up zstack or runs /zstack:setup.
disable-model-invocation: true
---

# Set up zstack

The pipeline works without these tools, but each phase is better with them. Everything here
is made by other people: see `CREDITS.md` in the plugin root. Install each one from its author's own
source, so the user gets the real thing and its updates.

## Ground rules
- Show the plan first and let the user drop any tool they don't want.
- Before running an install script, show its URL and wait for a yes.
- If a command below fails or looks out of date, open that tool's README and use its current
  command. Don't guess.
- Never overwrite `~/.claude/CLAUDE.md` or `~/.claude/settings.json`. Merge, and show the diff.
- Skip anything already installed (`claude plugin list`, `claude mcp list`).
- Confirm each step worked before the next one.

## 1. Prerequisites
Check for `git`, Node.js, `uv` and `bun`. Offer to install what is missing.

## 2. Plugins
| Tool | Commands |
|---|---|
| Superpowers | `claude plugin install superpowers@claude-plugins-official` |
| Matt Pocock's skills | `claude plugin install mattpocock-skills@claude-plugins-official` |
| pstack | `claude plugin marketplace add cursor/plugins`, then `claude plugin install pstack@cursor-plugins` |
| Compound Engineering | `claude plugin marketplace add EveryInc/compound-engineering-plugin`, then `claude plugin install compound-engineering@compound-engineering-plugin` |
| BMAD Method | `claude plugin marketplace add bmad-code-org/bmad-plugins`, then `claude plugin install bmad-core-tools@bmad` and `claude plugin install bmad-method@bmad` |

Install `bun` before Compound Engineering, or its packages are skipped.

## 3. Command-line tools
- **OpenSpec:** `npm install -g @fission-ai/openspec@latest`, then `openspec init` inside each project.
- **gstack** (needs `bun`): clone `https://github.com/garrytan/gstack.git` into
  `~/.claude/skills/gstack`, then run `./setup --no-skill-routing --no-plan-tune-hooks --no-team` there.

## 4. Code tools (MCP servers, user scope)
| Tool | Install | Register |
|---|---|---|
| Serena | `uv tool install -p 3.13 serena-agent`, then `serena init` | `claude mcp add --scope user serena -- serena start-mcp-server --context claude-code --project-from-cwd` |
| CodeGraph | `npm install -g @colbymchenry/codegraph` | `claude mcp add --scope user codegraph -- codegraph serve --mcp` |
| code-review-graph | `uv tool install code-review-graph` | `claude mcp add --scope user code-review-graph -- code-review-graph serve` |

- If a server does not connect because its command is not found, register it by full path. On
  Windows, npm commands are `.cmd` shims: register `node` with the full path to
  `npm-shim.js` in the installed `@colbymchenry/codegraph` package.
- Serena opens a dashboard window per session. To stop that, offer to set
  `web_dashboard_open_on_launch: false` in `~/.serena/serena_config.yml`.

## 5. One automatic router
Only Superpowers should choose skills automatically. Leave pstack's auto-routing off, and list
every active SessionStart hook for the user. Expect Superpowers and zstack.

## 6. Telemetry
Tell the user that some of these tools send usage data by default, and offer to turn it off using
each tool's README. For OpenSpec: `openspec config set telemetry.enabled false`.

## 7. Dashboard
zstack installs its agent dashboard by itself. If it is missing, ask the user to run `/zstack:dashboard`.

## 8. Report
Restart Claude Code, then run `claude plugin list` and `claude mcp list`. Print one line per tool:
installed, already there, skipped, or failed with the exact error.
