# M0 — Shell (progress)

Scope is `SPEC.md` §12 M0; that table and §3.1/§3.3 stay authoritative. This file tracks **state only** — if an item here contradicts the spec, the spec wins and the spec gets fixed.

**Done when:** a deployed empty shell renders Calcite components in both modes.

## Decisions taken when planning

- Calcite pinned exactly `5.2.2` (latest 5.x; 6.0 is `next`-only). No caret — §14.2 rule 3.
- `data/` stays at repo root; an npm script copies it to `public/data` (gitignored, like `public/assets`). M1 fetches `${BASE_URL}data/*.json`.
- oxlint + Prettier + Vitest in M0, one smoke test only; assembly-engine tests are M1 (§11). The Vite `react-ts` template now ships oxlint rather than ESLint; kept it instead of swapping in a second linter.
- No mode toggle (stays M4). Root sets `color-scheme: light dark` so the OS decides; both modes verified by browser emulation.
- The vendored Calcite assets are 28 MB, 18 MB of it the full 4,689-file icon set. Kept whole: icons are fetched one at a time at runtime, so the cost is deploy size only, and pruning would break the next component that needs an icon we did not predict.

## Found while implementing (both now corrected in SPEC.md)

- `setAssetPath` takes `BASE_URL`, **not** `${BASE_URL}assets/` as the Get started page shows. The 5.2.2 runtime resolves suffixes that already start with `assets/` against it, so the documented form requests `assets/assets/…` and every icon 404s.
- `color-scheme: normal` resolves to light; it does not mean "auto". Calcite's own stylesheet sets `:root { color-scheme: light }`, so following the OS needs an explicit `light dark`.

## Tasks

### 1. Scaffold
- [x] Vite `react-ts` scaffolded via scratchpad and copied in (repo dir is non-empty — do not let the CLI clear it); template CSS/logos dropped
- [x] `package.json`: react 19, `@esri/calcite-components@5.2.2` exact, vite, ts, eslint, prettier, vitest + jsdom
- [x] Scripts: `assets` (copy Calcite CDN assets → `public/assets`), `data` (copy `data` → `public/data`), `postinstall`/`prebuild` running both, `dev`, `build` (`tsc -b && vite build`), `preview`, `lint`, `format`, `test`, `validate:data`

### 2. Calcite wiring
- [x] `src/app/calcite.ts` — single registration point; `setAssetPath(BASE_URL + 'assets/')` from `@esri/calcite-components/dist/components`, imported first in `main.tsx`
- [x] M0 component subset registered: shell, shell-panel, panel, navigation, navigation-logo, button, action, block, tabs, tab-nav, tab-title, tab, loader, notice, chip
- [x] `src/dependencies.ts` — `/// <reference types="@esri/calcite-components/types/react" />` (React 19 typings; **missing from SPEC §3.1**, add it there)
- [x] `src/index.css` — `@import "@esri/calcite-components/main.css"`, `:root { color-scheme: normal }`
- [x] `.vscode/settings.json` — Calcite `html.customData` / `css.customData`

### 3. Hook
- [x] `src/lib/useCalciteEvent.ts` verbatim from §3.1 (`addEventListener` + cleanup)

### 4. Shell layout (§3.3)
- [x] `calcite-shell` + `calcite-navigation`/`-navigation-logo` in the `header` slot
- [x] Phase `calcite-tabs` above both panes (static labels in M0)
- [x] `calcite-shell-panel slot="panel-start" resizable collapsed` with a `calcite-panel` of placeholder blocks; **Customize** toggles `collapsed`
- [x] Prompt placeholder in the default content area, persistent **Copy prompt** button
- [x] `ResizeObserver` flips `display-mode` `dock` → `overlay` below ~800 px (not a `resize` listener); focus never left in a hidden container
- [x] CSS modules for layout only, every color/space from tokens
- [x] **Spec fix:** §3.2 cites `--calcite-shell-panel-min-width`, which does not exist in 5.2 (docs list `--calcite-shell-panel-width` + `--calcite-shell-panel-max-width`). Use those and correct §3.2

### 5. CI + Pages
- [x] `.github/workflows/ci.yml` — Node 22, `npm ci`, `validate:data` (§15 wants it in CI from M0), lint, `tsc -b`, test, build
- [x] `.github/workflows/deploy.yml` — push to `main` → build → `upload-pages-artifact` + `deploy-pages`, `pages: write` + `id-token: write`, concurrency group
- [x] `vite.config.ts` → `base: '/prompt-generator-for-blog-authors/'`
- [x] **Owner, manual:** repo Settings → Pages → source = GitHub Actions

### 6. Docs
- [x] `CLAUDE.md` status line flipped (M0 done, next M1) + M0 facts (commands, file map)
- [x] Ran `init-memory` (hhkaos/ai-codings-agents-resources): shared `PROJECT.md` + minimal `CLAUDE.md` and `AGENTS.md`

## Verification
- [x] `npm ci && npm run dev`: shell renders; icons load from `/assets/`, not `js.arcgis.com` (network panel); **Customize** expands; <800 px flips to overlay
- [x] Keyboard pass: nav → tabs → Customize → Copy prompt, visible focus ring, `text` on every `calcite-action`
- [x] DevTools → Rendering → emulate `prefers-color-scheme` light and dark; whole app including scrollbars switches
- [x] `npm run validate:data` → `0 error(s)`; `npm run lint`; `tsc -b`; `npm test`
- [x] `npm run build && npx vite preview --base /prompt-generator-for-blog-authors/`: asset URLs carry the base prefix
- [x] Deployed at <https://www.rauljimenez.info/prompt-generator-for-blog-authors/> (project site under the owner's custom domain, so `base` is unchanged): 17 requests, none third-party, none failed; `./data/blog-types.json` serves 200
