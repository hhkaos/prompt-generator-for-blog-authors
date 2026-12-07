import { describe, expect, it } from 'vitest'
import { diskLibrary, newBlog } from '../../test/library'
import { assemblePrompt, selectedLineCount } from './assemble'

const library = diskLibrary()
const phase = (id: string) => library.phases.find((p) => p.id === id)!

describe('data/ parses through the runtime schemas', () => {
  it('loads the five phases in order', () => {
    expect(library.phases.map((p) => p.id)).toEqual([
      'phase-ideation',
      'phase-initial-review',
      'phase-technical-accuracy',
      'phase-readability',
      'phase-final-pass',
    ])
  })
})

describe('assembly with shipped defaults and an empty Publication context', () => {
  it.each(library.phases.map((p) => [p.id]))('%s', (id) => {
    const result = assemblePrompt(library, newBlog(library), phase(id))
    expect(result.unresolved).toEqual([])
    expect(result.text).toMatchSnapshot()
  })
})

describe('assembly rules (SPEC.md §7.1)', () => {
  it('omits empty sections entirely', () => {
    const blog = newBlog(library)
    blog.phaseStates['phase-initial-review'] = {
      sections: { role: { optionIds: [], customTexts: [] } },
      touched: true,
    }
    const { text } = assemblePrompt(library, blog, phase('phase-initial-review'))
    expect(text).not.toContain('Act as a:')
  })

  it('uses the plural goal prefix and keeps selection order when several goals are selected', () => {
    const blog = newBlog(library)
    blog.config.goals = { optionIds: ['goal-trust', 'goal-concerns'], customTexts: [] }
    const { text } = assemblePrompt(library, blog, phase('phase-initial-review'))
    expect(text).toContain(
      [
        'And also the goals of the article, in order of importance:',
        "- Gain the audience's trust and show technical expertise",
        "- Address the audience's major concerns",
      ].join('\n'),
    )
  })

  it('injects the blog type structure as indented sub-bullets, and can be switched off', () => {
    const blog = newBlog(library, {
      config: { ...newBlog(library).config, blogTypeId: 'type-how-to' },
    })
    const ideation = phase('phase-ideation')
    const on = assemblePrompt(library, blog, ideation).text
    expect(on).toMatch(/Follow this structure:\n- .+\n {2}- .+/)
    expect(on).toContain("An outline of an article following the structure of a '")

    blog.phaseStates[ideation.id] = { sections: {}, sectionsOff: ['structure'], touched: true }
    expect(assemblePrompt(library, blog, ideation).text).not.toContain('Follow this structure:')
  })

  it('renders article context dimensions through their line templates', () => {
    const blog = newBlog(library)
    blog.config.journeyPhase = 'phase-decision'
    blog.config.cta = { optionIds: ['cta-docs'], customTexts: [] }
    blog.config.relatedContent = { prerequisites: ['Intro to tiles'], followups: ['Styling tiles'] }
    const { text } = assemblePrompt(library, blog, phase('phase-ideation'))
    expect(text).toContain('- The reader is in the decision phase of their journey')
    expect(text).toContain('- The call to action is: read the documentation on this topic')
    expect(text).toContain('- Readers are expected to have read or know: Intro to tiles')
    expect(text).toContain('- This article should lead readers towards: Styling tiles')
  })

  it('shows profile-gated options once Publication context is filled', () => {
    const blog = newBlog(library)
    const text = assemblePrompt(library, blog, phase('phase-initial-review'), {
      company: 'Acme',
      product: 'Acme Cloud',
    }).text
    expect(text).toContain('- Encourage trying Acme Cloud')
  })

  it('falls back to the title for {{topic}}', () => {
    const { text } = assemblePrompt(library, newBlog(library), phase('phase-ideation'))
    expect(text).toContain('pain points about Vector tiles 101')
  })

  it('counts the selected option lines for the Customize button', () => {
    expect(selectedLineCount(library, newBlog(library), phase('phase-initial-review'))).toBe(13)
  })
})
