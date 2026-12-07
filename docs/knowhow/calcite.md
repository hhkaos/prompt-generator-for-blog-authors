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
- **Icon assets are CDN-hosted by default.** This app vendors them to `public/assets/` with `setAssetPath(BASE_URL + 'assets/')`. The directory must be named `assets`. Re-copy on every Calcite upgrade — and check them on the deployed Pages URL, not just locally, since `base` is `/prompt-generator-for-blog-authors/`.

## Rejected

- **`@esri/calcite-components-react`** — deprecated in Calcite 5.0.0. React 19 supports custom elements directly. Do not reintroduce the wrapper.
- **Tailwind CSS** — Calcite tokens cover color, spacing, and type. A second system would drift from Calcite's own components.
- **Radix UI** — Calcite already provides dialog, block, list, dropdown, combobox with focus management. Do not add a second UI library; do not wrap a Calcite component only to restyle or rename it.

## Reference patterns

- Layout follows Calcite's **"Configuration and preview"** pattern: the prompt is the Shell's main content area, configuration lives in a `calcite-shell-panel slot="panel-start"`. See `SPEC.md` §3.3.
- Official sample code to adapt instead of inventing: `sample-code/app-workspace-application/`, `sample-code/app-resizable-content/`.
