# zstack

A Claude Code plugin that runs every task, feature or support ticket, through one pipeline:

```
Plan → Challenge → Build → Review → Ship → Learn
```

It is built on top of open-source projects by other people. **See [CREDITS.md](CREDITS.md).**

## Install

Inside Claude Code:

```
/plugin marketplace add zemingzhang1/zstack
/plugin install zstack@zemingzhang1
```

Then start a new conversation. That's all: everything below installs by itself, and you get the full list in
the chat when it is done.

## What it installs

**Installing zstack installs all of these, without asking again.** Each one comes from its author's own source, at
a version zstack was tested with. You need [Git](https://git-scm.com) and [Node.js](https://nodejs.org) 22.22 or newer.

| Tool | Made by | How it arrives |
|---|---|---|
| [Superpowers](https://github.com/obra/superpowers) | Jesse Vincent | Plugin |
| [Matt Pocock's skills](https://github.com/mattpocock/skills) | Matt Pocock | Plugin |
| [pstack](https://github.com/cursor/plugins) | Lauren Tan | Plugin |
| [Compound Engineering](https://github.com/EveryInc/compound-engineering-plugin) | Kieran Klaassen and Trevin Chow, Every | Plugin |
| [BMad Method](https://github.com/bmad-code-org/BMAD-METHOD) (2 plugins) | Brian (BMad) Madison | Plugin |
| [gstack](https://github.com/garrytan/gstack) | Garry Tan | `~/.claude/skills` |
| [OpenSpec](https://github.com/Fission-AI/OpenSpec) | Fission AI | `~/.zstack` |
| [Serena](https://github.com/oraios/serena) | Oraios AI | `~/.zstack` |
| [CodeGraph](https://github.com/colbymchenry/codegraph) | Colby Mchenry | `~/.zstack` |
| [code-review-graph](https://github.com/tirth8205/code-review-graph) | Tirth Kanani | `~/.zstack` |
| [CCAM dashboard](https://github.com/hoangsonww/Claude-Code-Agent-Monitor) | Son Nguyen | `~/.zstack` |
| [Bun](https://github.com/oven-sh/bun), [uv](https://github.com/astral-sh/uv) and a private Python | Oven, Astral, Python | `~/.zstack`, needed by the tools above |

- **Your list** is saved in `~/.zstack/INSTALLED.md`. `/zstack:setup` shows it, repairs it, or removes everything.
- **Your system is left alone:** no admin rights, no changes to your PATH.
- **To install only the plugins,** set the environment variable `ZSTACK_INSTALL=off` first.

## What you get

| Skill | What it does |
|---|---|
| `pipeline` | Sorts each task by mode, track and size, and says which tool to use in each phase |
| `radio-comms` | Short, fixed-format status reports, and a readback before anything that changes state |
| `threads` | Uses subagents by default and a real thread per piece for bigger jobs, with the main thread as orchestrator |
| `/zstack:repo-bootstrap` | Adds the `docs/` and `tickets/` layout and code indexes to a repository |
| `/zstack:setup` | Lists, repairs or removes the tools zstack installed |
| `/zstack:dashboard` | Repairs, turns off or removes the local dashboard of your threads and subagents |

## How it splits up bigger jobs

A new conversation asks whether helpers should be real threads you can open in the sidebar. Subagents are the
default. For several separate jobs, such as ten tickets or a front end and a back end, it recommends threads:

```
You → main thread (orchestrator) ┬→ thread: front end → its own subagents
                                 └→ thread: back end  → its own subagents
```

Each thread runs the whole pipeline on its piece. The main thread checks and tests the result, sends it back if
something is wrong, and offers to clean up at the end. Real threads need an app that can open them, such as the
Claude desktop app; elsewhere it uses subagents.

## Good to know

- **It is always on.** A startup hook loads `pipeline`, `radio-comms` and `threads` into every session. To stop it,
  run `/plugin disable zstack@zemingzhang1`.
- **It is careful by design.** The pipeline tells Claude to stay read-only on production, never contact customers,
  and keep personal data out of files. These are instructions, not a security control.
- **The dashboard keeps a copy of your chat history.** It runs on your computer only, shows Claude Code threads,
  and stores the copy in `~/.zstack/dashboard`. Each new thread asks whether to open it. To go without it, set
  `ZSTACK_DASHBOARD=off` before you install zstack, or run `/zstack:dashboard` later.

## Licence

MIT, see [LICENSE](LICENSE). It covers this repository only. Each tool in [CREDITS.md](CREDITS.md) has its own licence.
