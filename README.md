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

Then start a new session. To add the tools the pipeline uses, run `/zstack:setup`. It shows you the plan
and asks before it installs anything.

## What you get

| Skill | What it does |
|---|---|
| `pipeline` | Sorts each task by mode, track and size, and says which tool to use in each phase |
| `radio-comms` | Short, fixed-format status reports, and a readback before anything that changes state |
| `threads` | Uses subagents by default and a real thread per piece for bigger jobs, with the main thread as orchestrator |
| `/zstack:repo-bootstrap` | Adds the `docs/` and `tickets/` layout and code indexes to a repository |
| `/zstack:setup` | Installs the other tools from their official sources |
| `/zstack:dashboard` | Installs a local dashboard of your threads and subagents, then offers to open it at the start of every new thread |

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
- **The dashboard is optional.** Nothing starts until you run `/zstack:dashboard`. After
  that, each new thread asks whether to open it. The Claude desktop app shows it beside the chat; other apps show it their own way or give you the link. It runs on your computer
  only and shows Claude Code threads.

## Licence

MIT, see [LICENSE](LICENSE). It covers this repository only. Each tool in [CREDITS.md](CREDITS.md) has its own licence.
