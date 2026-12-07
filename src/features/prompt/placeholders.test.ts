import { describe, expect, it } from 'vitest'
import { dropPlaceholder, fillTemplate, isAvailable, resolveText } from './placeholders'

const values = (map: Record<string, string>) => ({ get: (key: string) => map[key] })

describe('placeholder resolution — the three empty-key behaviors (SPEC.md §6.2)', () => {
  it('requires: an option is unavailable while the key is empty', () => {
    expect(isAvailable(values({}), ['company'])).toBe(false)
    expect(isAvailable(values({ company: '  ' }), ['company'])).toBe(false)
    expect(isAvailable(values({ company: 'Acme' }), ['company'])).toBe(true)
  })

  it('softRequires: drops the placeholder and its connective, keeps the option', () => {
    const r = resolveText('Simplify {{domain}} and product-specific jargon', values({}), ['domain'])
    expect(r).toEqual({ text: 'Simplify product-specific jargon', unresolved: [] })
  })

  it('neither: leaves the literal and reports it', () => {
    const r = resolveText('Follow {{style_guide}}', values({}))
    expect(r).toEqual({ text: 'Follow {{style_guide}}', unresolved: ['style_guide'] })
  })

  it('substitutes a set key', () => {
    expect(resolveText("Increase {{company}}'s reputation", values({ company: 'Acme' })).text).toBe(
      "Increase Acme's reputation",
    )
  })
})

describe('dropPlaceholder on every softRequires text in data/', () => {
  it.each([
    ['Encourage trying {{product}}', 'product', 'Encourage trying'],
    [
      'Find ideas for topics based on discussions in {{community_sources}} and other forums',
      'community_sources',
      'Find ideas for topics based on discussions in other forums',
    ],
    [
      'Evaluate whether the content reflects what is genuinely distinctive about {{domain}} problems, and explain why or why not',
      'domain',
      'Evaluate whether the content reflects what is genuinely distinctive about problems, and explain why or why not',
    ],
    ["Increase {{company}}'s reputation", 'company', 'Increase reputation'],
    ['A {{x}}, B', 'x', 'A B'],
  ])('%s', (text, key, expected) => {
    expect(dropPlaceholder(text, key)).toBe(expected)
  })
})

describe('fillTemplate', () => {
  it('joins values with ", " and no Oxford comma', () => {
    expect(
      fillTemplate('Its seniority is: {{values}}', ['Senior', 'Expert'], values({})).text,
    ).toBe('Its seniority is: Senior, Expert')
  })

  it('does not treat $ patterns in author text as replacement patterns', () => {
    expect(fillTemplate('CTA: {{values}}', ['pay $& now'], values({})).text).toBe('CTA: pay $& now')
  })
})
