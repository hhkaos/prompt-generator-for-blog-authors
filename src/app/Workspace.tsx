import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Library } from '../data-schema/library'
import { SetupEditor } from '../features/config/SetupEditor'
import { SetupSummary } from '../features/config/SetupSummary'
import { CustomizePanel } from '../features/phases/CustomizePanel'
import { blogValues } from '../features/prompt/assemble'
import { PromptView } from '../features/prompt/PromptView'
import type { Blog } from '../lib/state'
import { useCalciteEvent } from '../lib/useCalciteEvent'
import styles from './Workspace.module.css'
import { useStore } from './store'
import { useNarrowViewport } from './useNarrowViewport'

/** Below this width the configuration panel overlays the prompt (SPEC.md §3.3). */
const NARROW_VIEWPORT = 800

/**
 * The §3.3 layout: the prompt is the Shell's default content area, the
 * per-line options live in a collapsed `panel-start` opened by Customize, and
 * the phase tabs sit above both. Rendered as direct children of calcite-shell
 * so the slots resolve.
 */
export function Workspace({
  library,
  blog,
  children,
}: {
  library: Library
  blog: Blog
  children?: ReactNode
}) {
  const lastPhaseId = useStore((s) => s.app.ui.lastPhaseId)
  const orgProfile = useStore((s) => s.app.orgProfile)
  const selectPhase = useStore((s) => s.selectPhase)
  const setCustomizeOpen = useStore((s) => s.setCustomizeOpen)

  const phase = library.phases.find((p) => p.id === lastPhaseId) ?? library.phases[0]
  const phaseState = blog.phaseStates[phase.id]
  const customizeOpen = phaseState?.customizeOpen === true

  // A blog nobody has used yet opens on its setup: step 3 of Flow A.
  const [setupOpen, setSetupOpen] = useState(
    () => Object.keys(blog.phaseStates).length === 0 && blog.createdAt === blog.updatedAt,
  )

  const narrow = useNarrowViewport(NARROW_VIEWPORT)
  const tabNavRef = useRef<HTMLCalciteTabNavElement>(null)
  const customizeButtonRef = useRef<HTMLCalciteButtonElement>(null)
  const values = useMemo(() => blogValues(library, blog, orgProfile), [library, blog, orgProfile])

  useCalciteEvent(tabNavRef, 'calciteTabChange', (event) => {
    const selected = (event.target as HTMLCalciteTabNavElement).selectedTitle
    if (selected?.tab) selectPhase(selected.tab)
  })

  /**
   * Collapsing the panel hides its content, so focus must not stay inside it
   * (SPEC.md §3.3). Returning focus to the toggle is the predictable landing spot.
   */
  const toggleCustomize = useCallback(() => {
    if (customizeOpen) void customizeButtonRef.current?.setFocus()
    setCustomizeOpen(blog.id, phase.id, !customizeOpen)
  }, [blog.id, phase.id, customizeOpen, setCustomizeOpen])

  return (
    <>
      <div className={styles.tabsBar} slot="header">
        <calcite-tabs>
          <calcite-tab-nav slot="title-group" ref={tabNavRef}>
            {library.phases.map((p) => (
              <calcite-tab-title key={p.id} tab={p.id} selected={p.id === phase.id}>
                {p.order} · {p.title}
              </calcite-tab-title>
            ))}
          </calcite-tab-nav>
        </calcite-tabs>
      </div>

      <calcite-shell-panel
        slot="panel-start"
        resizable
        collapsed={!customizeOpen || setupOpen}
        displayMode={narrow ? 'overlay' : 'dock'}
      >
        <CustomizePanel
          library={library}
          blog={blog}
          phase={phase}
          values={values}
          onEditSetup={() => setSetupOpen(true)}
          onClose={toggleCustomize}
        />
      </calcite-shell-panel>

      <div className={styles.main}>
        {children}
        <SetupSummary
          library={library}
          blog={blog}
          open={setupOpen}
          onToggle={() => setSetupOpen((o) => !o)}
        />
        {setupOpen ? (
          <SetupEditor
            library={library}
            blog={blog}
            values={values}
            onDone={() => setSetupOpen(false)}
          />
        ) : (
          <PromptView
            library={library}
            blog={blog}
            phase={phase}
            customizeOpen={customizeOpen}
            customizeButtonRef={customizeButtonRef}
            onToggleCustomize={toggleCustomize}
          />
        )}
      </div>
    </>
  )
}
