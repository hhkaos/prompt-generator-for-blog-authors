import type { Facet, Library, Option, Phase, PhaseSection } from '../../data-schema/library'
import type { Blog, PhaseState, Selection } from '../../lib/state'
import {
  fillTemplate,
  isAvailable,
  joinValues,
  resolveText,
  type PlaceholderValues,
} from './placeholders'

/**
 * Prompt assembly (SPEC.md §7). Pure: the same blog, phase and library always
 * give the same text, which is what the per-phase snapshot tests rely on.
 */

export interface PromptLine {
  text: string
  /** Rendered as two-space-indented sub-bullets (blog type structure). */
  children?: string[]
}

export interface PromptBlock {
  key: string
  prefix: string
  lines: PromptLine[]
}

export interface AssembledPrompt {
  blocks: PromptBlock[]
  text: string
  /** Distinct placeholder keys left literal in the text. */
  unresolved: string[]
}

// ------------------------------------------------------------------ selection

/** The selection a section starts with: the phase's shipped-default preset. */
export function defaultSectionSelection(phase: Phase, key: string): Selection {
  const preset = phase.presets.find((p) => p.id === phase.shippedPresetId)
  return preset?.sections[key] ?? { optionIds: [], customTexts: [] }
}

/** Phase state is sparse: a section without an entry follows the defaults. */
export function sectionSelection(phase: Phase, state: PhaseState | undefined, key: string) {
  return state?.sections[key] ?? defaultSectionSelection(phase, key)
}

export function isSectionSwitchedOn(section: PhaseSection, state: PhaseState | undefined) {
  return !section.optional || !state?.sectionsOff?.includes(section.key)
}

// --------------------------------------------------------- placeholder values

/** Selected option texts in list order, then the blog's own lines. */
function selectedTexts(options: readonly Option[], selection: Selection | undefined): string[] {
  if (!selection) return []
  const ids = new Set(selection.optionIds)
  return [...options.filter((o) => ids.has(o.id)).map((o) => o.text), ...selection.customTexts]
}

/**
 * Keys whose value is a whole line built from a dimension's `lineTemplate`
 * (SPEC.md §6.2, intrinsic class). `related_content` yields one line per
 * filled sub-field, so these are lists.
 */
type LineValued = 'journey_phase' | 'cta' | 'point_of_view' | 'related_content'

export interface BlogValues extends PlaceholderValues {
  lines(key: string): string[] | undefined
}

export function blogValues(
  library: Library,
  blog: Blog,
  orgProfile: Record<string, string>,
): BlogValues {
  const { config } = blog
  const blogType = library.blogTypes.find((t) => t.id === config.blogTypeId)
  const dimension = (id: string) => library.dimensions.find((d) => d.id === id)

  // Profile values feed templates, so they are resolved before the line keys.
  const base: PlaceholderValues = {
    get(key) {
      const override = config.overrides?.[key]
      if (override?.trim()) return override
      switch (key) {
        case 'topic':
          return blog.topic?.trim() || blog.title
        case 'blog_type':
          return blogType?.text
        case 'tones':
          return joinValues(selectedTexts(library.tones, config.tones))
        case 'styles':
          return joinValues(selectedTexts(library.styles, config.styles))
        case 'reading_time':
          return config.readingTime ? String(config.readingTime) : undefined
        case 'blog_type_preparation':
          return blogType?.preparation?.questions.length ? 'yes' : undefined
        case 'blog_type_checklist':
          return blogType?.checklist?.length ? 'yes' : undefined
      }
      return orgProfile[key]
    },
  }

  const singleLine = (dimensionId: string, items: string[]) => {
    const template = dimension(dimensionId)?.lineTemplate
    if (!template || items.length === 0) return undefined
    return [fillTemplate(template, items, base).text]
  }

  const lineValues: Record<LineValued, () => string[] | undefined> = {
    journey_phase: () =>
      singleLine(
        'journey-phase',
        optionText(dimension('journey-phase')?.options, config.journeyPhase),
      ),
    point_of_view: () =>
      singleLine(
        'point-of-view',
        optionText(dimension('point-of-view')?.options, config.pointOfView),
      ),
    cta: () => singleLine('cta', selectedTexts(dimension('cta')?.options ?? [], config.cta)),
    related_content: () => {
      const lines = (dimension('related-content')?.subFields ?? []).flatMap((field) => {
        const items = (config.relatedContent[field.id] ?? []).filter((s) => s.trim())
        return items.length ? [fillTemplate(field.lineTemplate, items, base).text] : []
      })
      return lines.length ? lines : undefined
    },
  }

  const lines = (key: string) => (key in lineValues ? lineValues[key as LineValued]() : undefined)

  return {
    lines,
    get(key) {
      const asLines = lines(key)
      if (asLines) return asLines.join('; ')
      return key in lineValues ? undefined : base.get(key)
    },
  }
}

function optionText(options: readonly Option[] | undefined, id: string | undefined): string[] {
  const option = options?.find((o) => o.id === id)
  return option ? [option.text] : []
}

// ------------------------------------------------------------------- options

/** Options of a facet, including those derived from a Publication context list. */
export function facetOptions(facet: Facet, values: PlaceholderValues): Option[] {
  if (facet.options) return facet.options
  if (!facet.optionsFromProfile) return []
  return (values.get(facet.optionsFromProfile) ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((text) => ({ id: `${facet.id}-${text.toLowerCase()}`, text }))
}

/** Options the author can see: `requires` satisfied (SPEC.md §6.2). */
export function visibleOptions(options: readonly Option[] = [], values: PlaceholderValues) {
  return options.filter((o) => isAvailable(values, o.requires))
}

/** Whether a section can appear at all in this blog (section-level `requires`). */
export function isSectionAvailable(section: PhaseSection, values: PlaceholderValues) {
  return isAvailable(values, section.requires)
}

// ------------------------------------------------------------------ assembly

interface Collector {
  unresolved: Set<string>
}

function resolveOptionLines(option: Option, values: BlogValues, c: Collector): string[] {
  // An option that is exactly one line-valued key, e.g. "{{cta}}", is the line itself.
  const whole = /^\{\{([a-z_]+)\}\}$/.exec(option.text.trim())
  const asLines = whole ? values.lines(whole[1]) : undefined
  if (asLines) return asLines
  const r = resolveText(option.text, values, option.softRequires)
  r.unresolved.forEach((k) => c.unresolved.add(k))
  return [r.text]
}

function resolvePlain(text: string, values: PlaceholderValues, c: Collector): string {
  const r = resolveText(text, values)
  r.unresolved.forEach((k) => c.unresolved.add(k))
  return r.text
}

function optionSectionLines(
  options: readonly Option[],
  selection: Selection,
  values: BlogValues,
  c: Collector,
  order: 'list' | 'selection' = 'list',
): PromptLine[] {
  const visible = visibleOptions(options, values)
  const chosen =
    order === 'list'
      ? visible.filter((o) => selection.optionIds.includes(o.id))
      : selection.optionIds
          .map((id) => visible.find((o) => o.id === id))
          .filter((o): o is Option => o !== undefined)
  return [
    ...chosen.flatMap((o) => resolveOptionLines(o, values, c)),
    ...selection.customTexts.map((t) => resolvePlain(t, values, c)),
  ].map((text) => ({ text }))
}

function audienceLines(library: Library, blog: Blog, values: BlogValues, c: Collector) {
  const lines = optionSectionLines(library.roles.options, blog.config.audienceRoles, values, c)
  for (const facet of library.facets) {
    const selection = blog.config.audienceFacets[facet.id]
    if (!selection || !isAvailable(values, facet.requires)) continue
    const items = [
      ...visibleOptions(facetOptions(facet, values), values)
        .filter((o) => selection.optionIds.includes(o.id))
        .map((o) => resolvePlain(o.text, values, c)),
      ...selection.customTexts.filter((t) => t.trim()),
    ]
    if (items.length === 0) continue
    const r = fillTemplate(facet.lineTemplate, items, values)
    r.unresolved.forEach((k) => c.unresolved.add(k))
    lines.push({ text: r.text })
  }
  return lines
}

function sectionLines(
  library: Library,
  blog: Blog,
  phase: Phase,
  section: PhaseSection,
  values: BlogValues,
  c: Collector,
): PromptLine[] {
  const state = blog.phaseStates[phase.id]
  const blogType = library.blogTypes.find((t) => t.id === blog.config.blogTypeId)
  switch (section.fromConfig) {
    case 'audience':
      return audienceLines(library, blog, values, c)
    case 'goals':
      return optionSectionLines(library.goals, blog.config.goals, values, c, 'selection')
    case 'blogTypeStructure':
      return (blogType?.structure ?? []).map((part) => ({
        text: resolvePlain(part.part, values, c),
        children: part.guidance.map((g) => resolvePlain(g, values, c)),
      }))
    case 'blogTypePreparation':
      return (blogType?.preparation?.questions ?? []).map((q) => ({
        text: resolvePlain(q, values, c),
      }))
    case 'blogTypeChecklist':
      return (blogType?.checklist ?? []).map((item) => ({ text: resolvePlain(item, values, c) }))
  }
  return optionSectionLines(
    section.options ?? [],
    sectionSelection(phase, state, section.key),
    values,
    c,
  )
}

export function renderBlocks(blocks: PromptBlock[], preamble?: string): string {
  const parts = blocks.map((block) =>
    [
      block.prefix,
      ...block.lines.flatMap((line) => [
        `- ${line.text}`,
        ...(line.children ?? []).map((child) => `  - ${child}`),
      ]),
    ].join('\n'),
  )
  return (preamble ? [preamble, ...parts] : parts).join('\n\n')
}

export function assemblePrompt(
  library: Library,
  blog: Blog,
  phase: Phase,
  orgProfile: Record<string, string> = {},
): AssembledPrompt {
  const values = blogValues(library, blog, orgProfile)
  const c: Collector = { unresolved: new Set() }
  const state = blog.phaseStates[phase.id]

  const blocks: PromptBlock[] = []
  for (const section of phase.sections) {
    if (!isSectionAvailable(section, values) || !isSectionSwitchedOn(section, state)) continue
    const lines = sectionLines(library, blog, phase, section, values, c)
    // Empty sections disappear: no "Act as a:" with nothing under it (§7.1).
    if (lines.length === 0) continue
    const prefix = lines.length > 1 && section.prefixPlural ? section.prefixPlural : section.prefix
    blocks.push({ key: section.key, prefix, lines })
  }

  const preamble = phase.preamble ? resolvePlain(phase.preamble, values, c) : undefined
  return { blocks, text: renderBlocks(blocks, preamble), unresolved: [...c.unresolved] }
}

/** Lines contributed by option sections — the number on the Customize button. */
export function selectedLineCount(
  library: Library,
  blog: Blog,
  phase: Phase,
  orgProfile: Record<string, string> = {},
): number {
  const values = blogValues(library, blog, orgProfile)
  const state = blog.phaseStates[phase.id]
  return phase.sections
    .filter((s) => s.options && !s.fromConfig && isSectionAvailable(s, values))
    .reduce((n, s) => {
      const selected = new Set(sectionSelection(phase, state, s.key).optionIds)
      return n + visibleOptions(s.options, values).filter((o) => selected.has(o.id)).length
    }, 0)
}
