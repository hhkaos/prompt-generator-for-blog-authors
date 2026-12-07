import { useCallback, useRef, useState } from 'react'
import { useCalciteEvent } from '../lib/useCalciteEvent'
import styles from './AppShell.module.css'
import { phases } from './phases'
import { useNarrowViewport } from './useNarrowViewport'

/** Below this width the configuration panel overlays the prompt (SPEC.md §3.3). */
const NARROW_VIEWPORT = 800

/**
 * The §3.3 layout: the prompt is the Shell's default content area and the
 * configuration lives in a collapsed `panel-start`, opened by Customize.
 * M0 renders placeholders — assembly, options and data loading are M1.
 */
export function AppShell() {
  const [phaseId, setPhaseId] = useState(phases[0].id)
  const [customizeOpen, setCustomizeOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  const narrow = useNarrowViewport(NARROW_VIEWPORT)
  const tabNavRef = useRef<HTMLCalciteTabNavElement>(null)
  const customizeButtonRef = useRef<HTMLCalciteButtonElement>(null)
  const phase = phases.find((p) => p.id === phaseId) ?? phases[0]

  useCalciteEvent(tabNavRef, 'calciteTabChange', (event) => {
    const selected = (event.target as HTMLCalciteTabNavElement).selectedTitle
    if (selected?.tab) setPhaseId(selected.tab)
    setCopied(false)
  })

  const promptText = `[${phase.title}] The assembled prompt appears here from M1 on.\n\n${phase.purpose}`

  /**
   * Collapsing the panel hides its content, so focus must not stay inside it
   * (SPEC.md §3.3). Returning focus to the toggle is the predictable landing spot.
   */
  const toggleCustomize = useCallback(() => {
    setCustomizeOpen((open) => {
      if (open) void customizeButtonRef.current?.setFocus()
      return !open
    })
  }, [])

  const copyPrompt = useCallback(async () => {
    await navigator.clipboard.writeText(promptText)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 4000)
  }, [promptText])

  return (
    <calcite-shell>
      <calcite-navigation slot="header">
        <calcite-navigation-logo
          slot="logo"
          heading="Prompt Generator"
          description="for blog authors"
        />
      </calcite-navigation>

      <div className={styles.tabsBar} slot="header">
        <calcite-tabs>
          <calcite-tab-nav slot="title-group" ref={tabNavRef}>
            {phases.map((p) => (
              <calcite-tab-title key={p.id} tab={p.id} selected={p.id === phaseId}>
                {p.tabLabel}
              </calcite-tab-title>
            ))}
          </calcite-tab-nav>
        </calcite-tabs>
      </div>

      <calcite-shell-panel
        slot="panel-start"
        resizable
        collapsed={!customizeOpen}
        displayMode={narrow ? 'overlay' : 'dock'}
      >
        <calcite-panel heading="Customize" description={phase.title}>
          <calcite-block heading="Role" description="Who the assistant should be" />
          <calcite-block heading="Task" description="What to do with the article" />
          <calcite-block heading="Checks" description="What to look for" />
          <calcite-notice open scale="s" icon="information">
            <div slot="message">Option lists arrive in M1, from data/phases/*.json.</div>
          </calcite-notice>
        </calcite-panel>
      </calcite-shell-panel>

      <div className={styles.main}>
        <div className={styles.promptHeader}>
          <div>
            <h1 className={styles.promptTitle}>{phase.title}</h1>
            <p className={styles.promptPurpose}>{phase.purpose}</p>
          </div>
        </div>

        <div className={styles.promptBody}>{promptText}</div>

        <div className={styles.promptFooter}>
          <calcite-button iconStart="copy-to-clipboard" onClick={copyPrompt}>
            Copy prompt
          </calcite-button>
          <calcite-button
            appearance="outline"
            iconStart="sliders-horizontal"
            ref={customizeButtonRef}
            onClick={toggleCustomize}
          >
            {customizeOpen ? 'Hide options' : 'Customize'}
          </calcite-button>
          <div className={styles.spacer} />
          {copied && (
            <span className={styles.copied}>
              <calcite-icon icon="check-circle-f" scale="s" />
              Copied to clipboard
            </span>
          )}
        </div>
      </div>
    </calcite-shell>
  )
}
