import type { z } from 'zod'
import type { Selection } from '../lib/state'
import {
  articleContextFileSchema,
  audienceFileSchema,
  blogTypesFileSchema,
  goalsFileSchema,
  manifestSchema,
  orgProfileFileSchema,
  phaseFileSchema,
  stylesFileSchema,
  tonesFileSchema,
  type BlogType,
  type Dimension,
  type Facet,
  type Option,
  type PhaseFile,
  type PhaseSection,
} from './schemas'

/** The non-phase files, by path relative to `data/`. */
export const DATA_FILES = {
  manifest: 'manifest.json',
  orgProfile: 'org-profile.json',
  audience: 'audience.json',
  articleContext: 'article-context.json',
  goals: 'goals.json',
  tones: 'tones.json',
  styles: 'styles.json',
  blogTypes: 'blog-types.json',
} as const

export interface PhasePreset {
  id: string
  phaseId: string
  name: string
  description: string
  /** Sparse: a section the preset does not name keeps the phase defaults (SPEC.md §6.3). */
  sections: Record<string, Selection>
  isShippedDefault: boolean
}

export interface Phase extends Omit<PhaseFile, 'presets' | 'schemaVersion'> {
  presets: PhasePreset[]
  shippedPresetId: string
}

export interface ProfileField {
  key: string
  label: string
  placeholder?: string
  value: string
  help?: string
}

/** Predefined content as the app uses it. In M1 it is exactly `data/`; M3 overlays author edits. */
export interface Library {
  profileFields: ProfileField[]
  roles: { label: string; help?: string; options: Option[] }
  facets: Facet[]
  dimensions: Dimension[]
  goals: Option[]
  tones: Option[]
  styles: Option[]
  blogTypes: BlogType[]
  phases: Phase[]
}

export type { BlogType, Dimension, Facet, Option, PhaseSection }

/** Raised with the file name, so the loading notice can say which file is broken. */
export class DataFileError extends Error {
  readonly file: string
  constructor(file: string, detail: string) {
    super(`data/${file}: ${detail}`)
    this.file = file
  }
}

export function parseFile<S extends z.ZodType>(schema: S, file: string, raw: unknown): z.infer<S> {
  const result = schema.safeParse(raw)
  if (!result.success) {
    const issue = result.error.issues[0]
    throw new DataFileError(file, `${issue.path.join('.') || '(root)'} — ${issue.message}`)
  }
  return result.data
}

export function parseManifest(raw: unknown) {
  return parseFile(manifestSchema, DATA_FILES.manifest, raw)
}

export function normalizePhase(raw: unknown, file: string): Phase {
  const { presets, schemaVersion: _version, ...phase } = parseFile(phaseFileSchema, file, raw)
  const normalized = presets.map<PhasePreset>((p) => ({
    id: p.id,
    phaseId: phase.id,
    name: p.name,
    description: p.description,
    sections: Object.fromEntries(
      Object.entries(p.sections).map(([key, optionIds]) => [key, { optionIds, customTexts: [] }]),
    ),
    isShippedDefault: p.isShippedDefault === true,
  }))
  return {
    ...phase,
    presets: normalized,
    shippedPresetId: normalized.find((p) => p.isShippedDefault)!.id,
  }
}

/** Builds the library from raw JSON, keyed by the paths in DATA_FILES and the manifest. */
export function parseLibrary(raw: Record<string, unknown>): Library {
  const manifest = parseManifest(raw[DATA_FILES.manifest])
  const org = parseFile(orgProfileFileSchema, DATA_FILES.orgProfile, raw[DATA_FILES.orgProfile])
  const audience = parseFile(audienceFileSchema, DATA_FILES.audience, raw[DATA_FILES.audience])
  const context = parseFile(
    articleContextFileSchema,
    DATA_FILES.articleContext,
    raw[DATA_FILES.articleContext],
  )
  const goals = parseFile(goalsFileSchema, DATA_FILES.goals, raw[DATA_FILES.goals])
  const tones = parseFile(tonesFileSchema, DATA_FILES.tones, raw[DATA_FILES.tones])
  const styles = parseFile(stylesFileSchema, DATA_FILES.styles, raw[DATA_FILES.styles])
  const blogTypes = parseFile(blogTypesFileSchema, DATA_FILES.blogTypes, raw[DATA_FILES.blogTypes])

  const phases = manifest.phases
    .map((file) => normalizePhase(raw[file], file))
    .sort((a, b) => a.order - b.order)

  return {
    profileFields: org.fields,
    roles: audience.roles,
    facets: audience.facets,
    dimensions: context.dimensions,
    goals: goals.options,
    tones: tones.options,
    styles: styles.options,
    blogTypes: blogTypes.options,
    phases,
  }
}
