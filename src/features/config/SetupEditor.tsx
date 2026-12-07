import { useRef } from 'react'
import { useStore } from '../../app/store'
import type { Dimension, Library } from '../../data-schema/library'
import type { Blog, BlogConfig, Selection } from '../../lib/state'
import { useCalciteEvent } from '../../lib/useCalciteEvent'
import { facetOptions, type BlogValues } from '../prompt/assemble'
import { isAvailable } from '../prompt/placeholders'
import { OptionCombo } from './OptionCombo'
import styles from './Setup.module.css'

/**
 * The configuration editor (SPEC.md §1.1 step 3, §4.2). Four questions up
 * front — audience, goal, tone, style — and everything else one level down,
 * so a first run never feels like a form.
 */
export function SetupEditor({
  library,
  blog,
  values,
  onDone,
}: {
  library: Library
  blog: Blog
  values: BlogValues
  onDone: () => void
}) {
  const updateConfig = useStore((s) => s.updateConfig)
  const updateBlog = useStore((s) => s.updateBlog)
  const { config } = blog
  const set = (patch: Partial<BlogConfig>) => updateConfig(blog.id, patch)
  const dimension = (id: string) => library.dimensions.find((d) => d.id === id)

  const setFacet = (facetId: string, selection: Selection) => {
    const audienceFacets = { ...config.audienceFacets }
    // An absent facet is "not used" (SPEC.md §5), so an emptied one is removed.
    if (selection.optionIds.length + selection.customTexts.length === 0)
      delete audienceFacets[facetId]
    else audienceFacets[facetId] = selection
    set({ audienceFacets })
  }

  const facets = library.facets.filter((f) => isAvailable(values, f.requires))
  const usedFacets = facets.filter((f) => config.audienceFacets[f.id])

  return (
    <div className={styles.editor}>
      <div className={styles.questions}>
        <OptionCombo
          label="Who is the article for?"
          help={library.roles.help}
          options={library.roles.options}
          selection={config.audienceRoles}
          values={values}
          onChange={(audienceRoles) => set({ audienceRoles })}
        />
        <OptionCombo
          label="What should it achieve?"
          help="The first goal is the primary one. Keep it to one or two, three at most."
          options={library.goals}
          selection={config.goals}
          values={values}
          onChange={(goals) => set({ goals })}
        />
        <OptionCombo
          label="How should it sound?"
          help="Tone. Open the list to read what each one means, with an example."
          options={library.tones}
          selection={config.tones}
          values={values}
          onChange={(tones) => set({ tones })}
        />
        <OptionCombo
          label="How should it be written?"
          help="Style. The structural approach of the writing."
          options={library.styles}
          selection={config.styles}
          values={values}
          onChange={(styles) => set({ styles })}
        />
      </div>

      <calcite-block
        expandable
        heading="Audience details"
        description={
          usedFacets.length
            ? `In use: ${usedFacets.map((f) => f.label).join(', ')}`
            : 'Concerns, seniority, languages, attitude…'
        }
        iconStart="users"
      >
        <div className={styles.grid}>
          {facets.map((facet) => (
            <OptionCombo
              key={facet.id}
              label={facet.label}
              help={facet.help}
              options={facetOptions(facet, values)}
              selection={config.audienceFacets[facet.id] ?? { optionIds: [], customTexts: [] }}
              values={values}
              placeholder={facet.freeTextFirst ? 'Type and press Enter' : undefined}
              onChange={(s) => setFacet(facet.id, s)}
            />
          ))}
        </div>
      </calcite-block>

      <calcite-block
        expandable
        heading="Refine context"
        description="Topic, reader's journey, call to action, point of view, related content"
        iconStart="sliders-horizontal"
      >
        <div className={styles.grid}>
          <TextField
            label="Topic"
            help="What the article is about, as prompts should name it. Empty means the title."
            value={blog.topic ?? ''}
            placeholder={blog.title}
            onChange={(topic) => updateBlog(blog.id, { topic: topic || undefined })}
          />
          <NumberField
            label="Reading time (minutes)"
            value={config.readingTime}
            onChange={(readingTime) => set({ readingTime })}
          />
          <SingleSelect
            dimension={dimension('journey-phase')}
            value={config.journeyPhase}
            onChange={(journeyPhase) => set({ journeyPhase })}
          />
          <SingleSelect
            dimension={dimension('point-of-view')}
            value={config.pointOfView}
            onChange={(pointOfView) => set({ pointOfView })}
          />
          {dimension('cta') && (
            <OptionCombo
              label={dimension('cta')!.label}
              help={dimension('cta')!.help}
              options={dimension('cta')!.options ?? []}
              selection={config.cta}
              values={values}
              onChange={(cta) => set({ cta })}
            />
          )}
        </div>
        {dimension('related-content') && (
          <fieldset className={styles.fieldset}>
            <legend className={styles.legend}>{dimension('related-content')!.label}</legend>
            <p className={styles.help}>{dimension('related-content')!.help} One entry per line.</p>
            <div className={styles.grid}>
              {dimension('related-content')!.subFields?.map((field) => (
                <LinesField
                  key={field.id}
                  label={field.label}
                  value={config.relatedContent[field.id] ?? []}
                  onChange={(lines) =>
                    set({ relatedContent: { ...config.relatedContent, [field.id]: lines } })
                  }
                />
              ))}
            </div>
          </fieldset>
        )}
      </calcite-block>

      <div className={styles.footer}>
        <calcite-button iconEnd="arrow-right" onClick={onDone}>
          Continue
        </calcite-button>
      </div>
    </div>
  )
}

function SingleSelect({
  dimension,
  value,
  onChange,
}: {
  dimension?: Dimension
  value?: string
  onChange: (value: string | undefined) => void
}) {
  const ref = useRef<HTMLCalciteSelectElement>(null)
  useCalciteEvent(ref, 'calciteSelectChange', () => onChange(ref.current?.value || undefined))
  if (!dimension) return null
  return (
    <div className={styles.field}>
      <calcite-select ref={ref} label={dimension.label} labelText={dimension.label}>
        <calcite-option value="" label="Not set" selected={!value}>
          Not set
        </calcite-option>
        {dimension.options?.map((o) => (
          <calcite-option key={o.id} value={o.id} label={o.text} selected={o.id === value}>
            {o.text}
          </calcite-option>
        ))}
      </calcite-select>
      <p className={styles.help}>
        {dimension.options?.find((o) => o.id === value)?.description ?? dimension.help}
      </p>
    </div>
  )
}

function TextField({
  label,
  help,
  value,
  placeholder,
  onChange,
}: {
  label: string
  help?: string
  value: string
  placeholder?: string
  onChange: (value: string) => void
}) {
  const ref = useRef<HTMLCalciteInputTextElement>(null)
  useCalciteEvent(ref, 'calciteInputTextChange', () => onChange(ref.current?.value.trim() ?? ''))
  return (
    <div className={styles.field}>
      <calcite-input-text
        ref={ref}
        label={label}
        labelText={label}
        value={value}
        placeholder={placeholder}
        clearable
      />
      {help && <p className={styles.help}>{help}</p>}
    </div>
  )
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string
  value?: number
  onChange: (value: number | undefined) => void
}) {
  const ref = useRef<HTMLCalciteInputNumberElement>(null)
  useCalciteEvent(ref, 'calciteInputNumberChange', () => {
    const n = Number(ref.current?.value)
    onChange(Number.isFinite(n) && n > 0 ? n : undefined)
  })
  return (
    <div className={styles.field}>
      <calcite-input-number
        ref={ref}
        label={label}
        labelText={label}
        value={value ? String(value) : ''}
        min={1}
        integer
      />
    </div>
  )
}

function LinesField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string[]
  onChange: (lines: string[]) => void
}) {
  const ref = useRef<HTMLCalciteTextAreaElement>(null)
  useCalciteEvent(ref, 'calciteTextAreaChange', () =>
    onChange(
      (ref.current?.value ?? '')
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
    ),
  )
  return (
    <calcite-text-area
      ref={ref}
      label={label}
      labelText={label}
      value={value.join('\n')}
      rows={2}
    />
  )
}
