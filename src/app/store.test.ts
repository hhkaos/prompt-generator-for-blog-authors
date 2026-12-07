import { beforeEach, describe, expect, it } from 'vitest'
import { diskLibrary } from '../test/library'
import { initialAppState } from '../lib/state'
import { useStore } from './store'

const library = diskLibrary()
const review = library.phases.find((p) => p.id === 'phase-initial-review')!

describe('store', () => {
  beforeEach(() => useStore.setState({ library, app: initialAppState() }))

  it('creates a blog with shipped config defaults, opened and never edited', () => {
    const id = useStore.getState().createBlog('  Vector tiles 101 ', '')
    const { app } = useStore.getState()
    const blog = app.blogs[0]
    expect(blog).toMatchObject({ id, title: 'Vector tiles 101', description: undefined })
    // The workspace opens a blog on its setup only while these are equal.
    expect(blog.createdAt).toBe(blog.updatedAt)
    expect(blog.config.audienceRoles.optionIds).toEqual([
      'role-dev',
      'role-lowcode',
      'role-planning',
      'role-it',
    ])
    expect(app.ui).toEqual({ lastBlogId: id, lastPhaseId: 'phase-ideation' })
  })

  it('applies a preset sparsely and marks later edits as diverged', () => {
    const id = useStore.getState().createBlog('A')
    const preset = review.presets.find((p) => p.name === 'Scope & structure')!
    useStore.getState().applyPreset(id, review.id, preset.id)
    let state = useStore.getState().app.blogs[0].phaseStates[review.id]
    expect(state.presetId).toBe(preset.id)
    expect(state.presetDiverged).toBe(false)
    expect(Object.keys(state.sections)).toEqual(Object.keys(preset.sections))

    useStore
      .getState()
      .setSectionSelection(id, review.id, 'role', { optionIds: [], customTexts: [] })
    state = useStore.getState().app.blogs[0].phaseStates[review.id]
    expect(state.presetDiverged).toBe(true)
  })

  it('duplicates and deletes', () => {
    const id = useStore.getState().createBlog('A')
    const copy = useStore.getState().duplicateBlog(id)!
    expect(useStore.getState().app.blogs.map((b) => b.title)).toEqual(['A (copy)', 'A'])
    useStore.getState().deleteBlog(copy)
    expect(useStore.getState().app.blogs.map((b) => b.id)).toEqual([id])
  })

  it('does not count opening Customize or copying as an edit', () => {
    const id = useStore.getState().createBlog('A')
    const before = useStore.getState().app.blogs[0].updatedAt
    useStore.getState().setCustomizeOpen(id, review.id, true)
    useStore.getState().markCopied(id, review.id)
    const blog = useStore.getState().app.blogs[0]
    expect(blog.updatedAt).toBe(before)
    expect(blog.phaseStates[review.id]).toMatchObject({ customizeOpen: true, touched: true })
  })
})
