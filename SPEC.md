# Prompt Generator for Blog Authors — Specification

> Written in English on purpose: this document is the input for implementation (human or AI) and the app's UI is 100% American English.

**Version:** 1.0 (draft) · **Target:** static SPA hosted on GitHub Pages · **Origin:** port of the "Blog prompt generator" spreadsheet (9 tabs: Audience & goal, 5 review phases, Blog types, Tones, Styles).

---

## 1. Purpose

Blog authors who review their drafts with an AI assistant need good prompts. Writing those prompts by hand is slow, inconsistent, and easy to get wrong. The spreadsheet solved this with checkboxes and formulas; it works, but it is awkward to share, impossible to use on a phone, and every new article means duplicating a tab.

This app replaces it with a focused tool:

1. Describe the article once (audience, goal, tone, style).
2. Pick a phase (ideation → initial review → technical accuracy → readability → final pass).
3. Toggle the lines you want.
4. Read the assembled prompt, copy it, paste it into your assistant.

Everything lives in the browser (`localStorage`). Nothing is uploaded anywhere. Sharing happens through explicit JSON export/import.

### Non-goals

- No account system, no backend, no analytics, no telemetry.
- No API calls to any LLM. The app **generates** prompts; it never runs them.
- No draft storage. The article itself stays in the author's editor; the app only stores configuration.
- No collaboration or real-time sync. Sharing = export a JSON file.

---

## 2. Design principles

| Principle | Consequence |
|---|---|
| **Never overwhelm** | Each phase shows 4–17 options per section, but sections start collapsed with a count badge (`Task 5/14`). Sensible defaults are pre-checked (the spreadsheet's checked rows), so a brand-new article already produces a usable prompt with zero clicks. |
| **Show the result immediately** | The prompt preview is always visible next to the controls and updates on every toggle. No "Generate" button; copy is the only commitment. |
| **One source of truth for content** | All predefined options live in reviewable JSON files under `/data`. No option text is hardcoded in components. |
| **Vendor-neutral by default** | Options referring to a company, product, or domain use `{{placeholders}}`. If the user has not filled the relevant field in **Publication context**, the option is hidden (see §6.2). The app is useful for any blog out of the box, and becomes specific once configured. |
| **Progressive disclosure of expertise** | Tones and styles carry descriptions and examples, so an author who does not know what "expository" means can still choose well. |
| **Nothing is final** | Every list is editable: rename, add, reorder, hide, reset to default. Every configuration can be revisited at any time, including after archiving. |

---

## 3. Stack and deployment

- **React 19 + TypeScript + Vite**
- **Calcite Design System** (`@esri/calcite-components` 5.2) for the entire UI. See §3.1 for the integration contract and §3.2 for the component mapping.
- **zustand** for state, with a `localStorage` persistence middleware (single namespaced key, see §8)
- **zod** for validating imported JSON and the `/data` files at build time
- No router library needed, but if deep links are wanted: `react-router` with `HashRouter` (GitHub Pages has no server-side rewrites). Hash routing lets a user bookmark `#/blog/<id>/phase/3`.
- **Deployment:** GitHub Action on push to `main` → `vite build` → publish `dist/` to GitHub Pages. `vite.config.ts` must set `base: '/<repo-name>/'`.
- **Bundle budget:** < 500 KB gzipped for the initial route. Calcite's Custom Elements build is imported component by component, so the budget is a function of §3.2's list, not of the whole library. The `/data` JSONs ship as static assets fetched at startup (not bundled), so a fork can edit them without rebuilding.

### 3.1 Calcite integration contract

Everything below was verified against the official documentation through the Esri developer MCP server (see §14); do not substitute remembered APIs for these.

**Install and load.** Calcite components are framework-agnostic web components.

```bash
npm install @esri/calcite-components
```

Use the **Custom Elements build**, which is the one recommended for frontend frameworks, importing only what the app uses (the import both loads and defines the element):

```ts
// src/app/calcite.ts — the single place where Calcite elements are registered
import "@esri/calcite-components/components/calcite-button";
import "@esri/calcite-components/components/calcite-list";
// … one line per component in §3.2
```

```css
/* src/index.css */
@import "@esri/calcite-components/main.css";
```

**Do not use `@esri/calcite-components-react`.** It is deprecated as of Calcite 5.0.0: React 19's custom elements support makes the wrapper unnecessary, and the package would pin us to a compatibility layer that is on its way out.

**Assets.** Components such as `calcite-icon` and `calcite-date-picker` load static assets from the ArcGIS CDN by default, with no path configuration. For this app, **vendor them locally instead**:

```bash
cp -r node_modules/@esri/calcite-components/dist/cdn/assets/* ./public/assets/
```

```ts
import { setAssetPath } from "@esri/calcite-components/dist/components";
setAssetPath(`${import.meta.env.BASE_URL}assets/`);
```

Three reasons: the app must keep working offline and on a locked-down network, a GitHub Pages deployment under `/<repo-name>/` needs `BASE_URL` respected anyway, and an author's browser should not make third-party requests while they edit private drafts. Note that the asset directory **must be named `assets`** to match what the components expect, and that the docs state the asset layout may change in any release without that counting as a breaking change — so pin the Calcite version exactly and re-copy assets on every upgrade.

**Events in React 19.** React 19 sets properties and attributes on custom elements correctly, but it does not map arbitrary custom events (`calciteListChange`, `calciteCheckboxChange`, …) to `onX` props. Wrap that once rather than scattering `useEffect` blocks:

```ts
export function useCalciteEvent<T extends HTMLElement, E extends Event = CustomEvent>(
  ref: React.RefObject<T | null>,
  event: string,
  handler: (e: E) => void,
) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fn = (e: Event) => handler(e as E);
    el.addEventListener(event, fn);
    return () => el.removeEventListener(event, fn);
  }, [ref, event, handler]);
}
```

**Styling.** No Tailwind, no CSS framework. Use Calcite **design tokens** (`--calcite-color-text-1`, `--calcite-color-brand`, `--calcite-spacing-sm`, …) for every color, space, and type decision, and plain CSS modules strictly for layout (grid, flex, max-width). Rationale: tokens are what make the app automatically correct in both modes and consistent with Calcite's own components; hand-picked hex values would drift the moment Calcite updates.

**Light/dark mode.** Calcite 5 drives modes through the standard CSS `color-scheme` property — light is the default and needs no configuration. The theme toggle in §4 therefore sets `color-scheme` on the root element (`normal`/`light`/`dark`), it does not toggle a class. Any custom token overrides use the `light-dark()` CSS function so a single declaration covers both modes:

```css
:root { --calcite-color-brand: light-dark(#00c291, #00dea6); }
```

**Open item:** Calcite's Get started page lists a free ArcGIS account as a prerequisite. That applies to the ArcGIS services and API keys, not to rendering Calcite components; vendoring the assets locally as described above removes the only runtime dependency on Esri infrastructure, so the deployed app needs no account and no key. Confirm before launch.

### 3.2 Component mapping

The §4 wireframes translate to Calcite as follows. Verify each component's current API through the MCP server before writing it — attribute names and slots are the part that is easiest to get wrong from memory.

| UI element (§4) | Calcite component |
|---|---|
| App frame | `calcite-shell`, with `calcite-navigation` + `calcite-navigation-logo` in the `header` slot |
| Configuration pane | `calcite-shell-panel slot="panel-start" resizable`, containing a `calcite-panel`. Bounds set with `--calcite-shell-panel-min-width` / `--calcite-shell-panel-max-width` |
| Prompt preview | the Shell's **default content area** — see §3.3 |
| Phase tabs | `calcite-tabs` + `calcite-tab-nav` + `calcite-tab-title` + `calcite-tab` |
| Collapsible option sections (`Role 3/8`) | `calcite-block` with a status/`calcite-chip` for the count badge |
| Option rows | `calcite-list` + `calcite-list-item`, `selection-mode="multiple"`; the option description goes in the item's content slot, not a tooltip |
| Reordering lists in the Library | `calcite-list` with `drag-enabled` (keyboard-accessible: the drag handle opens a drag menu with arrow keys/space/enter) |
| Long list search (phase options) | `calcite-list` with `filter-enabled` and `filter-label` |
| Tone and style pickers (50 and 11 entries, in setup) | `calcite-combobox selection-mode="multiple"` with `calcite-combobox-item`. A 50-item checkbox list would dominate the setup step; a combobox keeps it to one control and is searchable. The chosen items render back as `calcite-chip`s with their description available on expand |
| Blog cards | `calcite-card` + `calcite-chip` for audience/goal chips |
| New article, Archive, Import review | `calcite-dialog` |
| Start-from, format menu, `⋯` menus | `calcite-dropdown` + `calcite-dropdown-group`/`calcite-dropdown-item`, triggered by `calcite-action` |
| Title / description / URL inputs | `calcite-input-text`, `calcite-text-area`, `calcite-label` |
| Banners (storage failure, unresolved placeholder, corrupt state) | `calcite-notice` (inline, persistent) and `calcite-alert` (transient) |
| Copy confirmation | inline `calcite-icon` + text inside the preview footer, not a floating toast |
| Mode toggle, Active/Archived switch | `calcite-segmented-control` |
| Config pane on small screens | `calcite-sheet` opened from a `calcite-action`, with the panel hidden — same content model rendered into a different container, never two copies kept in sync |
| Loading `/data` | `calcite-loader` |

Where Calcite has no component — the prompt preview body itself, the field-level diff in the import review — build it with tokens and CSS modules. Do not reach for a second UI library, and do not create wrappers that only restyle or rename a Calcite component.

Two rules from the skill that are easy to violate here: set `text` on **every** `calcite-action`, including icon-only ones (`⋯` menus, the mobile config trigger), and keep Calcite's Avenir Next typography unless there is a reason to change it.

### 3.3 Layout: the preview is the main work area

Calcite's guidance for authoring and configuration workflows is explicit, and it inverts the emphasis of the §4 wireframe: *make the preview the main focus, and use a Shell Panel for the configuration controls.* So:

- The **prompt preview** lives in the Shell's default content area. It is the thing the author is actually producing.
- The **option sections** live in `panel-start`, resizable, as `calcite-block`s inside a `calcite-panel`.
- **Copy prompt** is the equivalent of save/publish in that pattern: always visible, never behind an overflow menu. Secondary actions (format menu, download, export) may overflow.
- Phase `calcite-tabs` stay above both, since switching phase changes both panes.

Adaptive behavior below ~800 px, following the samples: switch the Shell Panel's `display-mode` from `dock` to `overlay`, or move the configuration into a `calcite-sheet` opened from a navigation action. Drive this from React state or a `ResizeObserver`, not from a `resize` listener, and never leave focus inside a container that has just been hidden.

```
/
├─ data/                      # predefined content, human-reviewable (already written)
│  ├─ org-profile.json        # placeholder definitions
│  ├─ audience.json           # roles + 14 optional facets
│  ├─ goals.json              # 17 article goals
│  ├─ tones.json              # 50 tones, each with description + example
│  ├─ styles.json             # 11 styles, each with description
│  ├─ blog-types.json         # 11 blog types: description, use-when, examples, outline
│  └─ phases/
│     ├─ 1-ideation.json
│     ├─ 2-initial-review.json
│     ├─ 3-technical-accuracy.json
│     ├─ 4-readability.json
│     └─ 5-final-pass.json
├─ src/
│  ├─ app/                    # shell, routing, layout
│  ├─ features/
│  │  ├─ blogs/               # list, create, archive
│  │  ├─ config/              # audience, goal, tone, style editors
│  │  ├─ phases/              # phase panel + option sections
│  │  ├─ prompt/              # assembly engine + preview + copy
│  │  ├─ library/             # editing predefined lists, custom templates
│  │  └─ transfer/            # export / import with conflict resolution
│  ├─ lib/                    # placeholder resolution, schema, storage
│  └─ data-schema/            # zod schemas mirroring /data
└─ docs/ or gh-pages branch
```

---

## 4. Information architecture

Four places, no more:

```
┌──────────────────────────────────────────────────────────────┐
│  Prompt Generator for Blog Authors        [Library] [Data ▾] │
├──────────────────────────────────────────────────────────────┤
│  ① Blogs            → list of articles (active / archived)   │
│  ② Blog workspace   → the two-pane screen (the main screen)  │
│  ③ Library          → edit predefined lists & templates      │
│  ④ Data             → export / import / reset                │
└──────────────────────────────────────────────────────────────┘
```

### 4.1 Blogs list (home)

- Primary action: **New article**. The dialog asks for title (required) and short description (optional), plus one **Start from** selector:
  - **My defaults** (preselected) — the author's own saved starting point, see §6.3. On a first run this equals the shipped defaults.
  - **Shipped defaults** — the `default: true` flags from `/data`, ignoring the author's saved defaults. The escape hatch when your own defaults have drifted.
  - **A previous article** — a searchable list of existing blogs, active and archived, most recent first. Copies the configuration and every phase selection, including per-blog custom lines; does not copy title, description, topic, or archive data.
  - **Blank** — nothing checked. For authors who want to build the prompt deliberately.
- Each card: title, description, chips for audience roles and goal, last-edited date, which phases have been used (`1 2 3 4 5` with the used ones filled), and a `⋯` menu (Duplicate, Export, Archive, Delete).
- Tabs: **Active** / **Archived**. Archived cards are muted and show the published URL if one was recorded.
- Empty state: one sentence explaining the tool plus two buttons: **New article** and **Import a configuration**.

### 4.2 Blog workspace — two panes

This is where authors spend all their time.

```
┌ Vector tiles 101                             [Archive] [Export] ┐
│ Setup ✓ Audience · Goal · Tone · Style                 [Edit ▸] │   ← collapsed summary bar
├─────────────────────────────────────────────────────────────────┤
│ ① Ideation  ② Initial review  ③ Technical  ④ Readability  ⑤ Final│  ← phase tabs
├───────────────────────────────┬─────────────────────────────────┤
│ Purpose: Ensure the content   │  PROMPT                         │
│ aligns with the intended      │  ┌───────────────────────────┐  │
│ audience, purpose, and scope. │  │ Attached you have a draft │  │
│                               │  │ blog article.             │  │
│ ▸ Role              3/8       │  │                           │  │
│ ▾ Task              5/12      │  │ Act as a:                 │  │
│   ☑ Provide constructive…     │  │ - Software engineer       │  │
│   ☐ Assess the overall flow…  │  │ - With expertise in …     │  │
│   ☑ Identify gaps…            │  │ …                         │  │
│   + Add your own line         │  └───────────────────────────┘  │
│ ▸ Output            3/4       │  1,240 chars · ~310 tokens      │
│ ▸ Context           2/5       │  [ Copy prompt ] [ Markdown ▾ ] │
│ ▸ Audience · Goal   (setup ↗) │                                 │
└───────────────────────────────┴─────────────────────────────────┘
```

Behavior:

- **Setup bar** is collapsed by default once filled, and expands into the configuration editor (§5.2) in place — never a separate page, so the author never loses the phase they were on.
- **Left pane**: one accordion section per prompt block (`Role`, `Task`, `Output`, `Context`), each with a `checked/total` badge. `Audience` and `Goal` sections are read-only here and link up to the setup bar — they come from the shared configuration, exactly as the spreadsheet copied them across tabs.
- Each section has **+ Add your own line**: free text, stored on the blog (not the global library) unless the user clicks "Save to library".
- Option rows with a description (tones, styles, blog types) show a small `ⓘ` that reveals it inline; no tooltips as the only carrier of information.
- **Right pane**: monospace-free, comfortable reading width (~65ch), `line-height: 1.6`, scrollable, with the block that changed last briefly highlighted so the user sees cause and effect.
- Sticky footer in the right pane: character count, rough token estimate (`chars / 4`), **Copy prompt**, and a format menu (Plain text · Markdown · Download `.md`).
- On viewports < 1024 px the panes stack and the preview becomes a bottom sheet with a persistent "Preview prompt (1,240 chars)" bar.
- Each section's `⋯` menu carries **Set as my default for this section** and **Reset to my default**. The phase header carries the same two actions for the whole phase, and the setup bar for the configuration. This is the cheap path to personal defaults: the author tunes a prompt until it is right, then promotes it in one click, without opening the Library.
- When a section's current selection differs from the author's saved default, its badge gains a subtle dot (`Task 5/12 •`). Informational only, never a warning.
- **Copy from another article** sits in the phase `⋯` menu too, for the case the author discovers mid-draft that a previous article had the right set of checks. It replaces that phase's selection only, and is undoable.
- **Phase 1 (Ideation)** additionally shows a **Blog type** selector in the left pane, with the type's description, "use when", example topics, and suggested outline. Picking one activates the `c-outline` output line.

### 4.3 Library

Where the predefined content is managed. Three tabs:

- **Lists** — Audience roles, audience facets, goals, tones, styles. Each list: add, edit label/description, reorder (drag), hide (soft-delete, keeps references valid), **Reset to defaults** per list.
- **Blog types** — the 11 predefined types plus user-created ones. Editor fields: name, short description, description, use when, example topics, suggested outline.
- **Phases** — the 5 predefined phases, their purpose text, and their option sets. The user can add options, hide options, change which are default-checked, and create a **new custom phase** (e.g. "SEO pass", "Peer review"). Custom phases appear as extra tabs in the workspace.

Anything user-modified shows a `Modified` badge with a one-click revert.

### 4.4 Data (export / import)

See §9.

---

## 5. Data model

```ts
type Id = string;                       // nanoid
type ISODate = string;

// ---------- global ----------
interface AppState {
  schemaVersion: 1;
  orgProfile: Record<string, string>;   // key -> value, keys from data/org-profile.json
  library: Library;                     // predefined content + user overrides
  blogs: Blog[];
  ui: { lastBlogId?: Id; lastPhaseId?: Id; theme: 'system' | 'light' | 'dark' };
}

// ---------- library ----------
interface Library {
  lists: Record<ListId, OptionList>;    // 'audience-roles' | 'goals' | 'tones' | 'styles' | facet ids
  blogTypes: BlogType[];
  phases: Phase[];
  defaults: AuthorDefaults;             // the author's own starting point, see §6.3
}

/**
 * Sparse overlay. A key that is absent means "keep following the shipped
 * `default: true` flags", so unpromoted sections keep inheriting /data updates.
 */
interface AuthorDefaults {
  config?: Partial<BlogConfig>;                        // audience, goals, tones, styles, blogTypeId
  phases?: Record<Id, Partial<Record<string, Selection>>>;  // phaseId -> sectionKey -> selection
  updatedAt?: ISODate;
}

interface OptionList {
  id: ListId;
  label: string;
  help?: string;
  multiple: boolean;
  options: Option[];
  origin: 'default' | 'custom';
  modified: boolean;                    // true once the user edits a default list
}

interface Option {
  id: Id;
  text: string;                         // may contain {{placeholders}}
  description?: string;                 // shown behind ⓘ (tones, styles)
  example?: string;                     // tones only
  requires?: string[];                  // profile keys that MUST be set, or the option is hidden
  softRequires?: string[];              // if unset, the {{placeholder}} segment is dropped, option stays
  default?: boolean;                    // pre-checked in new blogs
  hidden?: boolean;                     // soft-deleted
  origin: 'default' | 'custom';
}

interface Phase {
  id: Id;
  order: number;
  title: string;
  purpose: string;                      // shown at the top of the left pane
  attachmentHint: string;
  needsDraft: boolean;                  // phases 2-5: warn if no draft attached
  preamble?: string;                    // "Attached you have a draft blog article."
  sections: PhaseSection[];
  origin: 'default' | 'custom';
}

interface PhaseSection {
  key: 'role' | 'task' | 'create' | 'context' | 'audience' | 'goal' | string;
  label: string;
  prefix: string;                       // the line printed before the bullets
  multiple: boolean;
  options?: Option[];
  fromConfig?: 'audience' | 'goals';    // pulls from the blog configuration instead
}

// ---------- per blog ----------
interface Blog {
  id: Id;
  title: string;                        // required
  description?: string;                 // optional
  topic?: string;                       // fills {{topic}}
  createdAt: ISODate;
  updatedAt: ISODate;
  archived?: { at: ISODate; url?: string; notes?: string };
  config: BlogConfig;
  phaseStates: Record<Id, PhaseState>;
  startedFrom?: { kind: 'author-defaults' | 'shipped-defaults' | 'blog' | 'blank'; blogId?: Id };
}

interface BlogConfig {
  audienceRoles: Selection;
  audienceFacets: Record<string, Selection>;   // facet id -> selection; absent = facet not used
  goals: Selection;
  tones: Selection;
  styles: Selection;
  blogTypeId?: Id;
  readingTime?: number;
  overrides?: Record<string, string>;          // per-blog override of orgProfile values
}

interface Selection {
  optionIds: Id[];
  customTexts: string[];                       // ad-hoc lines, this blog only
}

interface PhaseState {
  sections: Record<string, Selection>;
  touched: boolean;                             // drives the "phase used" dots on the card
  lastCopiedAt?: ISODate;
}
```

**Why `Selection` carries `customTexts` separately:** a line typed for one article should not pollute the shared library, but it must survive export/import of that article. The "Save to library" action moves it into `Library.lists` and swaps it for an `optionId`.

---

## 6. Predefined content and the placeholder system

### 6.1 The `/data` files

Already authored, generalized from the spreadsheet with Esri-specific wording replaced by placeholders. Counts: 13 audience roles, 14 audience facets, 17 goals, 50 tones (each with description and example), 11 styles, 11 blog types, 5 phases. Options that were checked in the spreadsheet carry `"default": true`, so a fresh blog reproduces the spreadsheet's starting point.

Two tone duplicates in the source (`Warm`, `Humorous`) were merged into one entry each with the descriptions combined. Typos were corrected (`Perfomance` → `Performance`, `Easiness of integration` → `Ease of integration`, `mayor concerns` → `major concerns`, `It's` → `Its` where possessive).

### 6.2 Placeholders

Any option text may contain `{{key}}`. Resolution order:

1. `blog.config.overrides[key]`
2. `blog` intrinsic values: `{{topic}}`, `{{blog_type}}`, `{{tones}}`, `{{styles}}`, `{{reading_time}}`
3. `appState.orgProfile[key]`

Behavior when a key resolves empty:

| Field | Behavior |
|---|---|
| `requires: ["company"]` | Option is **hidden** from the UI entirely. "Increase {{company}}'s reputation" is meaningless without a company. |
| `softRequires: ["domain"]` | Option is **shown**; the placeholder and its immediate connective are dropped. `"Simplify {{domain}} and product-specific jargon"` → `"Simplify product-specific jargon"`. |
| Neither | The literal `{{key}}` is rendered in the preview with a yellow underline, and the preview footer shows `1 unresolved placeholder — fill it in Publication context`. Copy is still allowed (an author may want to fill it in by hand). |

Multi-value placeholders (`{{tones}}`, `{{styles}}`, `{{values}}`) join with `, ` and no Oxford comma, matching the spreadsheet.

**Why this design:** it is the one mechanism that makes the app both vendor-neutral and as specific as the original spreadsheet. Fill in Publication context once, and every phase inherits it; leave it empty, and the app silently behaves like a generic blog tool.

### 6.3 Three layers of defaults

Resolution for whether an option starts checked in a new blog:

```
shipped default  (/data, "default": true)
      ↓ overridden by
author default   (library.defaults, written by "Set as my default")
      ↓ overridden by
start-from-blog  (an explicit copy of a previous article's selection)
```

The shipped layer is read-only and always recoverable, which is what makes experimenting with the other two safe. The author layer is a sparse overlay: it stores only the sections the author has explicitly promoted, so unpromoted sections keep tracking the shipped defaults and benefit from future updates to `/data`.

**Why both mechanisms, and why they are not the same thing.** Saved defaults answer *"this is how I always review"* — a stable preference that should apply to every future article. Starting from a previous article answers *"this one is like that one"* — a one-off clone, usually because the audience or the series matches. Collapsing them into a single feature would force the author to either re-tune every new article or to promote a one-off choice into a permanent rule. Both are one click here.

**Why not named presets.** A full preset manager ("Developer tutorial preset", "Release note preset") is the obvious next step, and it is deliberately deferred to M5. Most authors write for one or two recurring audiences; "my defaults" plus "start from a previous article" covers that without adding a third entity to learn. If authors start asking for it, the data model already supports it: a preset is just a named `BlogConfig` + `phaseStates` pair, which is exactly what `startFrom` already copies.

### 6.4 Optional domain packs (nice-to-have, post-v1)

The audience facets `familiarity`, `adjacent-categories`, `our-products`, `our-sdks` start empty with a free-text field. A **domain pack** is just an export file containing pre-filled lists for those facets, so a team can share "our ecosystem" in one import. Ship one example pack (`examples/geospatial-pack.json`) carrying the original spreadsheet's GIS values, as documentation of the mechanism.

---

## 7. Prompt assembly

### 7.1 Algorithm

```
prompt(blog, phase):
  blocks = []
  if phase.preamble: blocks += [resolve(phase.preamble)]
  for section in phase.sections ordered as authored:
      lines = selectedLines(section, blog)       # library options + customTexts, in list order
      if lines is empty: continue                 # a section with nothing checked is omitted entirely
      blocks += [section.prefix + "\n" + lines.map(l => "- " + l).join("\n")]
  return blocks.join("\n\n")
```

Rules:

- **Section order is fixed** by the phase definition (Role → Task → Output → Context → Audience → Goal). It is a deliberately rigid structure: the spreadsheet's prompts work because the model always receives role before task before constraints.
- **Empty sections disappear.** No `Act as a:` with nothing under it.
- **Audience assembly** (`fromConfig: 'audience'`): roles first, one bullet each, then one bullet per used facet rendered through its `lineTemplate` (`"Its major concerns are: Ease of integration, Learning curve"`).
- **No trailing commas.** The spreadsheet produced artifacts like `"Casual, Informative, Professional,"`; the app joins cleanly.
- Sentence-final periods are not added. Option texts are authored without them, matching the source.

### 7.2 Example output (Phase 2, defaults, empty Publication context)

```
Attached you have a draft blog article.

Act as a:
- Software engineer
- With expertise in editorial and content review skills
- Developer advocate

Help me to review the article and:
- Provide constructive feedback, but do not rewrite it
- Identify gaps in the content and suggest improvements
- Look for anything that could be considered overly promotional, commercial, or salesy
- Find possible coherence problems

The output should be:
- A high-level summary of what works well and what can be improved
- A section-by-section analysis
- A bullet list with what works well, plus actionable suggestions for improvement

Keep in mind the following context:
- The tone of the article should be: Casual, Informative, Professional, Objective, Friendly, Authoritative
- The style of the article should be: Technical, Informative, Argumentative, Expository
- The content should resonate with the audience's needs, concerns, and context

About the audience of this article:
- Software developer specialists
- Low-code / no-code developers
- Planning & requirements analysis specialists (software architects, security engineers, business analysts, ...)
- IT & infrastructure specialists
- Its major concerns are: Ease of integration, Learning curve, Team productivity, Performance, Price
- Its seniority is: Senior (5-10 years), Expert (+10 years)

And also that the ultimate goal of the article is:
- Encourage trying
```

### 7.3 Copy and export of the prompt

- **Copy prompt** uses `navigator.clipboard.writeText`, shows a 2-second inline confirmation (not a toast that covers the preview), and stamps `phaseState.lastCopiedAt`.
- **Markdown** variant wraps section prefixes as `**bold**` for assistants that render markdown.
- **Download `.md`** names the file `<blog-slug>-<phase-order>-<phase-slug>.md`.
- If `phase.needsDraft`, the footer shows a quiet reminder: *"Remember to attach your draft before sending."* Not a blocking dialog.

---

## 8. Storage

- One `localStorage` key: `bpg.state.v1`, holding the serialized `AppState`.
- Writes are debounced 400 ms. A write failure (quota, Safari private mode) surfaces a persistent banner: *"Changes can't be saved in this browser. Export your work before closing the tab."*
- On load: validate with zod. On validation failure, do **not** wipe. Keep the raw string under `bpg.state.v1.corrupt.<timestamp>`, start fresh, and show a banner offering to download the unreadable blob.
- Migrations: `migrations: Record<fromVersion, (state) => state>` applied in order on load. `schemaVersion` bumps only on breaking shape changes.
- A **Reset** action in Data clears everything after a typed confirmation, and forces an export download first unless the user explicitly opts out.

---

## 9. Export and import

### 9.1 File format

One envelope for every scope, so there is one importer:

```json
{
  "format": "blog-prompt-generator",
  "schemaVersion": 1,
  "exportedAt": "2026-12-07T10:00:00Z",
  "scope": "blog" | "blogs" | "library" | "list" | "blog-type" | "phase" | "profile" | "defaults" | "all",
  "label": "Vector tiles 101",
  "payload": { "blogs": [...], "library": {...}, "orgProfile": {...} }
}
```

Every exportable entity keeps its stable `id`, which is what makes merge-on-import meaningful: re-importing a colleague's updated template updates *that* template instead of creating a third copy.

### 9.2 Export scopes

Reachable from the obvious place, never only from a settings page:

| Scope | Entry point |
|---|---|
| One phase configuration | Workspace → phase `⋯` → Export this phase |
| One blog (config + all phases) | Blog card `⋯` / workspace header → Export |
| Several blogs | Blogs list → select mode → Export selected |
| One list / blog type / custom phase | Library → item `⋯` → Export |
| My defaults | Library → Defaults tab → Export my defaults |
| Whole library (no blogs) | Library → Export library (includes `defaults`) |
| Everything | Data → Export everything (the backup path) |

Exports omit empty optional fields to keep diffs readable — these files are meant to be reviewed and committed to a repo by teams that want a shared standard.

### 9.3 Import: preview, then three resolutions per conflict

Importing is the one destructive-capable operation, so it is a two-step flow with a dry run.

**Step 1 — Review.** Drop or pick a file. The app validates, then shows what would happen:

```
Import review — team-standard.json  (schema v1, exported 2026-12-01)

  Blogs            3 new    1 conflict
  Blog types       7 new    2 conflicts
  Audience roles   0 new    1 conflict
  Publication context       1 conflict

Conflicts                                   [ Apply to all ▾ ]
  Blog type "Myth debunking"      ( ) Keep mine
                                  (•) Overwrite with imported
                                  ( ) Keep both
     ▸ show differences

  Blog "Vector tiles 101"         (•) Keep mine
                                  ( ) Overwrite with imported
                                  ( ) Keep both

                          [ Cancel ]   [ Import 11 items ]
```

**The three resolutions:**

- **Keep mine** — skip the incoming item. Nothing changes locally.
- **Overwrite with imported** — replace the local item, keeping its `id`. References from blogs stay intact. This is the mode that makes "pull the team's latest standard" work.
- **Keep both** — insert the incoming item with a new `id` and the suffix ` (imported)`. Nothing is lost; you compare and clean up later.

Defaults, chosen to minimize regret: **library items default to Overwrite** (you imported a standard because you want it), **blogs default to Keep mine** (your article configuration is your own work), **Publication context and the author's own defaults default to Keep mine** (your company and your way of reviewing are not theirs). An imported `defaults` overlay is never merged field by field — it is one unit, taken or skipped, because a half-imported starting point is impossible to reason about.

`▸ show differences` renders a field-level diff for the conflicting item. Essential for trust, and cheap to build since every entity is plain JSON.

**Step 2 — Apply.** A single undoable transaction: the previous `AppState` is snapshotted in memory and an **Undo import** button stays in the header for the rest of the session.

**Rejections, with reasons shown:** wrong `format`, `schemaVersion` newer than the app supports (*"This file was created by a newer version"*), failed zod validation (shows which path failed), file over 5 MB.

### 9.4 Why not the simpler options

Add-only merge never destroys anything but makes shared standards unusable: every round trip multiplies duplicates until the lists are unreadable. Replace-all is a backup/restore mechanism, not a sharing mechanism — it cannot express "take their blog types, keep my articles". The preview-plus-three-resolutions flow costs one extra screen and covers both needs, which is why it is worth the extra build.

---

## 10. Archiving

Triggered from the blog card or the workspace header. A small dialog:

```
Archive "Vector tiles 101"?

It moves to the Archived tab. Nothing is deleted, and you can
restore it or keep editing at any time.

  Published URL (optional)   [ https://…                   ]
  What worked / what to remember next time (optional)
  [                                                        ]

                                 [ Cancel ]  [ Archive ]
```

- Both fields are optional and skippable with one click. The URL prompt is the point of the feature — it turns the app into a log of what you have shipped — but it must never block.
- Archived blogs stay fully editable and exportable (authors do revise published posts). They are only filtered out of the default list and excluded from "last edited" sorting.
- **Unarchive** restores it and leaves the URL recorded.
- Archived blogs are included in "Export everything" and in multi-select exports, flagged by their `archived` field.

---

## 11. Accessibility, responsiveness, quality bar

- Keyboard-complete: every block, list item, dialog, and the copy button reachable and operable. Calcite components handle focus trapping, roving focus, and the drag-reorder keyboard menu; the app must not re-implement or override them.
- Calcite's `calcite-list` with `selection-mode="multiple"` carries its own semantics, so do not wrap it in a `fieldset`/`legend` as well. The custom preview pane is `aria-live="polite"` but **debounced 1 s** so a screen reader is not flooded while the user clicks through options.
- Every `calcite-list`, `calcite-action`, and filter input needs an explicit `label` / `filter-label` / `text` — several Calcite components are only accessible if that attribute is supplied.
- Visible focus rings (Calcite's, unmodified); no information conveyed by color alone (unresolved placeholders get an icon and footer text, not just an underline).
- Tooltips may supplement a compact control but must never be the only explanation of a critical action.
- Style only through documented tokens and CSS variables. Never write selectors into a component's internals — that is what breaks on Calcite upgrades.
- Contrast AA minimum in both modes comes from using Calcite tokens rather than literal colors. Mode follows the standard `color-scheme` property, defaulting to the user's system preference, with a manual override.
- `prefers-reduced-motion` disables the highlight-on-change animation.
- Breakpoints: 1 pane < 1024 px, 2 panes above. Minimum supported width 360 px.
- Tests: unit tests for the assembly engine (one per phase, snapshot of the rendered prompt), placeholder resolution (all three empty-key behaviors), and the import conflict resolver (3 resolutions × 4 entity types). Playwright smoke test: create blog → configure → copy prompt → export → reset → import → prompt is identical.

---

## 12. Milestones

| # | Scope | Done when |
|---|---|---|
| **M0 — Shell** | Vite + React 19 + TS scaffold, Calcite 5.2 installed with the Custom Elements build, assets vendored to `public/assets`, `setAssetPath` wired to `BASE_URL`, `useCalciteEvent` hook, `calcite-shell` layout per §3.3, GitHub Pages Action with correct `base`, skill validation checklist passing | A deployed empty shell renders Calcite components in both modes |
| **M1 — Core loop** | Data loading + zod schemas, blogs CRUD, configuration editor, 5 phases, assembly engine, preview, copy, `localStorage` | An author can reproduce their spreadsheet workflow end to end |
| **M2 — Sharing** | Export all scopes, import with preview and three resolutions, undo, reset | Two people can share a standard without losing their own work |
| **M3 — Ownership** | Library editing (lists, blog types, custom phases), per-blog custom lines, "Save to library", Publication context UI, **author defaults ("Set as my default" + Defaults tab) and Start-from on new blogs** | The app no longer needs a code change to fit a new team, and a returning author gets their own starting point |
| **M4 — Polish** | Archiving with URL, mode toggle, mobile layout (`calcite-shell-panel` collapse behavior), token estimate, markdown export, a11y pass, Playwright smoke test | Ready to share publicly |
| **M5 — Optional** | Domain packs, deep-link hash routes, **named presets** (§6.3), prompt history (last 5 copied per phase) | — |

---

## 13. Open questions

1. **Prompt history.** Keeping the last few copied prompts per phase would let an author see what they actually sent. Deferred to M5 — it is the first thing to add if authors ask "what did I ask for last time?".
2. **Per-blog Publication context overrides** are in the model (`config.overrides`) but have no UI in M1. Only worth building if authors write for more than one blog with different company contexts.
3. **Shareable URL state.** Encoding a whole configuration in the hash fragment would allow sharing without a file, but URLs get long fast and GitHub Pages cannot shorten them. File export is the honest answer; revisit only if asked.

---

## 14. Tooling: the Esri developer MCP server

Calcite has a large surface and a fast release cadence, and its v5 line changed several things that older material still describes incorrectly (the React wrapper is deprecated, modes moved to `color-scheme`, `calcite-dialog` supersedes the old modal). Writing Calcite from memory therefore produces code that looks right and is not. The project uses Esri's documentation MCP server so that every component API comes from the current docs.

**Configuration** — committed at `./.mcp.json`, project scope, so every contributor and every AI assistant working in this repo gets the same source of truth:

```json
{
  "mcpServers": {
    "esri-developer": {
      "type": "http",
      "url": "https://developers-mcp.arcgis.com/mcp"
    }
  }
}
```

Streamable HTTP, no authentication, no cost. Server identity: `mcp-server-for-esri-developer-documentation`. Equivalent CLI command: `claude mcp add --transport http esri-developer https://developers-mcp.arcgis.com/mcp --scope project`.

**Tools**

| Tool | Use |
|---|---|
| `fetch_esri_developer_focus_areas()` | Lists the focus areas. The relevant one here is `calcite-design-system`. |
| `search_esri_developer_docs(search_term, focus_area)` | Top five matching doc pages. Always pass `focus_area: "calcite-design-system"`, otherwise results drift into the mapping SDKs. |
| `fetch_esri_developer_doc(url)` | Returns a full doc page as markdown, including the component's full property/slot/event/CSS-variable tables. |

### 14.1 Agent skills

Esri publishes [agent skills](https://github.com/Esri/esri-developer-agent-skills) alongside the MCP server. The MCP server supplies *facts*; the skill supplies *judgment* — which component to reach for, which layout pattern fits an authoring workflow, and a validation checklist. Both are needed.

Installed at project scope, so it travels with the repo:

```
.claude/skills/build-with-calcite-design-system/SKILL.md
```

Source: `https://raw.githubusercontent.com/Esri/esri-developer-agent-skills/refs/heads/main/skills/build-with-calcite-design-system/SKILL.md` (Apache-2.0). Re-fetch it on Calcite major upgrades; it is versioned with the design system, not with this app.

Two things the skill contributed directly to this spec: the "Configuration and preview" layout pattern that drove §3.3, and the component selection table that corrected several component choices. It also references a `gather-arcgis-application-requirements` skill for clarifying project context — not installed, because §1–§14 of this document already serve that purpose.

Note one discrepancy, in case a call fails: the skill documents `fetch_esri_developer_doc`'s parameter as `page_url`, while the running server (v3.3.1) accepts `url`. Trust the server's own `tools/list` output over either document.

### 14.2 Working agreement

1. Before using a Calcite component for the first time, `fetch_esri_developer_doc` its component page and work from the property table. Attribute names (`drag-enabled`, `filter-enabled`, `selection-mode`) and required accessibility attributes are exactly what memory gets wrong.
2. Prefer the official sample code pages over inventing a layout. `sample-code/app-workspace-application/` and `sample-code/app-resizable-content/` already describe the two-pane shell this app needs.
3. Pin the Calcite version exactly in `package.json`. On upgrade, re-copy the assets and re-read the release notes page through the MCP server before touching code.
4. If the docs and a remembered API disagree, the docs win. If a component appears to be missing a capability the design needs, check the release notes for a rename before building a workaround.
5. Run the skill's validation checklist at the end of any milestone that touches the UI: dependency and lockfile resolve the pinned version, components register, styles and icon assets load in the deployed environment (check the network panel on the GitHub Pages URL, not just locally), every changed control works by pointer and keyboard with a visible focus ring and an accessible name, and the mode applies to the whole app including scrollbars.
