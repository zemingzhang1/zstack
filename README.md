# zstack

A Claude Code plugin that runs every task, feature or support ticket, through one pipeline:

```
Plan → Challenge → Build → Review → Ship → Learn
```

It is built on top of eleven open-source projects by other people. **See [CREDITS.md](CREDITS.md).**

## Install

Inside Claude Code:

```
/plugin marketplace add zemingzhang1/zstack
/plugin install zstack@zemingzhang1
```

Then start a new session. zstack adds [its dashboard](#good-to-know) in the background. To add the tools the
pipeline uses, run `/zstack:setup`. It shows you the plan and asks before it installs anything.

## What you get

| Skill | What it does |
|---|---|
| `pipeline` | Sorts each task by mode, track and size, and says which tool to use in each phase |
| `radio-comms` | Short, fixed-format status reports, and a readback before anything that changes state |
| `threads` | Uses subagents by default and a real thread per piece for bigger jobs, with the main thread as orchestrator |
| `/zstack:repo-bootstrap` | Adds the `docs/` and `tickets/` layout and code indexes to a repository |
| `/zstack:setup` | Installs the other tools from their official sources |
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
- **It installs a dashboard.** Your first new thread after installing zstack downloads
  [CCAM](https://github.com/hoangsonww/Claude-Code-Agent-Monitor), by Son Nguyen, in the background. It takes a
  few minutes and needs Git and Node.js 22.22 or newer. After that, each new thread asks whether to open it.
  It runs on your computer only, shows Claude Code threads, and keeps a copy of your chat history in
  `~/.zstack/dashboard`.
- **You can say no to the dashboard.** Set the environment variable `ZSTACK_DASHBOARD=off` before you install
  zstack, or run `/zstack:dashboard` later to turn it off or remove it.

## Licence

MIT, see [LICENSE](LICENSE). It covers this repository only. Each tool in [CREDITS.md](CREDITS.md) has its own licence.
