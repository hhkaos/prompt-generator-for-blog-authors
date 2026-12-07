import { z } from 'zod'

/**
 * Runtime shape of every file under `data/`. These mirror the files as authored;
 * `scripts/validate-data.py` keeps checking the relationships *between* files
 * (preset ids, placeholder keys, manifest), which a per-file schema cannot see.
 *
 * Objects are not `.strict()`: a fork adding an extra field to a data file
 * should not take the app down, only be ignored until code reads it.
 */

const keys = z.array(z.string())

export const optionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  description: z.string().optional(),
  example: z.string().optional(),
  requires: keys.optional(),
  softRequires: keys.optional(),
  default: z.boolean().optional(),
  pairsWith: z.string().optional(),
})
export type Option = z.infer<typeof optionSchema>

const optionListFile = z.object({
  schemaVersion: z.literal(1),
  id: z.string(),
  label: z.string(),
  help: z.string().optional(),
  multiple: z.boolean(),
  options: z.array(optionSchema),
})

export const goalsFileSchema = optionListFile
export const tonesFileSchema = optionListFile
export const stylesFileSchema = optionListFile

export const manifestSchema = z.object({
  schemaVersion: z.literal(1),
  phases: z.array(z.string().min(1)).min(1),
})

export const orgProfileFileSchema = z.object({
  schemaVersion: z.literal(1),
  label: z.string(),
  description: z.string().optional(),
  fields: z.array(
    z.object({
      key: z.string().min(1),
      label: z.string(),
      placeholder: z.string().optional(),
      value: z.string().default(''),
      help: z.string().optional(),
      multiline: z.boolean().optional(),
    }),
  ),
})

export const facetSchema = z.object({
  id: z.string().min(1),
  label: z.string(),
  help: z.string().optional(),
  lineTemplate: z.string(),
  multiple: z.boolean(),
  freeTextFirst: z.boolean().optional(),
  requires: keys.optional(),
  options: z.array(optionSchema).optional(),
  /** Options come from a comma-separated Publication context value. */
  optionsFromProfile: z.string().optional(),
})
export type Facet = z.infer<typeof facetSchema>

export const audienceFileSchema = z.object({
  schemaVersion: z.literal(1),
  roles: z.object({
    label: z.string(),
    help: z.string().optional(),
    multiple: z.boolean(),
    options: z.array(optionSchema),
  }),
  facets: z.array(facetSchema),
})

export const dimensionSchema = z.object({
  id: z.string().min(1),
  label: z.string(),
  help: z.string().optional(),
  lineTemplate: z.string().optional(),
  multiple: z.boolean(),
  freeTextFirst: z.boolean().optional(),
  options: z.array(optionSchema).optional(),
  subFields: z
    .array(z.object({ id: z.string().min(1), label: z.string(), lineTemplate: z.string() }))
    .optional(),
})
export type Dimension = z.infer<typeof dimensionSchema>

export const articleContextFileSchema = z.object({
  schemaVersion: z.literal(1),
  label: z.string(),
  help: z.string().optional(),
  dimensions: z.array(dimensionSchema),
})

export const blogTypeSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  shortDescription: z.string(),
  description: z.string(),
  useWhen: z.string(),
  warning: z.string().optional(),
  exampleTopics: z.array(z.string()),
  structure: z.array(z.object({ part: z.string(), guidance: z.array(z.string()) })).min(1),
  checklist: z.array(z.string()).optional(),
  preparation: z
    .object({ label: z.string(), help: z.string(), questions: z.array(z.string()) })
    .optional(),
  craft: z.array(z.string()).optional(),
  sources: z.array(z.object({ name: z.string(), url: z.string() })).optional(),
})
export type BlogType = z.infer<typeof blogTypeSchema>

export const blogTypesFileSchema = z.object({
  schemaVersion: z.literal(1),
  label: z.string(),
  help: z.string().optional(),
  options: z.array(blogTypeSchema),
})

export const fromConfigSchema = z.enum([
  'audience',
  'goals',
  'blogTypeStructure',
  'blogTypePreparation',
  'blogTypeChecklist',
])
export type FromConfig = z.infer<typeof fromConfigSchema>

export const phaseSectionSchema = z.object({
  key: z.string().min(1),
  label: z.string(),
  prefix: z.string(),
  /** Used instead of `prefix` when a `fromConfig: 'goals'` section has more than one line. */
  prefixPlural: z.string().optional(),
  /** Absent on injected (`fromConfig`) sections, which have no options to pick. */
  multiple: z.boolean().optional(),
  options: z.array(optionSchema).optional(),
  fromConfig: fromConfigSchema.optional(),
  requires: keys.optional(),
  /** An injected section the author can switch off. */
  optional: z.boolean().optional(),
  // Only `true` is implemented: PhaseState records the sections switched *off*.
  defaultOn: z.literal(true).optional(),
  help: z.string().optional(),
})
export type PhaseSection = z.infer<typeof phaseSectionSchema>

export const presetFileSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  sections: z.record(z.string(), z.array(z.string())),
  isShippedDefault: z.boolean().optional(),
})

export const phaseFileSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: z.string().min(1),
    order: z.number().int(),
    title: z.string().min(1),
    purpose: z.string(),
    attachmentHint: z.string(),
    needsDraft: z.boolean(),
    preamble: z.string().optional(),
    sections: z.array(phaseSectionSchema).min(1),
    presets: z.array(presetFileSchema).min(1),
  })
  .superRefine((phase, ctx) => {
    // A guardrail, not prose (knowhow/README): a preset naming an option the
    // phase does not have would silently select nothing.
    const valid = new Map(phase.sections.map((s) => [s.key, new Set(s.options?.map((o) => o.id))]))
    for (const preset of phase.presets) {
      for (const [key, ids] of Object.entries(preset.sections)) {
        const known = valid.get(key)
        for (const id of ids) {
          if (!known?.has(id)) {
            ctx.addIssue({
              code: 'custom',
              message: `preset '${preset.id}' references unknown option '${id}' in section '${key}'`,
            })
          }
        }
      }
    }
    if (phase.presets.filter((p) => p.isShippedDefault).length !== 1) {
      ctx.addIssue({ code: 'custom', message: 'expected exactly one preset with isShippedDefault' })
    }
  })
export type PhaseFile = z.infer<typeof phaseFileSchema>
