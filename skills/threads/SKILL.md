---
name: threads
description: When to use subagents and when to open real threads, how the main thread orchestrates them, and the clean-up at the end. Use at the start of a new conversation, when a request is several separate jobs, and when the work is finished.
---

# Threads and subagents

Skip all of this if this is a helper thread that another thread opened, or a scheduled or headless run that nobody is watching.

## 1. Start
Only in the first reply of a new conversation, never when one continues after a summary, ask this before the request itself, as a clickable question if you can (AskUserQuestion). Then get on with the request.

**"Show subagents as threads?"** Put the answer you recommend first:
- **No** (normal subagents) by default.
- **Yes** when the request is several separate jobs, such as 10 tickets, 10 alerts, a deployment plus other work, or a project with a front end and a back end.

Do not ask if the user has already said which they want, or in an app that cannot open threads.

## 2. Threads
On a yes, or when the user asks for threads later, this thread is the orchestrator:
- **Split** the work into one thread per ticket, alert or part, and list them in one line before you start. First settle what the parts share, such as the API between a front end and a back end, and put it in every brief.
- **Open** each with start_session (that yes is the user asking for it) and link it. The brief says that it is a helper thread, its one job, which files are its own, what done looks like, and that it may use its own subagents but opens no more threads. Two threads never edit the same files.
- **Each thread is a full worker.** Its brief says to run the whole pipeline on its piece, with its own challenge and review, before it reports. Some commands start only when the user types them, such as `/pstack:interrogate`, `/pstack:arena` and `/grill-me`. At those steps it has a fresh, read-only subagent try to break the work, and says that it did this instead.
- **Check** the real result yourself when a thread finishes: read it (list_events), look at the changes, run the tests, then test the parts together. Its own report is not proof.
- **Send it back** to the same thread (SendMessage) if something is wrong, with what failed and how to see it, then check again. After two failed rounds on the same problem, stop and ask the user.
- **Approvals:** threads follow the same rules as this one. Pass on the user's go-ahead only for what the user actually approved.

If the answer was No and the job later turns into several separate ones, ask again.

## 3. Finish
When, in your judgement, the whole job is done and written down, ask once: **"Do you want me to clean up?"** Name the helper threads this thread opened. On a yes, archive them, which can be undone; delete them only if the user says delete. If there are none, do not ask.
