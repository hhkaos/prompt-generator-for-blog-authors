import { useRef } from 'react'
import { useStore } from '../../app/store'
import type { Blog } from '../../lib/state'
import { useCalciteEvent } from '../../lib/useCalciteEvent'

export function DeleteBlogDialog({ blog, onClose }: { blog?: Blog; onClose: () => void }) {
  const deleteBlog = useStore((s) => s.deleteBlog)
  const dialogRef = useRef<HTMLCalciteDialogElement>(null)
  useCalciteEvent(dialogRef, 'calciteDialogClose', onClose)

  return (
    <calcite-dialog
      ref={dialogRef}
      open={blog !== undefined}
      modal
      kind="danger"
      heading={blog ? `Delete "${blog.title}"?` : 'Delete article'}
      width="s"
    >
      <p>
        Its configuration and every phase selection are removed from this browser. This cannot be
        undone.
      </p>
      <calcite-button slot="footer-end" appearance="outline" onClick={onClose}>
        Cancel
      </calcite-button>
      <calcite-button
        slot="footer-end"
        kind="danger"
        onClick={() => {
          if (blog) deleteBlog(blog.id)
          onClose()
        }}
      >
        Delete
      </calcite-button>
    </calcite-dialog>
  )
}
