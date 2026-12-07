import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { DATA_FILES, parseLibrary, parseManifest, type Library } from '../data-schema/library'
import type { Blog } from '../lib/state'
import { shippedConfig } from '../features/config/defaults'

// Vitest runs from the repo root; jsdom makes import.meta.url an http URL.
const DATA = resolve(process.cwd(), 'data')
const read = (file: string): unknown => JSON.parse(readFileSync(resolve(DATA, file), 'utf8'))

/** The real `data/` directory, parsed exactly as the app parses it. */
export function diskLibrary(): Library {
  const raw: Record<string, unknown> = {}
  for (const file of Object.values(DATA_FILES)) raw[file] = read(file)
  for (const file of parseManifest(raw[DATA_FILES.manifest]).phases) raw[file] = read(file)
  return parseLibrary(raw)
}

export function newBlog(library: Library, patch: Partial<Blog> = {}): Blog {
  return {
    id: 'blog-1',
    title: 'Vector tiles 101',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    config: shippedConfig(library),
    phaseStates: {},
    ...patch,
  }
}
