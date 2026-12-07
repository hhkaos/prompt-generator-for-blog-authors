# Prompt Generator for Blog Authors

A static SPA that helps blog authors generate ready-to-paste AI prompts for ideating and reviewing their articles. React 19 + TypeScript + Vite + Calcite Design System, deployed to GitHub Pages. No backend, no accounts, no LLM calls — it generates prompts, it never runs them.

**Status: specification complete, implementation not started.** Next step is M0 in `SPEC.md` §12.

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
- `assets/` is gitignored: copyrighted third-party reference material. See `SPEC.md` §14.4.
- Challenge a request that conflicts with a recorded decision, once, with the entry quoted — then follow the decision made.
