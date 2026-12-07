import type { Library } from '../../data-schema/library'
import type { Blog, Selection } from '../../lib/state'
import styles from './Setup.module.css'

const count = (s: Selection) => s.optionIds.length + s.customTexts.length

/**
 * The collapsed setup bar of SPEC.md §4.2. It expands into the editor in
 * place, so the author never loses the phase they were on.
 */
export function SetupSummary({
  library,
  blog,
  open,
  onToggle,
}: {
  library: Library
  blog: Blog
  open: boolean
  onToggle: () => void
}) {
  const { config } = blog
  const goal = library.goals.find((g) => g.id === config.goals.optionIds[0])
  const parts = [
    `Audience: ${plural(count(config.audienceRoles), 'role')}`,
    `Goal: ${goal ? goal.text.replace(/\s*\{\{[a-z_]+\}\}/g, '') : count(config.goals) ? 'custom' : 'none'}${
      count(config.goals) > 1 ? ` +${count(config.goals) - 1}` : ''
    }`,
    `Tone: ${plural(count(config.tones), 'choice')}`,
    `Style: ${plural(count(config.styles), 'choice')}`,
  ]

  return (
    <div className={styles.summary}>
      <calcite-icon icon={open ? 'gear' : 'check-circle'} scale="s" />
      <span className={styles.summaryLabel}>Setup</span>
      <span className={styles.summaryText}>{parts.join(' · ')}</span>
      <calcite-button
        appearance={open ? 'solid' : 'transparent'}
        scale="s"
        iconEnd={open ? 'chevron-up' : 'chevron-down'}
        onClick={onToggle}
      >
        {open ? 'Done' : 'Edit setup'}
      </calcite-button>
    </div>
  )
}

function plural(n: number, noun: string) {
  return `${n} ${noun}${n === 1 ? '' : 's'}`
}
