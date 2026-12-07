# Prompt Generator for Blog Authors

> A static SPA that helps blog authors generate ready-to-paste AI prompts for ideating and reviewing their articles.

This file is the shared AI context for this project. It is read by all AI coding agents.
Agent-specific behaviour rules live in each agent's own file (`CLAUDE.md`, `AGENTS.md`).

---

## What this project is

Blog authors configure an article once — audience, goal, blog type, tone, style — and the app assembles a finished prompt for each of five phases: ideation, initial review, technical accuracy, readability, and final pass. It is a port of a nine-tab spreadsheet the owner used for the same job.

Everything runs in the browser. There is no backend, no account, and no model call: the app produces prompt text that the author pastes into their own assistant, along with the draft. The draft itself never enters the app.

---

## Read before planning

| File | What it settles |
|---|---|
| `SPEC.md` | **The authoritative design.** §1.1 user flows, §3 the Calcite integration contract, §5 data model, §7 prompt assembly, §9 export/import, §12 milestones |
| `docs/knowhow/` | Pitfalls, taste, and **approaches already rejected**. Read the area file for what you are touching, and say so if a task conflicts with an entry |
| `docs/plans/` | The milestone in flight: task checkboxes, decisions taken, and verification steps. Deleted when the milestone closes |

> Requirements source of truth: `SPEC.md`. This file covers **how to work** in the project, not what to build.

---

## Working agreement

- **Calcite APIs come from the docs, never from memory.** The `esri-developer` MCP server (`.mcp.json`) and the `build-with-calcite-design-system` skill are configured for this. Reasons in `SPEC.md` §14. Attribute names and CSS variables are exactly what memory gets wrong, and M0 shipped two corrections to the spec because of it.
- **After touching `data/**`, run `npm run validate:data`.** It enforces relationships no per-file schema can see, and it caught real drift on its first run.
- **All prompt text lives in `data/*.json`**, never hardcoded in components. Forks are expected to customize by editing JSON.
- **Challenge a request that conflicts with a recorded decision**, once, with the entry quoted — then follow the decision made.

---

## Commands

```bash
npm install          # also vendors Calcite assets and copies data/ into public/
npm run dev          # Vite dev server, served at /prompt-generator-for-blog-authors/
npm test             # Vitest
npm run lint         # oxlint
npm run format       # Prettier (markdown is deliberately excluded)
npm run build        # tsc -b && vite build
npm run validate:data  # data/** relationship checks, also runs in CI
```

`npm install` and `npm run build` copy the Calcite assets into `public/assets` and `data/` into `public/data`. Both are gitignored build inputs — edit `data/` at the repo root, never `public/data`.

---

## Stack

| Concern | Choice |
|---|---|
| Language | TypeScript 7, React 19 |
| Bundler | Vite 8, `base: '/prompt-generator-for-blog-authors/'` |
| UI | Calcite Design System `@esri/calcite-components` **pinned exactly to 5.2.2**, Custom Elements build |
| State | zustand + `localStorage` persistence, single key `bpg.state.v1` (M1) |
| Validation | zod at runtime, `scripts/validate-data.py` across files |
| Lint / format | oxlint (ships with the Vite template) + Prettier |
| Tests | Vitest; Playwright smoke test planned for M4 |

---

## File map

```
data/                   predefined content: audiences, goals, tones, styles,
                        blog types, and the five phases. Human-reviewable, fetched
                        at runtime, editable by forks without a rebuild
data/manifest.json      the phase files to load, in tab order (a browser cannot
                        list a directory; the validator checks it against disk)
docs/knowhow/           accumulated judgment: pitfalls, taste, rejected approaches
docs/plans/             the milestone in flight, as checkboxes
scripts/validate-data.py  cross-file checks, no dependencies, runs without a build
src/app/calcite.ts      the only place Calcite elements are registered
src/app/calcite-assets.ts  sets the asset path; must stay a separate module
src/app/App.tsx         root: loads data/, storage banners, list vs workspace
src/app/Workspace.tsx   the §3.3 layout: phase tabs, Customize panel, prompt
src/app/store.ts        zustand store + debounced localStorage persistence
src/data-schema/        zod schemas for data/ and the Library they build
src/features/blogs/     blogs list, new-article and delete dialogs
src/features/config/    setup editor and summary bar, shipped config defaults
src/features/phases/    Customize panel (option blocks, blog type, switches)
src/features/prompt/    assembly engine, placeholder resolution, prompt view
src/lib/                state types + zod, storage, data loading, hooks
src/test/               test helpers (reads the real data/ from disk)
SPEC.md                 source of truth for requirements
```

---

## Architecture

The app is a single page. `src/app/calcite.ts` registers the Calcite elements the app uses; `AppShell.tsx` renders Calcite's "configuration and preview" pattern — the assembled prompt occupies the Shell's content area, the per-line options live in a `calcite-shell-panel` that starts collapsed and opens on **Customize**.

From M1, state lives in a zustand store persisted to one `localStorage` key, and the `data/*.json` files are fetched at startup and validated with zod.

### Data flow

`data/*.json` fetched at startup → validated with zod → author's configuration (zustand, persisted) → assembly engine resolves `{{placeholders}}` and selected option lines → prompt preview → clipboard.

---

## Coding style

- TypeScript throughout. Calcite elements are used directly as custom elements — no wrapper components that only restyle or rename one.
- Calcite **design tokens** for every colour, space, and type value; CSS modules strictly for layout. No Tailwind, no second UI library.
- Comments explain why, not what. Match the density of the surrounding file.

---

## Constraints

- No backend, no accounts, no telemetry, and **no LLM calls** — the app generates prompts, it never runs them.
- The draft is never stored. It stays in the author's editor; phases 2–5 rely on the author attaching it in their assistant.
- Must work offline and behind a locked-down network: no third-party requests at runtime.
- Bundle budget under 500 KB gzipped for the initial route.

---

## Key technical patterns

**Calcite**

- `setAssetPath(import.meta.env.BASE_URL)` — the parent of the asset directory, **not** `BASE_URL + 'assets/'` as the Get started page shows. It lives in `src/app/calcite-assets.ts`, imported before the component imports, because ES imports are hoisted.
- Modes are the CSS `color-scheme` property, not a class. `normal` resolves to light; following the OS takes `:root { color-scheme: light dark }`.
- `src/dependencies.ts` carries `/// <reference types="@esri/calcite-components/types/react" />`. It is what gives JSX the `calcite-*` element types, and it turns missing accessibility props into compile errors.
- React 19 does not map custom events to `onX` props. Use `useCalciteEvent` from [`src/lib/useCalciteEvent.ts`](src/lib/useCalciteEvent.ts).
- `text` is required on every `calcite-action`, including icon-only ones.

---

## What to avoid

- `@esri/calcite-components-react` — deprecated in Calcite 5.0.0.
- Tailwind, Radix, or any second UI library.
- Storing the draft; add-only or replace-all import merging; configuration encoded in the URL hash. All four are recorded rejections in `docs/knowhow/product.md` — read the entry before re-proposing.
- Writing selectors into a Calcite component's internals. It breaks on upgrade.

---

## Known issues / differences

| Thing | Documented behaviour | Actual behaviour (5.2.2) | Notes |
|---|---|---|---|
| `setAssetPath` | Point it at the assets directory | Resolves suffixes that already start with `assets/`, so it must point at the parent | Otherwise every icon and message bundle 404s, silently except in the network panel |
| `color-scheme: normal` | Reads as "auto" | Resolves to light | Calcite's stylesheet sets `:root { color-scheme: light }` |
| `--calcite-shell-panel-min-width` | Cited in older material | Does not exist | Use `--calcite-shell-panel-width` + `--calcite-shell-panel-max-width` |
| `fetch_esri_developer_doc` | Skill documents the parameter as `page_url` | Server 3.3.1 accepts `url` | Trust the server's own `tools/list` |
| `calcite-combobox allow-custom-values` | Not documented | On Enter, Calcite appends its own `calcite-combobox-item` to the light DOM. If React also renders the value from state, the item is duplicated | `OptionCombo` marks React's items `data-managed="true"` and removes the others after each change |
| `data-*` on custom elements in React 19 | A bare `data-x` renders `data-x="true"` on native elements | Omitted entirely on custom elements | Pass a string: `data-x="true"` |
| `calcite-dropdown` `trigger` slot | Older material and samples use it | Deprecated in 5.1 | Use `referenceElement` with the anchor's id or element |

---

## Deployment

GitHub Actions on push to `main` builds and publishes `dist/` to GitHub Pages. A second workflow (`ci.yml`) runs the data validator, lint, format check, types, tests, and the build on every push and pull request.

Live at <https://www.rauljimenez.info/prompt-generator-for-blog-authors/> — a project site under the owner's custom domain, so the `/<repo-name>/` path and therefore Vite's `base` stay as they are. Verify UI changes on the deployed URL, not only locally: the asset path is the kind of thing that works locally and breaks under a base path.

---

## Git conventions

- **Conventional Commits**: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`, `ci:`. Keep the body in prose, explaining why rather than restating the diff.
- Commits made by an AI agent carry a `Co-Authored-By` trailer.
- `git add -A` is fine; `.gitignore` is the guardrail. It covers `public/assets`, `public/data`, `dist/`, `node_modules/`, `.claude/settings.local.json`, and `assets/`.
- When shipping: update `SPEC.md` in the same change that alters behaviour, tick the boxes in `docs/plans/`, and propose know-how entries for anything that bit silently.
