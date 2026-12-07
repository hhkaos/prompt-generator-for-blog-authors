import { useRef } from 'react'
import type { Option } from '../../data-schema/library'
import type { Selection } from '../../lib/state'
import { useCalciteEvent } from '../../lib/useCalciteEvent'
import { resolveText, type PlaceholderValues } from '../prompt/placeholders'
import { visibleOptions } from '../prompt/assemble'
import styles from './Setup.module.css'

/**
 * A multi-select over one option list, plus the author's own entries as
 * custom values (stored in `customTexts`, SPEC.md §5). A combobox rather than
 * a checkbox list: 50 tones would otherwise dominate the setup (§3.2).
 */
export function OptionCombo({
  label,
  help,
  options,
  selection,
  values,
  onChange,
  placeholder,
}: {
  label: string
  help?: string
  options: readonly Option[]
  selection: Selection
  values: PlaceholderValues
  onChange: (selection: Selection) => void
  placeholder?: string
}) {
  const ref = useRef<HTMLCalciteComboboxElement>(null)
  const visible = visibleOptions(options, values)
  const known = new Set(options.map((o) => o.id))

  useCalciteEvent(ref, 'calciteComboboxChange', () => {
    const picked = (ref.current?.selectedItems ?? []).map((item) => String(item.value))
    const pickedIds = picked.filter((v) => known.has(v))
    // Keep the existing order and append new picks: for goals, order is
    // importance (SPEC.md §7.1), so a re-render must not reshuffle it.
    const optionIds = [
      ...selection.optionIds.filter((id) => pickedIds.includes(id)),
      ...pickedIds.filter((id) => !selection.optionIds.includes(id)),
    ]
    const customs = picked.filter((v) => !known.has(v) && v.trim())
    const customTexts = [
      ...selection.customTexts.filter((t) => customs.includes(t)),
      ...customs.filter((t) => !selection.customTexts.includes(t)),
    ]
    onChange({ optionIds, customTexts })
    // With allowCustomValues, Calcite appends its own item for a typed value.
    // React renders one from customTexts too, so drop Calcite's copy: the DOM
    // keeps a single item, owned by React (verified on 5.2.2).
    ref.current
      ?.querySelectorAll('calcite-combobox-item:not([data-managed])')
      .forEach((item) => item.remove())
  })

  return (
    <div className={styles.field}>
      <calcite-combobox
        ref={ref}
        label={label}
        labelText={label}
        placeholder={placeholder ?? 'Pick or type your own'}
        selectionMode="multiple"
        allowCustomValues
        maxItems={8}
        overlayPositioning="fixed"
      >
        {visible.map((o) => (
          <calcite-combobox-item
            data-managed="true"
            key={o.id}
            value={o.id}
            heading={resolveText(o.text, values, o.softRequires).text}
            description={o.description}
            selected={selection.optionIds.includes(o.id)}
          />
        ))}
        {selection.customTexts.map((text) => (
          <calcite-combobox-item
            data-managed="true"
            key={`custom:${text}`}
            value={text}
            heading={text}
            selected
          />
        ))}
      </calcite-combobox>
      {help && <p className={styles.help}>{help}</p>}
    </div>
  )
}
