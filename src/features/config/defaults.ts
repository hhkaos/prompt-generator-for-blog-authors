import type { Library, Option } from '../../data-schema/library'
import type { BlogConfig, Selection } from '../../lib/state'

/** The options flagged `default: true`, in list order. */
export function defaultSelection(options: readonly Option[] = []): Selection {
  return { optionIds: options.filter((o) => o.default).map((o) => o.id), customTexts: [] }
}

/**
 * The shipped starting point for a new blog's configuration: the `default: true`
 * flags in `data/` (SPEC.md §6.3, bottom layer). Author defaults overlay this in M3.
 */
export function shippedConfig(library: Library): BlogConfig {
  const audienceFacets: Record<string, Selection> = {}
  for (const facet of library.facets) {
    const selection = defaultSelection(facet.options)
    if (selection.optionIds.length) audienceFacets[facet.id] = selection
  }
  return {
    audienceRoles: defaultSelection(library.roles.options),
    audienceFacets,
    goals: defaultSelection(library.goals),
    tones: defaultSelection(library.tones),
    styles: defaultSelection(library.styles),
    cta: { optionIds: [], customTexts: [] },
    relatedContent: {},
  }
}
