# Prompt Generator for Blog Authors

A small single-page app that helps blog authors generate ready-to-paste AI prompts for ideating, reviewing, and polishing their articles.

Describe the article once — audience, goal, tone, style — then pick a review phase, toggle the lines you want, read the assembled prompt, and copy it into your assistant of choice.

> **Status: specification complete, implementation not started.**
> Everything in [`SPEC.md`](SPEC.md) and [`data/`](data/) is ready; there is no app to run yet.

## Why

This is a port of a spreadsheet that worked but did not scale: awkward to share, unusable on a phone, and every new article meant duplicating a tab. The content — audience facets, goals, tones, styles, blog types, and the five-phase prompt structure — carries over intact.

## The five phases

| Phase | Purpose |
|---|---|
| 1. Ideation | Find and refine ideas, and get started |
| 2. Initial review | Check the content aligns with the intended audience, purpose, and technical scope |
| 3. Technical accuracy review | Verify claims, explanations, and code samples are correct and up to date |
| 4. Readability review | Optimize for clarity, conciseness, and engagement |
| 5. Final editorial & formatting pass | Ensure polish, consistency, and style-guide compliance |

## Predefined content

All options live in reviewable JSON under [`data/`](data/) — no option text is hardcoded in components, so you can fork this and make it yours by editing JSON.

| File | Contents |
|---|---|
| [`data/audience.json`](data/audience.json) | 13 team roles + 14 optional audience facets (concerns, seniority, languages, frameworks, attitude, …) |
| [`data/goals.json`](data/goals.json) | 17 article goals |
| [`data/tones.json`](data/tones.json) | 50 tones, each with a description and an example |
| [`data/styles.json`](data/styles.json) | 11 writing styles with descriptions |
| [`data/blog-types.json`](data/blog-types.json) | 13 blog types with descriptions, "use when", example topics, and a full section-by-section structure (62 parts) |
| [`data/article-context.json`](data/article-context.json) | Journey phase, call to action, point of view, related content |
| [`data/phases/`](data/phases/) | The five phases, every selectable prompt line, and 3 presets per phase |
| [`data/org-profile.json`](data/org-profile.json) | The `{{placeholder}}` definitions |

### Vendor-neutral by default

Options that refer to a company, product, or technical domain use `{{placeholders}}`. Fill in **Publication context** once and every phase inherits it; leave it empty and those options hide themselves, so the app works for any blog out of the box.

## Planned stack

React 19 + TypeScript + Vite, with [Calcite Design System](https://developers.arcgis.com/calcite-design-system/) for the UI, deployed as a static site to GitHub Pages. State lives in `localStorage`; sharing happens through explicit JSON export/import. No backend, no accounts, no telemetry, and the app never calls an LLM — it only generates prompts for you to paste.

Picking a blog type in the Ideation phase injects its whole structure into the prompt — Title, Introduction, the type-specific parts, Conclusion, each with its own guidance — instead of just naming the format and hoping the model knows it.

Each phase opens showing a finished prompt, with a preset dropdown (*Standard review*, *Outsider skeptic*, *Claim audit*, *Skimmer test*, …) as the primary control. Per-line control exists behind **Customize**, but it is not the default interaction.

See [`SPEC.md`](SPEC.md) for the full design: user flows, data model, prompt assembly algorithm, presets and defaults, import conflict resolution, and milestones.

## Validating the content

After editing anything in `data/`:

```bash
python3 scripts/validate-data.py
```

No dependencies. It checks the relationships a per-file schema cannot see: preset references, placeholder validity, and that no prompt option promises content the prompt does not actually contain.

## Contributing to the content

The most useful contribution is better content, not code: a missing audience facet, a blog type that is actually distinct, a review task that caught a real problem in one of your drafts. Those are one-line changes to a JSON file.

## Tooling

This repo is set up so that AI assistants working in it check Calcite's API against the official docs instead of recalling it:

- [`.mcp.json`](.mcp.json) — Esri's developer documentation MCP server (no auth, no cost)
- [`.claude/skills/build-with-calcite-design-system/`](.claude/skills/) — Esri's Calcite agent skill (Apache-2.0)
- [`docs/knowhow/`](docs/knowhow/) — accumulated project know-how: pitfalls, taste, and approaches already rejected, so they are not re-proposed every session

See [`SPEC.md` §14](SPEC.md) for the working agreement.

## License

[Apache-2.0](LICENSE). Fork it, edit the JSON, deploy your own.

## Credits

Calcite Design System and the bundled agent skill are by [Esri](https://github.com/Esri/esri-developer-agent-skills), also licensed Apache-2.0.
