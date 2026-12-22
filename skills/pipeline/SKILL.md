---
name: pipeline
description: One six-phase pipeline (Plan, Challenge, Build, Review, Ship, Learn) for features and support tickets. Use at the start of every task to classify it by mode, track and size, and to pick the right tool for each phase.
---

# One pipeline for features and tickets (always on)

Every task runs through the same six phases. What changes is the **mode** (Feature or Ticket),
the **track** (what kind of fix), and the **size** (how much process).

```
Plan → Challenge → Build → Review → Ship → Learn
```

---

## 0. Before anything: classify the task (one line, show it to me)

```
MODE: feature | ticket    TRACK: code | data | config | knowledge | wai    SIZE: trivial | easy | medium | hard
```

### Mode
- **Feature**: the desired behavior is known and agreed ("add X", "change Y to Z").
- **Ticket** (product support): starts from a symptom, a customer report, a ticket ID, or an alert ("X is broken for customer Y", "numbers look wrong", "job didn't run", "how do I…"). Cause and fix type aren't known yet.

### Track (what the fix will touch; may change after Plan)
| Track | Needs the codebase? | Examples |
|---|---|---|
| **code** | Yes | Bug in app, pipeline, or dbt model |
| **data** | Queries only | Bad rows, missed load, stale table, backfill |
| **config** | Sometimes | Flag, schedule, permission, env var, connection |
| **knowledge** | No | How-to question, process question, docs gap, internal procedure |
| **wai** | Maybe | Working as intended: explain and cite why |

### Size (how much process to apply)
| Size | Signals | Phases to run |
|---|---|---|
| **trivial** | Typo, one-line fix, a fact lookup | Just do it. No pipeline. |
| **easy** | Clear cause, one file or one query, low risk | Plan (3–5 lines) → Build → Review (self-check) → Learn if new |
| **medium** | Several files or systems, some unknowns | All six phases, one tool per phase |
| **hard** | Unclear cause, many hypotheses, prod data, many customers, new project | All six phases + `/pstack:arena` or a dynamic workflow (`ultracode:`) + mandatory human checkpoints |

Re-size if new evidence changes the picture. Say so in one line.

---

## 1. Always-on rules
- **Superpowers** is the only automatic router. Other frameworks run only when a phase calls for them.
- **One tool per phase.** Never two planners or two build loops on one task.
- **Hand off through files**, not chat memory: spec, ticket file, review notes.
- **Read before you plan.** Always search the knowledge base (§2) first, and cite what you used.
- **Read-only first** on anything production. No writes to prod DBs, warehouses, Airflow state, buckets, or prod config without my explicit approval in chat.
- **Never contact customers or post to support threads.** Draft only; a human sends.
- **No PII** in files, commits, or the knowledge base. Use IDs, counts, and redacted samples.
- **Evidence over plausibility.** Every claim cites a query result, log line, commit, doc, or code path.
- **Escalate to a human immediately** on: data loss or corruption, security or privacy exposure, prod down, many customers affected, wrong numbers already sent out, or two investigation rounds with no confirmed hypothesis.

---

## 2. Knowledge base (domain knowledge lives here, in the repo)

```
docs/
  knowledge/
    systems.md        # what each system/service/pipeline does, owners, where logs live
    glossary.md       # internal terms, customer names → IDs, metric definitions
    runbooks/         # step-by-step "how we do X" (one file per procedure)
    queries/          # saved, read-only diagnostic queries (one file per question)
  solutions/          # lessons learned (written by /ce-compound)
  known-issues.md     # one row per recurring symptom
tickets/              # one working file per ticket: TICKET-<id>.md
```

- **Plan** reads: `known-issues.md` → `solutions/` → `knowledge/` → past `tickets/`.
- **Build** on the knowledge, data, and config tracks follows a runbook from `knowledge/runbooks/` when one exists.
- **Learn** writes back: lessons go to `solutions/`. A new procedure becomes a runbook. A new useful query goes to `queries/`. New terms go to `glossary.md`.
- If I explain something about our domain during a task, offer to save it as a runbook, glossary entry, or query.

---

## 3. The six phases

### Phase 1 — Plan
**Feature mode**
- Existing repo: **OpenSpec** change spec. New large project: **BMAD Method**.
- Output: spec file.

**Ticket mode** (this is where most ticket work happens)
1. **Intake.** Create `tickets/TICKET-<id>.md` (template in §5). Restate the problem as observed vs expected, with customer ID, time window, and the exact object (report, job, endpoint, record).
2. **Severity.** S1–S4 (§4). S1 means escalate before anything else.
3. **Prior match.** Search the knowledge base (§2). If there's a match, test whether it applies and cite it.
4. **Reproduce.** Lowest-risk environment first. For data: a read-only query showing the problem plus a control query for a healthy customer. For pipelines: task logs, run history, upstream freshness, dbt test results.
5. **Investigate.** Use **Superpowers systematic-debugging**: hypotheses first, one variable at a time, no fixes yet. Fill the hypotheses table. Check what changed: deploys, PRs, dbt changes, config, upstream schema, data volume.
   - Code tracing: **CodeGraph** (flow), **Serena** (definitions/references), pstack `how` (explain a subsystem), pstack `why` (why the code is like this).
   - Hard tickets: `ultracode:` workflow with one read-only worker per hypothesis.
6. **Root cause.** A 5 Whys chain, each step labeled **Confirmed / Supported / Inferred**. The final step can't be Inferred. Separate trigger, root cause, and detection gap.
7. **Decide the track** and the fix. Output: the filled-in ticket file.

### Phase 2 — Challenge
- **Feature:** Matt Pocock's **"grill me"** against the spec. Resolve every open question.
- **Ticket:** **`/pstack:interrogate`** on the ticket file (does the evidence prove the root cause?), plus **"grill me"** to list the questions a human must answer. Surviving doubts go back to Plan as new hypotheses.
- Skip for **easy** size.

### Phase 3 — Build
| Track | How |
|---|---|
| **code** | **Superpowers** TDD: the failing test reproduces the feature or ticket. Use **Serena** for edits and **CodeGraph** to explore. |
| **data** | Correction script + dry-run SELECT showing the exact rows affected + rollback. **Human approves and runs it.** |
| **config** | Exact diff + rollback. **Human applies it.** |
| **knowledge** | Draft the answer from `knowledge/` + `solutions/`, citing sources. If the docs are missing or wrong, draft the doc or runbook update. |
| **wai** | Cite the spec, code, or decision that shows it's intended. Flag it if the intended behavior seems bad for customers. |
- Risky choice between options (e.g. backfill vs. reprocess vs. patch forward): run **`/pstack:arena`** first.
- Add a **detection follow-up** where it fits: dbt test, data-quality check, alert, or monitor.

### Phase 4 — Review
| Track | How |
|---|---|
| **code** | **code-review-graph** (blast radius) + **`/pstack:interrogate`** on the diff |
| **data / config** | Re-run the reproduction; before/after counts; reconcile against the source of truth; check the control customer |
| **knowledge / wai** | Check every claim against its cited source |
- **Ticket mode, every track:** prove the fix from the **customer's view** (same report or query, same customer and window) and confirm the blast-radius list is fixed too.

### Phase 5 — Ship
- **code:** **gstack** QA and release.
- **data / config:** a human applies the change. Record who and when in the ticket file.
- **Ticket mode:** draft the **customer reply** (what happened, who was affected, what was done, any action needed, what prevents a repeat; plain language, no internal names or blame) plus a short **internal note**. A human sends both.

### Phase 6 — Learn
- **`/ce-compound`** → lesson in `docs/solutions/` (root cause, how it was found, the fastest way to confirm it next time).
- Ticket mode: add or update the row in `docs/known-issues.md`. A third repeat means opening a prevention fix as feature work.
- Update `knowledge/`: new runbook, saved query, or glossary term.
- Write "no new lesson" if there's none.

---

## 4. Ticket severity
| Sev | Meaning | Response |
|---|---|---|
| **S1** | Data loss/corruption, security exposure, prod down, many customers, wrong numbers already sent | **Stop. Page a human.** Read-only evidence and a status note only |
| **S2** | Key customer blocked, core report or pipeline wrong or late, no workaround | Investigate now; human approves any fix |
| **S3** | Workaround exists, cosmetic or single-customer issue | Normal pipeline |
| **S4** | Question, how-to, misunderstanding | Usually knowledge or wai track, size easy |

---

## 5. Ticket file template: `tickets/TICKET-<id>.md`
Copy `ticket-template.md`, which sits next to this skill file, and fill it in.

---

## 6. Definition of done
**All tasks (medium and hard):**
- [ ] Classification line stated (mode, track, size)
- [ ] Knowledge base searched first, sources cited
- [ ] Challenge phase done, or skipped because size is easy
- [ ] Review done for the track (§3, Phase 4)
- [ ] Lesson / knowledge update recorded, or "none"

**Feature extras:** spec exists; tests written first; full suite, lint, and types pass; blast radius + interrogate addressed.

**Ticket extras:** reproduced, or "cannot reproduce" documented; root cause's final why is Confirmed or Supported; customer-view verification with a control; customer reply + internal note drafted; prod changes applied by a human; detection follow-up filed or reason given.

---

## 7. Tool routing
The full table of which tool to use for what is in `tool-routing.md`, next to this skill file.
