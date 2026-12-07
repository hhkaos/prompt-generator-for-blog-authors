---
paths: ["data/**"]
---

# Prompt content (`data/**`)

## Rules

- **All option text lives in `data/*.json`.** Never hardcode a prompt line in a component — forks are expected to customize by editing JSON, not TypeScript.
- **Company, product, and domain references use `{{placeholders}}`**, declared in `data/org-profile.json`. `requires` hides the option when the value is empty; `softRequires` keeps the option and drops the fragment. See `SPEC.md` §6.2.
- **Option ids are stable and permanent.** They are referenced by presets, author defaults, saved blogs, and exported files. Rename the `text`, never the `id`.
- **Run `python3 scripts/validate-data.py` after touching `data/**`.** It enforces preset-id resolution, placeholder validity, the shipped-default/`default: true` equality, and that no option promises content the prompt does not inject. The equality drifted within hours of being documented — that is why it is a script and not a paragraph.
- **Never let an option describe content that is not in the prompt.** "Based on the questions suggested for this blog type" with no questions injected makes the model invent them. Options that need injected content declare `pairsWith`.
- Option text carries no trailing period and no trailing comma. The assembler adds the bullet and joins multi-values with `, `.

## Taste

- Prompt lines are instructions to a model, not prose: imperative, specific, one idea each.
- Preset names teach. *Outsider skeptic*, *Skimmer test*, *Claim audit* tell an author that more than one kind of review exists, which a checkbox list never communicates.
- Tones and styles carry a description and an example because the audience includes authors who do not know what "expository" means.

## Pitfalls

- The source spreadsheet had duplicate tones (`Warm`, `Humorous`) and typos (`Perfomance`, `Easiness of integration`, `mayor concerns`). Fixed on import. If re-deriving anything from the sheet, re-check.
- Audience facets that start with an empty `options` array (`familiarity`, `adjacent-categories`, `our-products`, `our-sdks`) are intentional: they are free-text until a domain pack fills them. Do not invent defaults for them.
- **Use `softRequires` only where the text still reads as an instruction without the placeholder.** The resolver drops `{{key}}` and a directly following `and`/`or`/comma, nothing before it. `Familiar with {{domain}}` became "Familiar with" and `Facilitate the adoption of {{product}}` became "Facilitate the adoption of" — both shipped as defaults until M1 rendered them. Use `requires` instead. The cases are listed in `placeholders.test.ts`; add a line there when adding a `softRequires` option.

## Third-party material

- **Never commit anything from `assets/`.** It holds copyrighted blog-template infographics (Backlinko, Semrush, Ahrefs, Venngage). The repo is public under Apache-2.0; redistributing them is not ours to do. `assets/` is gitignored.
- What is reusable from them is the **sequence of sections**, rewritten in our own words and credited in each blog type's `sources`. See `SPEC.md` §14.4 for the CC BY-SA caveat on the Storytelling Canvas.
- `sources` is shown in the Library and **never** rendered into a prompt.

## Principles worth not losing

- **Educate the reader about their problem, not only about the solution.** The sharpest line inherited from the author's earlier templates. An article that only explains what you built reads as marketing however technical it is. On by default in Ideation, checkable in Phase 2.
- **A developer story needs an interview before it needs a draft.** `type-storytelling.preparation` carries the questions. Without them the story becomes a feature list with adjectives.
- **Ask for the limitations.** `type-capability-intro` requests what the thing does *not* solve; that is what makes the rest credible.

## Rejected

- **Keeping Esri/ArcGIS wording in the defaults** — replaced by placeholders so the app is vendor-neutral out of the box and as specific as the spreadsheet once Publication context is filled.
