# M1 — Core loop (progress)

Scope is `SPEC.md` §12 M1; §5–§8 stay authoritative. This file tracks **state only** — if an item here contradicts the spec, the spec wins and the spec gets fixed.

**Done when:** Flows A and B of §1.1 work end to end, three clicks per phase.

## Decisions taken when planning

- **Data gaps closed in `data/`, not in code.** §7.2 shows defaults for audience roles, goals, styles and two facets that no file carried (only `tones.json` had a `recommended` list). Added `"default": true` to those options, matching §7.2 and §6.1 ("options that were checked in the spreadsheet carry `default: true`"); tones' `recommended` becomes `default: true` too, so one mechanism, not two.
- **Facet options get explicit, stable ids.** They were bare strings; selections are persisted from M1 and §content.md says ids are permanent. Deriving ids from text would break saved blogs on the first typo fix. Converted by script to `{ id, text }`, ids prefixed with the facet id.
- **`prefixPlural` on goal sections.** §7.1 requires a different prefix when more than one goal is selected; all prompt text lives in `data/`, so it is a field, not a string in TypeScript.
- **`data/manifest.json` lists the phase files.** The browser cannot glob a directory; hardcoding filenames in TS would make forks edit code to add a phase. `validate-data.py` checks the manifest equals the files on disk.
- **zustand for the store, persistence hand-rolled** (`subscribe` + 400 ms debounce) instead of zustand's `persist` middleware: §8 needs a failure banner, corrupt-blob quarantine under `bpg.state.v1.corrupt.<ts>`, and zod validation on load, which the middleware would have to be bent into.
- **Persisted `AppState` in M1 is `{ schemaVersion, orgProfile, blogs, ui }`.** The library is derived from `data/` at runtime because nothing edits it until M3; persisting a copy now would freeze authors on today's `data/`. `library` overrides join the persisted shape in M3 (additive, no version bump).
- **Phase state is lazy.** A phase with no `phaseStates[id]` renders the shipped-default preset; the entry materializes on the first preset pick, toggle, or copy. Untouched phases keep tracking `data/` updates, which is the same property §6.3 wants from the author-default layer.
- **Optional injected sections** (`structure`, `preparation`, `checklist`, `defaultOn: true`) are switched off via `PhaseState.sectionsOff: string[]`. They have no options, so `Selection` cannot express them. Spec §5 to be updated.
- **`{{topic}}` falls back to the blog title.** Flow A never asks for a topic, and `t-faq-pain`/`goal-inform` are defaults that use it. Topic is editable in *Refine context*.
- **`softRequires` drop rule:** remove `{{key}}`, a trailing `'s`, and an immediately following ` and`/` or`/`,`; collapse whitespace. Covers every `softRequires` text in `data/` (listed in the tests).
- **Line order:** library options in list order; goals in selection order (first = primary, §7.1). Drag-to-reorder / *Make primary* is not in M1 — selection order is the order.
- **Preset picker is `calcite-select`**, not a dropdown: it is a value with a current state (`Standard review (modified)`), which is what Select is for. Dropdowns stay for action menus (card `⋯`).
- **No router.** `ui.lastBlogId` decides list vs workspace; `ui.lastPhaseId` the tab. Hash routes stay M5.
- **Ids:** `crypto.randomUUID()`, no nanoid dependency.
- **Out of M1 (per §12):** per-blog custom lines, *Save as preset*, *From another article*, *Start from*, author defaults, archive, export/import, Markdown/download, changed-block highlight, debounced `aria-live`, Publication context UI (profile stays empty, so `requires` options stay hidden). Card `⋯` carries Duplicate and Delete only.

## Found while implementing

- `calcite-combobox` with `allow-custom-values` inserts its own item for a typed value; React rendering the same value from state duplicated it. Fixed in `OptionCombo`; recorded in PROJECT.md known issues.
- React 19 drops a bare boolean `data-*` attribute on custom elements, so the fix above silently removed every item until it used `data-managed="true"`.
- `calcite-dropdown`'s `trigger` slot is deprecated in 5.1; anchored with `referenceElement`.
- `createBlog` took two `now()` calls; when they straddled a millisecond the new blog skipped its setup step. One timestamp now, covered by `store.test.ts`.
- The `pagehide` flush re-wrote state after a write had already happened (timer never cleared). Fixed.
- No way to edit an article's title or description after creating it, although M1 is "blogs CRUD". Added *Edit details* to the card `⋯` menu and the workspace header (owner's review).
- Seeding that dialog from `calciteDialogBeforeOpen` read the previous `blog` (event fired before the handler re-bound). Remount per opening instead.
- The ~65ch reading width made soft wraps look like line breaks inside bullets; removed at the owner's request, SPEC §4.2 updated.
- `Familiar with {{domain}}` and `Facilitate the adoption of {{product}}` read as broken fragments under `softRequires`; switched to `requires`.

## Tasks

### 1. Data
- [x] `default: true` on roles (dev, low-code, planning, IT), goal `goal-try`, styles (technical, informative, argumentative, expository), tones (the six `recommended`), facets `concerns` (first five) and `seniority` (senior, expert); drop `recommended`
- [x] Facet options → `{ id, text }`, ids `<facet>-<slug>`
- [x] `prefixPlural` on the five goal sections
- [x] `data/manifest.json` + validator check; validator checks facet option ids unique
- [x] `npm run validate:data` → 0 errors

### 2. Schemas and loading (`src/data-schema/`, `src/lib/`)
- [x] zod schemas for every `data/` file; ids normalized on load (`Id[]` presets → `Selection`)
- [x] `loadData()` fetches `${BASE_URL}data/…`, validates, returns a `Library`; `calcite-loader` while loading, `calcite-notice` on failure naming the file
- [x] Test: every real `data/` file parses through the schemas (reads from disk)
- [x] Delete `src/app/phases.ts` and its test

### 3. Store and persistence
- [x] zustand store: blogs CRUD (create with shipped config defaults, rename, duplicate, delete), config edits, phase selection, preset apply, sectionsOff toggle, customizeOpen, copy stamp, ui
- [x] `localStorage` key `bpg.state.v1`, 400 ms debounce, write-failure banner, zod on load, corrupt blob quarantined + banner with download
- [x] Tests: round-trip, corrupt quarantine, write failure flag

### 4. Assembly engine (`src/features/prompt/`)
- [x] Placeholder resolution: overrides → intrinsic → profile; `requires` hides, `softRequires` drops, else literal + unresolved count
- [x] Line templates for journey phase, CTA, POV, related content (one bullet per sub-field), audience facets
- [x] Sections: options, `fromConfig` audience / goals / blogTypeStructure (children) / blogTypePreparation / blogTypeChecklist; empty sections omitted
- [x] Tests: snapshot per phase with defaults; the three empty-key behaviors; goals plural prefix; structure children indentation

### 5. UI
- [x] Blogs list: empty state (sentence + **New article**; Import disabled until M2), cards with role/goal chips, last edited, phase dots, `⋯` Duplicate / Delete (confirm dialog)
- [x] New-article dialog: title (required), description
- [x] Workspace header: back to Blogs, title, setup summary bar with **Edit setup**
- [x] Setup editor in place: audience roles, goals, tones, styles (comboboxes, tone/style descriptions); *Audience details* (facets); *Refine context* (topic, journey phase, CTA, POV, related content, reading time); **Continue**
- [x] New blog opens with the setup editor expanded on Phase 1
- [x] Phase tabs from data; purpose; preset select with `(modified)`; **Customize (N lines)** sticky per phase
- [x] Customize panel: one `calcite-block` per section with `checked/total`, `calcite-list` multiple selection, hidden options excluded; read-only Audience/Goal blocks linking to setup; switches for optional injected sections; Phase 1 blog-type select with description, use-when, outline
- [x] Preview: unresolved placeholders underlined + icon; footer chars, ~tokens, unresolved count, draft reminder when `needsDraft`
- [x] Copy: clipboard, 2 s inline confirmation, stamps `lastCopiedAt` + `touched`
- [x] Register every new Calcite component in `src/app/calcite.ts`

### 6. Docs
- [x] SPEC §5 (`sectionsOff`, persisted shape in M1), §6.1 counts/defaults, §7.1 plural prefix, §7.2 example regenerated from the engine, §3.2 preset select
- [x] PROJECT.md file map + known issues found on the way

## Verification
- [x] `npm run validate:data`, `lint`, `format:check`, `tsc -b`, `test`, `build`
- [x] Flow A in the browser: empty state → New article → title → setup (change roles) → Continue → Phase 1 prompt → Copy
- [x] Flow B: reload → pick article → Phase 3 → preset → Copy — Open, tab, Copy: three clicks, preset optional
- [x] Reload keeps everything; corrupt `bpg.state.v1` by hand → banner, blob kept
- [x] Console clean, no 404s, no third-party requests (dev and `vite preview` under the base path); dark mode + <800 px overlay checked
- [x] Keyboard: Tab reaches every workspace control in order (back, tabs, panel, blocks, setup, preset, Customize, prompt, Copy); inner keys of combobox/list/dialog are Calcite's own
- [ ] Deployed URL after push: data loads under the base path
