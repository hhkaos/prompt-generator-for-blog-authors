# Prompt Generator for Blog Authors

A static SPA that helps blog authors generate ready-to-paste AI prompts for ideating and reviewing their articles. React 19 + TypeScript + Vite + Calcite Design System, deployed to GitHub Pages. No backend, no accounts, no LLM calls — it generates prompts, it never runs them.

**Status: M0 (shell) complete.** Next step is M1 in `SPEC.md` §12 — data loading, blogs CRUD, the configuration editor, and the assembly engine. Progress for the milestone in flight is tracked in `docs/plans/`.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server at `/prompt-generator-for-blog-authors/` (the GitHub Pages base) |
| `npm run build` | `tsc -b` + `vite build` into `dist/` |
| `npm run lint` / `npm run format` | oxlint / Prettier |
| `npm test` | Vitest |
| `npm run validate:data` | The `data/**` relationship checks |

`npm install` and `npm run build` copy the Calcite assets into `public/assets` and `data/` into `public/data`. Both are gitignored build inputs — edit `data/` at the repo root, never `public/data`.

## File map

- `src/app/calcite.ts` — the only place Calcite elements are registered. `calcite-assets.ts` next to it sets the asset path and must stay a separate module (ES imports are hoisted).
- `src/app/AppShell.tsx` — the §3.3 layout: prompt in the Shell's content area, configuration in a collapsed `panel-start`.
- `src/lib/useCalciteEvent.ts` — the only sanctioned way to listen to `calcite*` events; React 19 does not map them to `onX` props.
- `src/app/phases.ts` — M0 placeholder labels, to be replaced by the `data/phases/*.json` load in M1.

## Read before planning

| File | What it settles |
|---|---|
| `SPEC.md` | The authoritative design. §1.1 user flows, §3 the Calcite integration contract, §5 data model, §7 prompt assembly, §9 export/import, §12 milestones |
| `docs/knowhow/` | Pitfalls, taste, and **approaches already rejected**. Read the area file for what you are touching, and say so if a task conflicts with an entry |
| `README.md` | What the project is, for contributors |

## Working agreement

- **Calcite APIs come from the docs, never from memory.** The `esri-developer` MCP server (`.mcp.json`) and the `build-with-calcite-design-system` skill are configured for this. Details and the reasons in `SPEC.md` §14.
- **After touching `data/**`, run `python3 scripts/validate-data.py`.** It enforces relationships no per-file schema can see. It caught real drift on its first run.
- **All prompt text lives in `data/*.json`**, never hardcoded in components. Forks are expected to customize by editing JSON.
- `assets/` is gitignored and now empty: the third-party reference infographics were deleted once their structures were absorbed into `data/blog-types.json` with attribution. See `SPEC.md` §14.4 before adding any.
- Challenge a request that conflicts with a recorded decision, once, with the entry quoted — then follow the decision made.
