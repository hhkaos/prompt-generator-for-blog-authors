---
paths: ["src/**", "*.css", "index.html", "package.json"]
---

# Calcite Design System

## Rules

- **Verify every component API against the docs before writing it.** Use the `esri-developer` MCP server (`.mcp.json`) with `focus_area: "calcite-design-system"`, and the `build-with-calcite-design-system` skill for which component to pick. Attribute names are what memory gets wrong.
- **Pin the Calcite version exactly.** The docs state the asset layout can change in any release without that counting as breaking.
- **Style only through documented design tokens** (`--calcite-color-text-1`, `--calcite-spacing-sm`, …). Never write selectors into a component's internals — that is what breaks on upgrade.
- **`text` is required on every `calcite-action`**, including icon-only ones, or it has no accessible name.
- Keep Calcite's Avenir Next typography unless the owner asks otherwise.

## Pitfalls

- **React 19 does not map custom events** (`calciteListChange`, `calciteCheckboxChange`) to `onX` props. It sets properties and attributes fine, but events need `addEventListener`. Use the `useCalciteEvent` hook; do not scatter `useEffect` blocks.
- **Light/dark is the CSS `color-scheme` property in Calcite 5**, not a `calcite-mode-dark` class. Older material and model recall both say class. Overrides use the `light-dark()` CSS function.
- **Icon assets are CDN-hosted by default.** This app vendors them to `public/assets/` with **`setAssetPath(import.meta.env.BASE_URL)`** — the parent of the directory, *not* `BASE_URL + 'assets/'` as the Get started page shows. The runtime resolves suffixes that already begin with `assets/`, so the documented form requests `assets/assets/…` and every icon and message bundle 404s. Verified on 5.2.2. The directory must still be named `assets`. Re-copy on every Calcite upgrade — and check on the deployed URL, not just locally, since `base` is `/prompt-generator-for-blog-authors/`.
- **`setAssetPath` needs its own module** (`src/app/calcite-assets.ts`), imported before `calcite.ts`'s component imports. ES imports are hoisted, so the call placed above them in the same file still runs after them, and the components resolve their assets against the CDN default.
- **`color-scheme: normal` means light, not "auto".** Calcite's own stylesheet sets `:root { color-scheme: light }`; following the operating system takes an explicit `:root { color-scheme: light dark }`. Tokens are `light-dark()` pairs resolved from the computed value.
- **The React typings enforce accessibility props.** With `/// <reference types="@esri/calcite-components/types/react" />` in `src/dependencies.ts`, missing `label` on `calcite-chip` is a compile error rather than a silent a11y gap. Without the reference there are no JSX types at all.
- **`calcite-combobox allow-custom-values` adds its own item** to the light DOM when the author presses Enter. If React also renders that value from state, it appears twice. `OptionCombo` marks React's items `data-managed="true"` and removes the rest after each change. Verified on 5.2.2.
- **React 19 omits a bare boolean `data-*` on custom elements** (`<calcite-x data-foo />` renders nothing). Pass a string, `data-foo="true"`. The combobox fix above silently removed every item until this was spotted.
- **A Calcite event fired in the same commit that changes a prop reaches the previous handler.** `useCalciteEvent` re-binds in an effect, after the event has already been dispatched. Seeding a dialog's fields from `calciteDialogBeforeOpen` read the old `blog`; remounting the dialog with a `key` per opening fixed it. Do not read props in an open/close handler that the same render triggers.
- **`calcite-dropdown`'s `trigger` slot is deprecated since 5.1.** Anchor with `referenceElement` (id or element).

## Rejected

- **`@esri/calcite-components-react`** — deprecated in Calcite 5.0.0. React 19 supports custom elements directly. Do not reintroduce the wrapper.
- **Tailwind CSS** — Calcite tokens cover color, spacing, and type. A second system would drift from Calcite's own components.
- **Radix UI** — Calcite already provides dialog, block, list, dropdown, combobox with focus management. Do not add a second UI library; do not wrap a Calcite component only to restyle or rename it.

## Reference patterns

- Layout follows Calcite's **"Configuration and preview"** pattern: the prompt is the Shell's main content area, configuration lives in a `calcite-shell-panel slot="panel-start"`. See `SPEC.md` §3.3.
- Official sample code to adapt instead of inventing: `sample-code/app-workspace-application/`, `sample-code/app-resizable-content/`.
