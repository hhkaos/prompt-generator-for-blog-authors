import { useRef, useState } from 'react'
import { useStore } from '../../app/store'
import type { Library } from '../../data-schema/library'
import type { Blog } from '../../lib/state'
import { useCalciteEvent } from '../../lib/useCalciteEvent'
import styles from './BlogsList.module.css'
import { DeleteBlogDialog } from './DeleteBlogDialog'
import { BlogDetailsDialog } from './BlogDetailsDialog'

const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' })

/** Home (SPEC.md §4.1). Archive, Export and the Active/Archived tabs land in M2–M4. */
export function BlogsList({ library }: { library: Library }) {
  const blogs = useStore((s) => s.app.blogs)
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState<Blog>()
  const [editing, setEditing] = useState<Blog>()

  const sorted = [...blogs].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

  return (
    <>
      {blogs.length === 0 ? (
        <section className={styles.empty}>
          <h1 className={styles.heading}>Prompts for every stage of your article</h1>
          <p className={styles.lead}>
            Describe your article once — audience, goal, tone, style — and get a ready-to-paste
            prompt for ideation and for each review pass. Nothing leaves your browser.
          </p>
          <div className={styles.actions}>
            <calcite-button iconStart="plus" onClick={() => setCreating(true)}>
              New article
            </calcite-button>
            <calcite-button appearance="outline" iconStart="upload" disabled>
              Import a configuration
            </calcite-button>
          </div>
        </section>
      ) : (
        <section className={styles.list}>
          <div className={styles.listHeader}>
            <h1 className={styles.heading}>Articles</h1>
            <calcite-button iconStart="plus" onClick={() => setCreating(true)}>
              New article
            </calcite-button>
          </div>
          <div className={styles.grid}>
            {sorted.map((blog) => (
              <BlogCard
                key={blog.id}
                blog={blog}
                library={library}
                onEdit={setEditing}
                onDelete={setDeleting}
              />
            ))}
          </div>
        </section>
      )}

      <BlogDetailsDialog
        open={creating || editing !== undefined}
        blog={editing}
        onClose={() => {
          setCreating(false)
          setEditing(undefined)
        }}
      />
      <DeleteBlogDialog blog={deleting} onClose={() => setDeleting(undefined)} />
    </>
  )
}

function BlogCard({
  blog,
  library,
  onEdit,
  onDelete,
}: {
  blog: Blog
  library: Library
  onEdit: (blog: Blog) => void
  onDelete: (blog: Blog) => void
}) {
  const openBlog = useStore((s) => s.openBlog)
  const duplicateBlog = useStore((s) => s.duplicateBlog)
  const dropdownRef = useRef<HTMLCalciteDropdownElement>(null)
  const menuId = `blog-menu-${blog.id}`

  useCalciteEvent(dropdownRef, 'calciteDropdownItemSelect', (event) => {
    const action = (event.target as HTMLElement).dataset.action
    if (action === 'edit') onEdit(blog)
    if (action === 'duplicate') duplicateBlog(blog.id)
    if (action === 'delete') onDelete(blog)
  })

  const roles = library.roles.options.filter((o) =>
    blog.config.audienceRoles.optionIds.includes(o.id),
  )
  const roleLabels = [...roles.map((o) => o.text), ...blog.config.audienceRoles.customTexts]
  const goal = library.goals.find((o) => o.id === blog.config.goals.optionIds[0])

  return (
    <calcite-card label={blog.title} className={styles.card}>
      <span slot="heading">{blog.title}</span>
      {blog.description && <span slot="description">{blog.description}</span>}

      <div className={styles.chips}>
        {roleLabels.slice(0, 2).map((text) => (
          <calcite-chip key={text} label={text} scale="s" icon="user">
            {shortLabel(text)}
          </calcite-chip>
        ))}
        {roleLabels.length > 2 && (
          <calcite-chip label={`${roleLabels.length - 2} more audience roles`} scale="s">
            +{roleLabels.length - 2}
          </calcite-chip>
        )}
        {goal && (
          <calcite-chip label={`Goal: ${goal.text}`} scale="s" icon="flag">
            {shortLabel(goal.text.replace(/\{\{[a-z_]+\}\}/g, '').trim())}
          </calcite-chip>
        )}
      </div>

      <div className={styles.meta}>
        <span>Edited {dateFormat.format(new Date(blog.updatedAt))}</span>
        <span
          className={styles.phaseDots}
          aria-label={`Phases used: ${
            library.phases
              .filter((p) => blog.phaseStates[p.id]?.touched)
              .map((p) => p.order)
              .join(', ') || 'none yet'
          }`}
        >
          {library.phases.map((p) => (
            <span
              key={p.id}
              aria-hidden="true"
              title={p.title}
              className={blog.phaseStates[p.id]?.touched ? styles.dotUsed : styles.dot}
            >
              {p.order}
            </span>
          ))}
        </span>
      </div>

      <calcite-button
        slot="footer-start"
        scale="s"
        iconEnd="arrow-right"
        onClick={() => openBlog(blog.id)}
      >
        Open
      </calcite-button>
      <calcite-action
        slot="footer-end"
        id={menuId}
        icon="ellipsis"
        text={`More actions for ${blog.title}`}
        scale="s"
      />
      <calcite-dropdown ref={dropdownRef} referenceElement={menuId} placement="bottom-end">
        <calcite-dropdown-group selectionMode="none">
          <calcite-dropdown-item iconStart="pencil" data-action="edit">
            Edit details
          </calcite-dropdown-item>
          <calcite-dropdown-item iconStart="duplicate" data-action="duplicate">
            Duplicate
          </calcite-dropdown-item>
          <calcite-dropdown-item iconStart="trash" data-action="delete">
            Delete
          </calcite-dropdown-item>
        </calcite-dropdown-group>
      </calcite-dropdown>
    </calcite-card>
  )
}

/** Audience role labels carry a parenthetical list; the card shows the head only. */
function shortLabel(text: string) {
  return text.replace(/\s*\(.*\)$/, '')
}
