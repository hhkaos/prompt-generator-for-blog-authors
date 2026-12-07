# Prompt Generator for Blog Authors — Codex

> A static SPA that helps blog authors generate ready-to-paste AI prompts for ideating and reviewing their articles.

Project-level instructions for the AI agent. Read this at the start of every session.

Read `PROJECT.md` for full project context: stack, architecture, commands, coding style, constraints, Calcite patterns, known issues, deployment, and git conventions.

**Status: M0 (shell) complete, deployed.** Next step is M1 in `SPEC.md` §12 — data loading, blogs CRUD, the configuration editor, and the assembly engine.

---

## Behaviour rules

### Plan each milestone in `docs/plans/`

Before implementing a milestone, write the plan there as checkboxes with the decisions taken, and tick them as you go. Scope changes go in `SPEC.md`, never in the plan file. Delete the file when the milestone closes — by then its content lives in the code and the spec.

### Verify UI changes in the real app

A passing build is not evidence that a UI change works. Run the app, drive it, and check the deployed URL as well as localhost — the base path is where things break. M0's asset bug produced a clean build, clean types, and 404s on every icon.

### When you need information from me

- Ask one question at a time — never a list of questions at once.
- For each question, propose 2–4 likely answers as options I can confirm, correct, or replace.
- Wait for my answer before continuing.
- If you are about to write code for something that might already exist, ask first: "Does X already exist in this codebase?"

### Ask before destructive actions

Confirm before: deleting files, force-pushing, resetting git state, dropping packages.

### Keep responses concise

Prefer showing changed code over explaining it. Use markdown link syntax for file references.

---

## Closing the loop (always follow these — non-negotiable)

These rules apply in every session regardless of other settings.

### After fixing a bug or correcting wrong AI behaviour

Once a problem is resolved, ask:

> "Should I update any context file to prevent this mistake in future sessions? (`PROJECT.md`, `SPEC.md`, `docs/knowhow/`, known issues table, what-to-avoid list)"

Do not assume the answer is no. The goal is to make each mistake a one-time event.

### After any specification change

If requirements, scope, constraints, or data models changed during the session, ask:

> "`SPEC.md` may be out of date — want me to update it with what changed?"

Never let the spec drift silently from what was agreed in conversation.

### After discovering a new API quirk, gotcha, or non-obvious behaviour

Add it to the **Known issues / differences** table in `PROJECT.md` and ask the user to confirm the entry before closing. Know-how entries follow `docs/knowhow/README.md`: propose, don't write.

### After completing a significant feature or milestone

Ask:

> "Should I update `docs/plans/`, `PROJECT.md`'s architecture section, or `AGENTS.md`'s status line to reflect what was built?"

### When something in this context file turns out to be wrong

Correct it immediately. Do not continue working around a known inaccuracy in the instructions.
