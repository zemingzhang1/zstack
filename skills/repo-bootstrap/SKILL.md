---
name: repo-bootstrap
description: Set up a repository, or a knowledge-only workspace, for the engineering pipeline. Creates the docs/ and tickets/ layout, adds a CLAUDE.md, builds the CodeGraph and code-review-graph indexes, creates the Serena project, and updates .gitignore. Use only when the user asks to bootstrap a repo or runs /repo-bootstrap.
disable-model-invocation: true
---

# Repo bootstrap

Run from the root of the target repository. Every step is safe to repeat: create what is
missing, and never overwrite a file that exists.

## 0. Choose the target
- Inside a git repo: use its root (`git rev-parse --show-toplevel`).
- Not in a repo, or the work is about data or process rather than code: offer a
  **knowledge-only workspace** (for example `~/support-workspace/`). It gets steps 1, 2 and 6 only.
- Show the target path and `git status --short` before changing anything.

## 1. Create the layout (only what is missing)
```
docs/knowledge/systems.md
docs/knowledge/glossary.md
docs/knowledge/runbooks/.gitkeep
docs/knowledge/queries/.gitkeep
docs/solutions/.gitkeep
docs/known-issues.md
tickets/.gitkeep
```

Starting content:
- `systems.md`: `# Systems`, then a table with the header `| System | What it does | Owner | Where logs live |`
- `glossary.md`: `# Glossary`, then a table with the header `| Term | Meaning |`
- `known-issues.md`: `# Known issues`, then a table with the header
  `| Symptom | Root cause | Fastest way to confirm | Fix or workaround | Lesson | Times seen | Last seen (UTC) |`

## 2. CLAUDE.md
If the repo has no `CLAUDE.md`, create one:
```
Follow the zstack pipeline skill. Repo-specific notes below.
```
If it has one, leave it alone and offer to add that line.

## 3. .gitignore
Do this before building the indexes. Append only the lines that are missing:
```
.codegraph/
.code-review-graph/
.serena/cache/
```

## 4. Build the indexes
Check that each command exists first. If one is missing, report it and go on to the next.

| Tool | Command | Check |
|---|---|---|
| CodeGraph | `codegraph init --yes` | `codegraph status` |
| code-review-graph | `code-review-graph build` | `code-review-graph status` |
| Serena | `serena project create`, then `serena project index` | `.serena/project.yml` exists |

- Skip `serena project create` if `.serena/project.yml` exists.
- `serena`, `codegraph`, `code-review-graph` and `openspec` come with zstack and run by name while it is enabled.
- Do not run `code-review-graph install` or `codegraph install` here. Both rewrite agent
  configuration, and their MCP servers are already registered at user scope.
- Serena is registered with `--project-from-cwd`, so it activates the project when a session
  starts in the repo. For the current session, reconnect it from `/mcp`.

## 5. First systems.md
Offer to draft `docs/knowledge/systems.md` by exploring the repo with CodeGraph. Cite a file path
for every claim, and write `UNKNOWN` for an owner or log location the code does not show.

## 6. Commit
1. Look through `docs/` and `tickets/` for customer data: names, emails, phone numbers, account
   details, raw rows. Leave any such file out and list it for the user.
2. Show the exact file list and the branch, then wait for a yes.
3. Stage those files by name, never with `git add -A`, and commit. Do not push.

## 7. Report
One line per step: created, already there, skipped (with the reason), or failed (with the exact error).
