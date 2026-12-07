import { useRef, useState } from 'react'
import { useStore } from '../../app/store'
import type { Library, Phase, PhaseSection } from '../../data-schema/library'
import type { Blog } from '../../lib/state'
import { useCalciteEvent } from '../../lib/useCalciteEvent'
import {
  isSectionAvailable,
  isSectionSwitchedOn,
  sectionSelection,
  visibleOptions,
  type BlogValues,
} from '../prompt/assemble'
import { resolveText } from '../prompt/placeholders'
import styles from './CustomizePanel.module.css'

/**
 * Per-line control behind Customize (SPEC.md §4.2): one block per prompt
 * section with a `checked/total` badge. Audience and Goal come from the setup
 * and are read-only here.
 */
export function CustomizePanel({
  library,
  blog,
  phase,
  values,
  onEditSetup,
  onClose,
}: {
  library: Library
  blog: Blog
  phase: Phase
  values: BlogValues
  onEditSetup: () => void
  onClose: () => void
}) {
  const hasStructure = phase.sections.some((s) => s.fromConfig === 'blogTypeStructure')

  return (
    <calcite-panel heading="Customize" description={phase.title}>
      <calcite-action slot="header-actions-end" icon="x" text="Hide options" onClick={onClose} />
      {hasStructure && <BlogTypeBlock library={library} blog={blog} />}
      {phase.sections.map((section) => {
        if (section.fromConfig === 'audience' || section.fromConfig === 'goals') {
          return (
            <calcite-block
              key={section.key}
              heading={section.label}
              description="Comes from the setup, shared by every phase"
              iconStart="link"
            >
              <calcite-action
                slot="actions-end"
                icon="pencil"
                text={`Edit ${section.label.toLowerCase()} in setup`}
                onClick={onEditSetup}
              />
            </calcite-block>
          )
        }
        if (!isSectionAvailable(section, values)) return null
        if (section.fromConfig) {
          return <InjectedBlock key={section.key} blog={blog} phase={phase} section={section} />
        }
        return (
          <OptionsBlock
            key={section.key}
            blog={blog}
            phase={phase}
            section={section}
            values={values}
          />
        )
      })}
    </calcite-panel>
  )
}

function OptionsBlock({
  blog,
  phase,
  section,
  values,
}: {
  blog: Blog
  phase: Phase
  section: PhaseSection
  values: BlogValues
}) {
  const setSectionSelection = useStore((s) => s.setSectionSelection)
  const listRef = useRef<HTMLCalciteListElement>(null)
  const selection = sectionSelection(phase, blog.phaseStates[phase.id], section.key)
  const visible = visibleOptions(section.options, values)
  const visibleIds = new Set(visible.map((o) => o.id))
  const checked = visible.filter((o) => selection.optionIds.includes(o.id)).length

  useCalciteEvent(listRef, 'calciteListChange', () => {
    const picked = new Set((listRef.current?.selectedItems ?? []).map((item) => String(item.value)))
    // Options hidden by an empty Publication context keep their checked
    // state, so filling the context later brings them back as they were.
    const optionIds = (section.options ?? [])
      .map((o) => o.id)
      .filter((id) => (visibleIds.has(id) ? picked.has(id) : selection.optionIds.includes(id)))
    setSectionSelection(blog.id, phase.id, section.key, {
      optionIds,
      customTexts: selection.customTexts,
    })
  })

  return (
    <calcite-block expandable heading={section.label} description={section.prefix}>
      <calcite-chip
        slot="content-end"
        scale="s"
        label={`${checked} of ${visible.length} selected`}
        appearance="outline"
      >
        {checked}/{visible.length}
      </calcite-chip>
      <calcite-list ref={listRef} label={section.label} selectionMode="multiple">
        {visible.map((o) => (
          <calcite-list-item
            key={o.id}
            value={o.id}
            label={resolveText(o.text, values, o.softRequires).text}
            selected={selection.optionIds.includes(o.id)}
          />
        ))}
      </calcite-list>
    </calcite-block>
  )
}

/** Sections injected from the blog type: a switch, plus what they will inject. */
function InjectedBlock({
  blog,
  phase,
  section,
}: {
  blog: Blog
  phase: Phase
  section: PhaseSection
}) {
  const setSectionOn = useStore((s) => s.setSectionOn)
  const switchRef = useRef<HTMLCalciteSwitchElement>(null)
  const on = isSectionSwitchedOn(section, blog.phaseStates[phase.id])

  useCalciteEvent(switchRef, 'calciteSwitchChange', () =>
    setSectionOn(blog.id, phase.id, section.key, switchRef.current?.checked === true),
  )

  return (
    <calcite-block expandable heading={section.label} description={section.help}>
      <calcite-chip
        slot="content-end"
        scale="s"
        label={on ? 'Included' : 'Not included'}
        appearance="outline"
      >
        {on ? 'On' : 'Off'}
      </calcite-chip>
      <calcite-switch
        ref={switchRef}
        checked={on}
        label={`Include ${section.label.toLowerCase()} in the prompt`}
        labelTextEnd="Include in the prompt"
      />
    </calcite-block>
  )
}

/**
 * The blog type selector of Phase 1 (SPEC.md §4.2): description, use-when and
 * the structure it will inject. Picking one enables the outline line.
 */
function BlogTypeBlock({ library, blog }: { library: Library; blog: Blog }) {
  const updateConfig = useStore((s) => s.updateConfig)
  const selectRef = useRef<HTMLCalciteSelectElement>(null)
  const type = library.blogTypes.find((t) => t.id === blog.config.blogTypeId)
  // Open on arrival when nothing is picked; never collapse under the author's cursor.
  const [startExpanded] = useState(!type)

  useCalciteEvent(selectRef, 'calciteSelectChange', () =>
    updateConfig(blog.id, { blogTypeId: selectRef.current?.value || undefined }),
  )

  return (
    <calcite-block
      expandable
      expanded={startExpanded}
      heading="Blog type"
      description={type ? type.text : 'None — pick one to get an outline with its structure'}
      iconStart="file-text"
    >
      <calcite-select ref={selectRef} label="Blog type">
        <calcite-option value="" label="None" selected={!type}>
          None
        </calcite-option>
        {library.blogTypes.map((t) => (
          <calcite-option key={t.id} value={t.id} label={t.text} selected={t.id === type?.id}>
            {t.text}
          </calcite-option>
        ))}
      </calcite-select>
      {type && (
        <div className={styles.typeInfo}>
          <p>{type.description}</p>
          <p>
            <strong>Use when:</strong> {type.useWhen}
          </p>
          {type.warning && <p>{type.warning}</p>}
          <p>
            <strong>Structure:</strong> {type.structure.map((s) => s.part).join(' → ')}
          </p>
        </div>
      )}
    </calcite-block>
  )
}
