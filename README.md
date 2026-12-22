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
| `/zstack:repo-bootstrap` | Adds the `docs/` and `tickets/` layout and code indexes to a repository |
| `/zstack:setup` | Installs the other tools from their official sources |
| `/zstack:dashboard` | Installs a local dashboard of your threads and subagents, then shows it at the start of every new thread |

## Good to know

- **It is always on.** A startup hook loads `pipeline` and `radio-comms` into every session. To stop it,
  run `/plugin disable zstack@zemingzhang1`.
- **It is careful by design.** The pipeline tells Claude to stay read-only on production, never contact customers,
  and keep personal data out of files. These are instructions, not a security control.
- **The dashboard is optional.** Nothing starts until you run `/zstack:dashboard`. In the Claude desktop app
  it opens beside the chat; other apps show it their own way or give you the link. It runs on your computer
  only and shows Claude Code threads.

## Licence

MIT, see [LICENSE](LICENSE). It covers this repository only. Each tool in [CREDITS.md](CREDITS.md) has its own licence.
