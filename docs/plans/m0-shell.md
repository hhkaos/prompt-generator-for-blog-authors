# M0 — Shell (progress)

Scope is `SPEC.md` §12 M0; that table and §3.1/§3.3 stay authoritative. This file tracks **state only** — if an item here contradicts the spec, the spec wins and the spec gets fixed.

**Done when:** a deployed empty shell renders Calcite components in both modes.

## Decisions taken when planning

- Calcite pinned exactly `5.2.2` (latest 5.x; 6.0 is `next`-only). No caret — §14.2 rule 3.
- `data/` stays at repo root; an npm script copies it to `public/data` (gitignored, like `public/assets`). M1 fetches `${BASE_URL}data/*.json`.
- ESLint + Prettier + Vitest in M0, one smoke test only; assembly-engine tests are M1 (§11).
- No mode toggle (stays M4). Root sets `color-scheme: normal`; both modes verified by DevTools emulation on the Pages URL.

## Tasks

### 1. Scaffold
- [ ] Vite `react-ts` scaffolded via scratchpad and copied in (repo dir is non-empty — do not let the CLI clear it); template CSS/logos dropped
- [ ] `package.json`: react 19, `@esri/calcite-components@5.2.2` exact, vite, ts, eslint, prettier, vitest + jsdom
- [ ] Scripts: `assets` (copy Calcite CDN assets → `public/assets`), `data` (copy `data` → `public/data`), `postinstall`/`prebuild` running both, `dev`, `build` (`tsc -b && vite build`), `preview`, `lint`, `format`, `test`, `validate:data`

### 2. Calcite wiring
- [ ] `src/app/calcite.ts` — single registration point; `setAssetPath(BASE_URL + 'assets/')` from `@esri/calcite-components/dist/components`, imported first in `main.tsx`
- [ ] M0 component subset registered: shell, shell-panel, panel, navigation, navigation-logo, button, action, block, tabs, tab-nav, tab-title, tab, loader, notice, chip
- [ ] `src/dependencies.ts` — `/// <reference types="@esri/calcite-components/types/react" />` (React 19 typings; **missing from SPEC §3.1**, add it there)
- [ ] `src/index.css` — `@import "@esri/calcite-components/main.css"`, `:root { color-scheme: normal }`
- [ ] `.vscode/settings.json` — Calcite `html.customData` / `css.customData`

### 3. Hook
- [ ] `src/lib/useCalciteEvent.ts` verbatim from §3.1 (`addEventListener` + cleanup)

### 4. Shell layout (§3.3)
- [ ] `calcite-shell` + `calcite-navigation`/`-navigation-logo` in the `header` slot
- [ ] Phase `calcite-tabs` above both panes (static labels in M0)
- [ ] `calcite-shell-panel slot="panel-start" resizable collapsed` with a `calcite-panel` of placeholder blocks; **Customize** toggles `collapsed`
- [ ] Prompt placeholder in the default content area, persistent **Copy prompt** button
- [ ] `ResizeObserver` flips `display-mode` `dock` → `overlay` below ~800 px (not a `resize` listener); focus never left in a hidden container
- [ ] CSS modules for layout only, every color/space from tokens
- [ ] **Spec fix:** §3.2 cites `--calcite-shell-panel-min-width`, which does not exist in 5.2 (docs list `--calcite-shell-panel-width` + `--calcite-shell-panel-max-width`). Use those and correct §3.2

### 5. CI + Pages
- [ ] `.github/workflows/ci.yml` — Node 22, `npm ci`, `validate:data` (§15 wants it in CI from M0), lint, `tsc -b`, test, build
- [ ] `.github/workflows/deploy.yml` — push to `main` → build → `upload-pages-artifact` + `deploy-pages`, `pages: write` + `id-token: write`, concurrency group
- [ ] `vite.config.ts` → `base: '/prompt-generator-for-blog-authors/'`
- [ ] **Owner, manual:** repo Settings → Pages → source = GitHub Actions

### 6. Docs
- [ ] `CLAUDE.md` status line flipped (M0 done, next M1) + M0 facts (commands, file map)
- [ ] Run `init-memory` after this lands (know-how `product.md`)

## Verification
- [ ] `npm ci && npm run dev`: shell renders; icons load from `/assets/`, not `js.arcgis.com` (network panel); **Customize** expands; <800 px flips to overlay
- [ ] Keyboard pass: nav → tabs → Customize → Copy prompt, visible focus ring, `text` on every `calcite-action`
- [ ] DevTools → Rendering → emulate `prefers-color-scheme` light and dark; whole app including scrollbars switches
- [ ] `npm run validate:data` → `0 error(s)`; `npm run lint`; `tsc -b`; `npm test`
- [ ] `npm run build && npx vite preview --base /prompt-generator-for-blog-authors/`: asset URLs carry the base prefix
- [ ] Deployed Pages URL re-checked in the network panel (assets break on the deployed base, not locally) and the skill's §14.2(6) checklist re-run
