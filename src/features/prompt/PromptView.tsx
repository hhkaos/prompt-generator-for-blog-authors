import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { useStore } from '../../app/store'
import type { Library, Phase } from '../../data-schema/library'
import type { Blog } from '../../lib/state'
import { useCalciteEvent } from '../../lib/useCalciteEvent'
import { assemblePrompt, selectedLineCount } from './assemble'
import styles from './PromptView.module.css'

const number = new Intl.NumberFormat('en-US')
const COPIED_MS = 2000

/**
 * The main work area (SPEC.md §3.3, §4.2): purpose, preset, the assembled
 * prompt, and Copy. The prompt is rendered on arrival; there is no Generate.
 */
export function PromptView({
  library,
  blog,
  phase,
  customizeOpen,
  customizeButtonRef,
  onToggleCustomize,
}: {
  library: Library
  blog: Blog
  phase: Phase
  customizeOpen: boolean
  customizeButtonRef: RefObject<HTMLCalciteButtonElement | null>
  onToggleCustomize: () => void
}) {
  const orgProfile = useStore((s) => s.app.orgProfile)
  const applyPreset = useStore((s) => s.applyPreset)
  const markCopied = useStore((s) => s.markCopied)
  const [copyResult, setCopied] = useState<{ status: 'ok' | 'failed'; text: string }>()
  const presetRef = useRef<HTMLCalciteSelectElement>(null)

  const prompt = useMemo(
    () => assemblePrompt(library, blog, phase, orgProfile),
    [library, blog, phase, orgProfile],
  )
  const lines = selectedLineCount(library, blog, phase, orgProfile)

  const state = blog.phaseStates[phase.id]
  const presetId = state?.presetId ?? phase.shippedPresetId
  const preset = phase.presets.find((p) => p.id === presetId)
  const diverged = state?.presetDiverged === true

  useCalciteEvent(presetRef, 'calciteSelectChange', () => {
    const id = presetRef.current?.value
    if (id) applyPreset(blog.id, phase.id, id)
  })

  // A confirmation belongs to the prompt it confirmed: any change hides it.
  const copied = copyResult?.text === prompt.text ? copyResult.status : undefined
  useEffect(() => {
    if (!copyResult) return
    const t = window.setTimeout(() => setCopied(undefined), COPIED_MS)
    return () => window.clearTimeout(t)
  }, [copyResult])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt.text)
      markCopied(blog.id, phase.id)
      setCopied({ status: 'ok', text: prompt.text })
    } catch {
      setCopied({ status: 'failed', text: prompt.text })
    }
  }

  return (
    <div className={styles.view}>
      <div className={styles.header}>
        <div className={styles.titles}>
          <h1 className={styles.title}>
            {phase.order} · {phase.title}
          </h1>
          <p className={styles.purpose}>{phase.purpose}</p>
        </div>
        <div className={styles.controls}>
          <calcite-select ref={presetRef} label="Preset" className={styles.preset}>
            {phase.presets.map((p) => (
              <calcite-option key={p.id} value={p.id} label={p.name} selected={p.id === presetId}>
                {p.id === presetId && diverged ? `${p.name} (modified)` : p.name}
              </calcite-option>
            ))}
          </calcite-select>
          <calcite-button
            ref={customizeButtonRef}
            appearance={customizeOpen ? 'solid' : 'outline'}
            iconStart="sliders-horizontal"
            onClick={onToggleCustomize}
          >
            {customizeOpen ? 'Hide options' : `Customize (${lines} lines)`}
          </calcite-button>
        </div>
        {preset && <p className={styles.presetDescription}>{preset.description}</p>}
      </div>

      <div className={styles.body} tabIndex={0} aria-label="Assembled prompt" role="region">
        <PromptText text={prompt.text} />
      </div>

      <div className={styles.footer}>
        <calcite-button iconStart="copy-to-clipboard" onClick={copy}>
          Copy prompt
        </calcite-button>
        <span className={styles.status} aria-live="polite">
          {copied === 'ok' && (
            <span className={styles.copied}>
              <calcite-icon icon="check-circle-f" scale="s" />
              Copied to clipboard
            </span>
          )}
          {copied === 'failed' && (
            <span className={styles.failed}>
              <calcite-icon icon="exclamation-mark-triangle" scale="s" />
              The browser blocked the clipboard. Select the text and copy it by hand.
            </span>
          )}
        </span>
        <div className={styles.meta}>
          <span>
            {number.format(prompt.text.length)} chars · ~
            {number.format(Math.ceil(prompt.text.length / 4))} tokens
          </span>
          {prompt.unresolved.length > 0 && (
            <span className={styles.unresolvedNote}>
              <calcite-icon icon="exclamation-mark-circle" scale="s" />
              {prompt.unresolved.length} unresolved placeholder
              {prompt.unresolved.length > 1 ? 's' : ''} — fill{' '}
              {prompt.unresolved.length > 1 ? 'them' : 'it'} in by hand before sending
            </span>
          )}
          {phase.needsDraft && <span>Remember to attach your draft before sending.</span>}
        </div>
      </div>
    </div>
  )
}

/**
 * Plain text, with each literal `{{key}}` marked: an underline plus an icon,
 * so the cue does not rely on color alone (SPEC.md §6.2, §11).
 */
function PromptText({ text }: { text: string }) {
  const parts = text.split(/(\{\{[a-z_]+\}\})/g)
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className={styles.unresolved} title="Unresolved placeholder">
            <calcite-icon icon="exclamation-mark-circle" scale="s" />
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  )
}
