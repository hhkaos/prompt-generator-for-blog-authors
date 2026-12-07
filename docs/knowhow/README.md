# Know-how protocol

Accumulated judgment about this project: what it expects, recurring mistakes, the owner's taste, and approaches already rejected. Plain markdown in git on purpose — reviewable in diffs, readable by any agent, no infrastructure.

Entries are in English, so they travel if this repo is shared publicly.

## Index

| Area | Read it when |
|---|---|
| [`calcite.md`](calcite.md) | Touching any UI, component, style, or theme |
| [`content.md`](content.md) | Touching `data/**` or the text of any prompt line |
| [`product.md`](product.md) | Changing scope, UX structure, or proposing a feature |

## Consult

Before planning a task, read only the areas it touches. If the task conflicts with something recorded here, say so **before** starting, with the entry quoted. Mention in one line which entries shaped the approach.

## Capture

Signals worth capturing: a correction, a stated preference, a non-obvious approval, a rejection, a silent or long-lived bug, repetition, wasted turns.

Keep an entry only if it meets **two or more** of: recurring, severe, silent, or an owner expectation a good new developer would not guess. Skip anything derivable from the code, one-off, task status, or a number that will go stale.

**Guardrail before prose.** A test, check script, or schema beats a paragraph. `data/*.json` validation belongs in zod, not here.

**Propose, don't write.** Batch proposals at natural pauses: candidate / why / scope / guardrail option / destination / exact diff / what it replaces.

Write entries short: the rule first, then the failure mode, then how it bit us. Edit an existing entry rather than appending a contradiction.

## Challenge

If a request looks wrong, ambiguous, too broad, or contradicts an entry here, say so once with evidence, then follow the owner's decision. Compliance that hides a known problem is the failure mode this file exists to prevent.

## Review

When an always-loaded context file passes ~150 lines, prune: stale entries, duplicates, anything now covered by a guardrail, anything too broad to act on.

---

Adapted from the `init-knowhow` skill proposal: https://github.com/hhkaos/ai-codings-agents-resources/issues/3
