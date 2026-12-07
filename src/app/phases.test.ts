import { describe, expect, it } from 'vitest'
import { phases } from './phases'

// A smoke test only: it proves the toolchain runs. The real suites — assembly
// engine, placeholder resolution, import resolver — belong to M1+ (SPEC.md §11).
describe('phase stubs', () => {
  it('cover the five phases in data/phases, in order', () => {
    expect(phases.map((p) => p.id)).toEqual([
      'phase-ideation',
      'phase-initial-review',
      'phase-technical-accuracy',
      'phase-readability',
      'phase-final-pass',
    ])
  })

  it('keeps tab labels short enough for calcite-tab-title', () => {
    for (const phase of phases) {
      expect(phase.tabLabel.length).toBeLessThanOrEqual(20)
    }
  })
})
