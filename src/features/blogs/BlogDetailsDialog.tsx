import { useRef, useState } from 'react'
import { useStore } from '../../app/store'
import type { Blog } from '../../lib/state'
import { useCalciteEvent } from '../../lib/useCalciteEvent'
import styles from './BlogsList.module.css'

interface Props {
  open: boolean
  /** The article to edit; absent to create a new one. */
  blog?: Blog
  onClose: () => void
}

/**
 * Title (required) and description (optional), for a new article or an
 * existing one. Nothing else: Flow A is five steps, two of them typing
 * (SPEC.md §1.1). *Start from* arrives in M3.
 */
export function BlogDetailsDialog(props: Props) {
  // Remount on every opening so the fields start from the current article.
  // Seeding them from a Calcite open event raced the prop change: the event
  // fired before the listener saw the new `blog`.
  return <DetailsDialog key={props.open ? (props.blog?.id ?? 'new') : 'closed'} {...props} />
}

function DetailsDialog({ open, blog, onClose }: Props) {
  const createBlog = useStore((s) => s.createBlog)
  const updateBlog = useStore((s) => s.updateBlog)
  const [title, setTitle] = useState(blog?.title ?? '')
  const [description, setDescription] = useState(blog?.description ?? '')

  const dialogRef = useRef<HTMLCalciteDialogElement>(null)
  const titleRef = useRef<HTMLCalciteInputTextElement>(null)
  const descriptionRef = useRef<HTMLCalciteTextAreaElement>(null)

  useCalciteEvent(dialogRef, 'calciteDialogOpen', () => void titleRef.current?.setFocus())
  useCalciteEvent(dialogRef, 'calciteDialogClose', onClose)
  useCalciteEvent(titleRef, 'calciteInputTextInput', () => setTitle(titleRef.current?.value ?? ''))
  useCalciteEvent(descriptionRef, 'calciteTextAreaInput', () =>
    setDescription(descriptionRef.current?.value ?? ''),
  )

  const save = () => {
    if (!title.trim()) return
    if (blog) {
      updateBlog(blog.id, { title: title.trim(), description: description.trim() || undefined })
    } else {
      createBlog(title, description)
    }
    onClose()
  }

  return (
    <calcite-dialog
      ref={dialogRef}
      open={open}
      modal
      heading={blog ? 'Edit article details' : 'New article'}
      description={blog ? undefined : 'You can change both later.'}
      width="s"
    >
      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <calcite-input-text
          ref={titleRef}
          labelText="Title"
          label="Title"
          required
          value={title}
          placeholder="Vector tiles 101"
        />
        <calcite-text-area
          ref={descriptionRef}
          labelText="Short description (optional)"
          label="Short description"
          value={description}
          rows={2}
        />
      </form>
      <calcite-button slot="footer-end" appearance="outline" onClick={onClose}>
        Cancel
      </calcite-button>
      <calcite-button slot="footer-end" disabled={!title.trim()} onClick={save}>
        {blog ? 'Save' : 'Create'}
      </calcite-button>
    </calcite-dialog>
  )
}
