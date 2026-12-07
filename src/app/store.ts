import { create } from 'zustand'
import type { Library } from '../data-schema/library'
import { shippedConfig } from '../features/config/defaults'
import type { AppState, Blog, BlogConfig, PhaseState, Selection } from '../lib/state'
import { loadState, saveState, WRITE_DEBOUNCE_MS } from '../lib/storage'

interface Store {
  library?: Library
  loadError?: string
  /** The persisted part. Everything else here is session-only. */
  app: AppState
  /** A write was refused (quota, private mode): show the §8 banner. */
  storageFailed: boolean
  /** Where an unreadable stored state was set aside on load. */
  corruptKey?: string

  setLibrary(library: Library): void
  setLoadError(message: string): void
  dismissCorrupt(): void

  createBlog(title: string, description?: string): string
  updateBlog(id: string, patch: Partial<Pick<Blog, 'title' | 'description' | 'topic'>>): void
  updateConfig(id: string, patch: Partial<BlogConfig>): void
  duplicateBlog(id: string): string | undefined
  deleteBlog(id: string): void
  openBlog(id: string | undefined): void
  selectPhase(phaseId: string): void

  setSectionSelection(blogId: string, phaseId: string, key: string, selection: Selection): void
  applyPreset(blogId: string, phaseId: string, presetId: string): void
  setSectionOn(blogId: string, phaseId: string, key: string, on: boolean): void
  setCustomizeOpen(blogId: string, phaseId: string, open: boolean): void
  markCopied(blogId: string, phaseId: string): void
}

const now = () => new Date().toISOString()

const emptyPhaseState = (): PhaseState => ({ sections: {}, touched: false })

/** Returns a new AppState with one blog replaced. */
function withBlog(app: AppState, id: string, update: (blog: Blog) => Blog): AppState {
  return { ...app, blogs: app.blogs.map((b) => (b.id === id ? update(b) : b)) }
}

function withPhase(
  app: AppState,
  blogId: string,
  phaseId: string,
  update: (state: PhaseState) => PhaseState,
  edit = true,
): AppState {
  return withBlog(app, blogId, (blog) => ({
    ...blog,
    updatedAt: edit ? now() : blog.updatedAt,
    phaseStates: {
      ...blog.phaseStates,
      [phaseId]: update(blog.phaseStates[phaseId] ?? emptyPhaseState()),
    },
  }))
}

const loaded = loadState()

export const useStore = create<Store>()((set, get) => ({
  app: loaded.state,
  storageFailed: false,
  corruptKey: loaded.corruptKey,

  setLibrary: (library) => set({ library, loadError: undefined }),
  setLoadError: (loadError) => set({ loadError }),
  dismissCorrupt: () => set({ corruptKey: undefined }),

  createBlog(title, description) {
    const { library, app } = get()
    if (!library) throw new Error('createBlog before data/ loaded')
    // One timestamp: equal createdAt/updatedAt is how the workspace knows a
    // blog was never edited and should open on its setup (Flow A, step 3).
    const at = now()
    const blog: Blog = {
      id: crypto.randomUUID(),
      title: title.trim(),
      description: description?.trim() || undefined,
      createdAt: at,
      updatedAt: at,
      config: shippedConfig(library),
      phaseStates: {},
    }
    set({
      app: {
        ...app,
        blogs: [blog, ...app.blogs],
        ui: { lastBlogId: blog.id, lastPhaseId: library.phases[0]?.id },
      },
    })
    return blog.id
  },

  updateBlog: (id, patch) =>
    set(({ app }) => ({ app: withBlog(app, id, (b) => ({ ...b, ...patch, updatedAt: now() })) })),

  updateConfig: (id, patch) =>
    set(({ app }) => ({
      app: withBlog(app, id, (b) => ({
        ...b,
        config: { ...b.config, ...patch },
        updatedAt: now(),
      })),
    })),

  duplicateBlog(id) {
    const source = get().app.blogs.find((b) => b.id === id)
    if (!source) return undefined
    const copy: Blog = {
      ...structuredClone(source),
      id: crypto.randomUUID(),
      title: `${source.title} (copy)`,
      createdAt: now(),
      updatedAt: now(),
    }
    set(({ app }) => ({ app: { ...app, blogs: [copy, ...app.blogs] } }))
    return copy.id
  },

  deleteBlog: (id) =>
    set(({ app }) => ({
      app: {
        ...app,
        blogs: app.blogs.filter((b) => b.id !== id),
        ui: app.ui.lastBlogId === id ? { ...app.ui, lastBlogId: undefined } : app.ui,
      },
    })),

  openBlog: (lastBlogId) => set(({ app }) => ({ app: { ...app, ui: { ...app.ui, lastBlogId } } })),

  selectPhase: (lastPhaseId) =>
    set(({ app }) => ({ app: { ...app, ui: { ...app.ui, lastPhaseId } } })),

  setSectionSelection: (blogId, phaseId, key, selection) =>
    set(({ app }) => ({
      app: withPhase(app, blogId, phaseId, (s) => ({
        ...s,
        sections: { ...s.sections, [key]: selection },
        presetDiverged: true,
        touched: true,
      })),
    })),

  applyPreset(blogId, phaseId, presetId) {
    const preset = get()
      .library?.phases.find((p) => p.id === phaseId)
      ?.presets.find((p) => p.id === presetId)
    if (!preset) return
    // Picking a preset is a plain replacement. Sections it does not name fall
    // back to the phase defaults, because the preset is sparse (SPEC.md §6.3).
    set(({ app }) => ({
      app: withPhase(app, blogId, phaseId, (s) => ({
        ...s,
        sections: structuredClone(preset.sections),
        presetId,
        presetDiverged: false,
        touched: true,
      })),
    }))
  },

  setSectionOn: (blogId, phaseId, key, on) =>
    set(({ app }) => ({
      app: withPhase(app, blogId, phaseId, (s) => {
        const off = new Set(s.sectionsOff)
        if (on) off.delete(key)
        else off.add(key)
        return { ...s, sectionsOff: [...off], presetDiverged: true, touched: true }
      }),
    })),

  setCustomizeOpen: (blogId, phaseId, open) =>
    set(({ app }) => ({
      app: withPhase(app, blogId, phaseId, (s) => ({ ...s, customizeOpen: open }), false),
    })),

  markCopied: (blogId, phaseId) =>
    set(({ app }) => ({
      app: withPhase(
        app,
        blogId,
        phaseId,
        (s) => ({ ...s, touched: true, lastCopiedAt: now() }),
        false,
      ),
    })),
}))

// ---------------------------------------------------------------- persistence
// Debounced writes of the persisted part only (SPEC.md §8). A failed write sets
// a flag the shell turns into a persistent banner; the next success clears it.
let timer: number | undefined
useStore.subscribe((state, previous) => {
  if (state.app === previous.app) return
  window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    timer = undefined
    const ok = saveState(useStore.getState().app)
    if (ok !== !useStore.getState().storageFailed) useStore.setState({ storageFailed: !ok })
  }, WRITE_DEBOUNCE_MS)
})

// Flush a pending write when the tab goes away, so the last 400 ms are not lost.
window.addEventListener('pagehide', () => {
  if (timer === undefined) return
  window.clearTimeout(timer)
  timer = undefined
  saveState(useStore.getState().app)
})
