import { appStateSchema, initialAppState, type AppState } from './state'

/** The single localStorage key (SPEC.md §8). */
export const STORAGE_KEY = 'bpg.state.v1'
export const WRITE_DEBOUNCE_MS = 400

/**
 * `fromVersion -> migrate`, applied in order on load. Empty while the shape
 * only grows additively; a breaking change bumps `schemaVersion` and adds one.
 */
const migrations: Record<number, (state: Record<string, unknown>) => Record<string, unknown>> = {}

export interface LoadResult {
  state: AppState
  /** Set when the stored state could not be read: where the raw string was kept. */
  corruptKey?: string
}

export function loadState(storage: Storage = window.localStorage): LoadResult {
  let raw: string | null
  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch {
    // Storage disabled outright: run in memory; the first write reports it.
    return { state: initialAppState() }
  }
  if (raw === null) return { state: initialAppState() }

  try {
    let parsed = JSON.parse(raw) as Record<string, unknown>
    for (let v = Number(parsed.schemaVersion); migrations[v]; v++) parsed = migrations[v](parsed)
    return { state: appStateSchema.parse(parsed) }
  } catch {
    // Never wipe what we cannot read (SPEC.md §8): keep the raw string aside
    // and start fresh, so the author can still download it.
    const corruptKey = `${STORAGE_KEY}.corrupt.${Date.now()}`
    try {
      storage.setItem(corruptKey, raw)
      storage.removeItem(STORAGE_KEY)
    } catch {
      // If even that fails, the original key is left untouched.
    }
    return { state: initialAppState(), corruptKey }
  }
}

/** Returns false when the browser refused the write (quota, private mode). */
export function saveState(state: AppState, storage: Storage = window.localStorage): boolean {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export function readRaw(key: string, storage: Storage = window.localStorage): string | null {
  try {
    return storage.getItem(key)
  } catch {
    return null
  }
}
