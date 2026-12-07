import { beforeEach, describe, expect, it } from 'vitest'
import { initialAppState, type AppState } from './state'
import { loadState, saveState, STORAGE_KEY } from './storage'

const state: AppState = {
  ...initialAppState(),
  blogs: [
    {
      id: 'b1',
      title: 'Vector tiles 101',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      config: {
        audienceRoles: { optionIds: ['role-dev'], customTexts: ['Cartographers'] },
        audienceFacets: {},
        goals: { optionIds: [], customTexts: [] },
        tones: { optionIds: [], customTexts: [] },
        styles: { optionIds: [], customTexts: [] },
        cta: { optionIds: [], customTexts: [] },
        relatedContent: {},
      },
      phaseStates: { 'phase-ideation': { sections: {}, touched: true, customizeOpen: true } },
    },
  ],
  ui: { lastBlogId: 'b1' },
}

describe('storage (SPEC.md §8)', () => {
  beforeEach(() => localStorage.clear())

  it('round-trips the state under the single key', () => {
    expect(saveState(state)).toBe(true)
    expect(Object.keys(localStorage)).toEqual([STORAGE_KEY])
    expect(loadState()).toEqual({ state })
  })

  it('starts fresh when nothing is stored', () => {
    expect(loadState()).toEqual({ state: initialAppState() })
  })

  it('never wipes an unreadable state: it is kept aside under a corrupt key', () => {
    localStorage.setItem(STORAGE_KEY, '{"schemaVersion":1,"blogs":"nope"}')
    const { state: loaded, corruptKey } = loadState()
    expect(loaded).toEqual(initialAppState())
    expect(corruptKey).toMatch(/^bpg\.state\.v1\.corrupt\.\d+$/)
    expect(localStorage.getItem(corruptKey!)).toBe('{"schemaVersion":1,"blogs":"nope"}')
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('quarantines invalid JSON too', () => {
    localStorage.setItem(STORAGE_KEY, '{not json')
    expect(loadState().corruptKey).toBeDefined()
  })

  it('reports a refused write instead of throwing', () => {
    const full = {
      setItem() {
        throw new DOMException('quota', 'QuotaExceededError')
      },
    } as unknown as Storage
    expect(saveState(state, full)).toBe(false)
  })
})
