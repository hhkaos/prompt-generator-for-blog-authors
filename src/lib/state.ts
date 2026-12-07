import { z } from 'zod'

/**
 * The persisted application state (SPEC.md §5, §8). In M1 it carries no
 * `library`: predefined content is read from `data/` at startup, and author
 * edits to it arrive in M3 as an additive field.
 */

export const selectionSchema = z.object({
  optionIds: z.array(z.string()),
  /** Ad-hoc lines for this blog only (SPEC.md §5). */
  customTexts: z.array(z.string()),
})
export type Selection = z.infer<typeof selectionSchema>

export const emptySelection = (): Selection => ({ optionIds: [], customTexts: [] })

export const blogConfigSchema = z.object({
  audienceRoles: selectionSchema,
  /** Facet id -> selection. An absent facet is not used. */
  audienceFacets: z.record(z.string(), selectionSchema),
  goals: selectionSchema,
  tones: selectionSchema,
  styles: selectionSchema,
  journeyPhase: z.string().optional(),
  cta: selectionSchema,
  pointOfView: z.string().optional(),
  /** Sub-field id -> free text entries. */
  relatedContent: z.record(z.string(), z.array(z.string())),
  blogTypeId: z.string().optional(),
  readingTime: z.number().positive().optional(),
  /** Per-blog override of Publication context values. No UI until M3. */
  overrides: z.record(z.string(), z.string()).optional(),
})
export type BlogConfig = z.infer<typeof blogConfigSchema>

export const phaseStateSchema = z.object({
  /** Sparse: a section without an entry follows the phase defaults. */
  sections: z.record(z.string(), selectionSchema),
  /** Optional injected sections (`optional: true`) the author switched off. */
  sectionsOff: z.array(z.string()).optional(),
  presetId: z.string().optional(),
  presetDiverged: z.boolean().optional(),
  customizeOpen: z.boolean().optional(),
  touched: z.boolean(),
  lastCopiedAt: z.string().optional(),
})
export type PhaseState = z.infer<typeof phaseStateSchema>

export const blogSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  topic: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  config: blogConfigSchema,
  phaseStates: z.record(z.string(), phaseStateSchema),
})
export type Blog = z.infer<typeof blogSchema>

export const appStateSchema = z.object({
  schemaVersion: z.literal(1),
  orgProfile: z.record(z.string(), z.string()),
  blogs: z.array(blogSchema),
  ui: z.object({
    lastBlogId: z.string().optional(),
    lastPhaseId: z.string().optional(),
  }),
})
export type AppState = z.infer<typeof appStateSchema>

export const initialAppState = (): AppState => ({
  schemaVersion: 1,
  orgProfile: {},
  blogs: [],
  ui: {},
})
