import { useEffect, useState } from 'react'
import { BlogDetailsDialog } from '../features/blogs/BlogDetailsDialog'
import { BlogsList } from '../features/blogs/BlogsList'
import { loadData } from '../lib/loadData'
import { readRaw } from '../lib/storage'
import styles from './App.module.css'
import { useStore } from './store'
import { Workspace } from './Workspace'

/**
 * Root: loads `data/`, then shows either the blogs list or the workspace of
 * the open blog. There is no router; `ui.lastBlogId` is the whole navigation
 * state, so a reload lands where the author left (SPEC.md §4).
 */
export function App() {
  const library = useStore((s) => s.library)
  const loadError = useStore((s) => s.loadError)
  const blog = useStore((s) => s.app.blogs.find((b) => b.id === s.app.ui.lastBlogId))
  const openBlog = useStore((s) => s.openBlog)
  const [editingDetails, setEditingDetails] = useState(false)

  useEffect(() => {
    loadData()
      .then((lib) => useStore.getState().setLibrary(lib))
      .catch((e: unknown) =>
        useStore.getState().setLoadError(e instanceof Error ? e.message : String(e)),
      )
  }, [])

  return (
    <calcite-shell>
      <calcite-navigation slot="header">
        {blog && (
          <calcite-action
            slot="navigation-action"
            icon="chevron-left"
            text="All articles"
            onClick={() => openBlog(undefined)}
          />
        )}
        <calcite-navigation-logo
          slot="logo"
          heading={blog ? blog.title : 'Prompt Generator'}
          description={blog ? 'Prompt Generator for blog authors' : 'for blog authors'}
        />
        {blog && (
          <calcite-action
            slot="content-end"
            icon="pencil"
            text="Edit article details"
            textEnabled
            onClick={() => setEditingDetails(true)}
          />
        )}
      </calcite-navigation>

      {blog && (
        <BlogDetailsDialog
          open={editingDetails}
          blog={blog}
          onClose={() => setEditingDetails(false)}
        />
      )}

      {library && blog ? (
        <Workspace key={blog.id} library={library} blog={blog}>
          <StorageNotices />
        </Workspace>
      ) : (
        <div className={styles.page}>
          <StorageNotices />
          {loadError ? (
            <calcite-notice open kind="danger" icon="exclamation-mark-triangle">
              <div slot="title">The predefined content could not be loaded</div>
              <div slot="message">{loadError}</div>
            </calcite-notice>
          ) : library ? (
            <BlogsList library={library} />
          ) : (
            <calcite-loader label="Loading predefined content" text="Loading…" />
          )}
        </div>
      )}
    </calcite-shell>
  )
}

/** The two persistent storage banners of SPEC.md §8. */
function StorageNotices() {
  const storageFailed = useStore((s) => s.storageFailed)
  const corruptKey = useStore((s) => s.corruptKey)
  const dismissCorrupt = useStore((s) => s.dismissCorrupt)

  const downloadCorrupt = () => {
    if (!corruptKey) return
    const blob = new Blob([readRaw(corruptKey) ?? ''], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = Object.assign(document.createElement('a'), {
      href: url,
      download: `${corruptKey}.json`,
    })
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      {storageFailed && (
        <calcite-notice open kind="danger" icon="exclamation-mark-triangle" width="full">
          <div slot="message">
            Changes can't be saved in this browser. Export your work before closing the tab.
          </div>
        </calcite-notice>
      )}
      {corruptKey && (
        <calcite-notice open kind="warning" icon="exclamation-mark-triangle" width="full">
          <div slot="title">Your saved data could not be read</div>
          <div slot="message">
            The app started fresh. Nothing was deleted: the unreadable data is kept in this browser
            and can be downloaded.
          </div>
          <calcite-action
            slot="actions-end"
            icon="download"
            text="Download unreadable data"
            onClick={downloadCorrupt}
          />
          <calcite-action slot="actions-end" icon="x" text="Dismiss" onClick={dismissCorrupt} />
        </calcite-notice>
      )}
    </>
  )
}
