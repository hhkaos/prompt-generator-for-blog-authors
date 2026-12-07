/**
 * Placeholder resolution (SPEC.md §6.2). Three behaviors when a key is empty:
 * `requires` hides the option, `softRequires` drops the fragment, anything else
 * stays literal and is reported as unresolved.
 */

export const PLACEHOLDER = /\{\{([a-z_]+)\}\}/g

/** Values for every substitutable key; an empty string counts as unset. */
export interface PlaceholderValues {
  get(key: string): string | undefined
}

export function hasValue(values: PlaceholderValues, key: string): boolean {
  const v = values.get(key)
  return v !== undefined && v.trim() !== ''
}

export function isAvailable(values: PlaceholderValues, requires: readonly string[] = []): boolean {
  return requires.every((key) => hasValue(values, key))
}

/**
 * Removes `{{key}}` together with its immediate connective, so
 * "Simplify {{domain}} and product-specific jargon" reads
 * "Simplify product-specific jargon". Handles a possessive `'s` and a
 * following `and` / `or` / comma; otherwise only the placeholder goes.
 */
export function dropPlaceholder(text: string, key: string): string {
  return text
    .replace(new RegExp(`\\{\\{${key}\\}\\}(?:'s)?(?:\\s+(?:and|or)\\b|,)?`, 'g'), '')
    .replace(/\s+([,.;:])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

export interface Resolved {
  text: string
  /** Keys left as a literal `{{key}}` in the text. */
  unresolved: string[]
}

export function resolveText(
  text: string,
  values: PlaceholderValues,
  softRequires: readonly string[] = [],
): Resolved {
  let out = text
  for (const key of softRequires) {
    if (!hasValue(values, key)) out = dropPlaceholder(out, key)
  }
  const unresolved: string[] = []
  out = out.replace(PLACEHOLDER, (literal, key: string) => {
    if (hasValue(values, key)) return values.get(key)!
    unresolved.push(key)
    return literal
  })
  return { text: out, unresolved }
}

/** Multi-value placeholders join with ", " and no Oxford comma (SPEC.md §6.2). */
export const joinValues = (values: readonly string[]) => values.join(', ')

/** Fills `{{values}}` in a line template, then resolves any other key in it. */
export function fillTemplate(
  template: string,
  items: readonly string[],
  values: PlaceholderValues,
): Resolved {
  // A function replacer, so a `$&` typed by the author is not read as a pattern.
  return resolveText(
    template.replaceAll('{{values}}', () => joinValues(items)),
    values,
  )
}
