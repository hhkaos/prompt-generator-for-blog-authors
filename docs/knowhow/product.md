---
paths: ["SPEC.md", "README.md"]
---

# Product decisions

## Rules

- **`SPEC.md` is the authoritative design.** Update it in the same change that alters behavior; a divergence between spec and code is a bug in the spec.
- **Success criteria decide what gets cut** (`SPEC.md` §1.1): replacing the owner's spreadsheet, and producing reviews that catch real problems. When a milestone runs long, cut sharing polish before the speed of configure → copy or the quality of `data/`.

## Taste

- **Prompt-first.** A phase opens showing a finished prompt. Per-line control exists behind **Customize**; it is not the default interaction. The spreadsheet used checkboxes because a spreadsheet has nothing else.
- **Never overwhelming** outranks feature completeness. A new entity to learn needs to earn its place.
- Confirmation only where something is destructive. Reminders are quiet (`calcite-notice`), never blocking dialogs.

## Rejected

- **Storing the draft** — the article stays in the author's editor. Decided: keeps unpublished content out of `localStorage` and avoids two competing copies. Cost accepted: one attachment per phase. Do not re-propose a draft textarea.
- **Add-only import merge** — makes shared standards unusable; every round trip multiplies duplicates.
- **Replace-all import** — a backup mechanism, not a sharing one; cannot express "take their blog types, keep my articles".
- **Configuration encoded in the URL hash** — dies on URL length. Not the same as importing *from* a URL, which is supported: `raw.githubusercontent.com` sends `access-control-allow-origin: *`, but `github.com/.../raw/...` 302s without CORS headers, so pasted URLs must be normalized.
- **A backend, accounts, telemetry, or calling an LLM from the app.** It generates prompts; it never runs them.

## Working agreements

- Run `init-memory` **after** the M0 scaffold exists, not before: four of its question groups (commands, architecture, data flow, deployment) would be `_TBD_` today.
- `init-spec` is not applicable — `SPEC.md` already exists and is richer than its template. `review-spec` is the right tool for deepening it.
