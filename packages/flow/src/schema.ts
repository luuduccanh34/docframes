import { z } from "zod"
import { CLAIM_LEVELS } from "@docframes/tokens"
import { diagramStateSchema, iconNameSchema, idSchema, localizedSchema } from "@docframes/diagram/schema"
import { stepDataSchema } from "./data"
import { sourceSchema } from "./source"

/**
 * Docframes Flow (lesson) schema, version 1.
 *
 * A flow tells one story over one diagram. Each step declares what the diagram looks like
 * (state) and what the learner reads (label, body, analogy, code lines). Steps are data,
 * not code: no per-lesson scene scripts (lesson from Algo Lab).
 *
 * Narrative arc (recommended): problem → concept → mechanics… → result → optimize → recap.
 */

export const STEP_KINDS = ["problem", "concept", "mechanics", "result", "optimize", "recap"] as const
export const stepKindSchema = z.enum(STEP_KINDS)
export type StepKind = (typeof STEP_KINDS)[number]

export const analogySchema = z
  .object({
    /** One or two sentences mapping the step to everyday life. */
    text: localizedSchema,
    icon: iconNameSchema.optional(),
  })
  .strict()

export const stepSchema = z
  .object({
    label: localizedSchema,
    kind: stepKindSchema,
    /** Short explanation. Separate paragraphs with a blank line. `code` spans with backticks. */
    body: localizedSchema.optional(),
    analogy: analogySchema.optional(),
    state: diagramStateSchema.optional(),
    /** 1-based line numbers of flow.code to focus. */
    lines: z.array(z.number().int().positive()).optional(),
    note: z.object({ title: localizedSchema.optional(), text: localizedSchema }).strict().optional(),
    facts: z.array(z.object({ label: localizedSchema, value: z.string() }).strict()).optional(),
    /** Rows before and after this step's component. Use it whenever data changes shape. */
    data: stepDataSchema.optional(),
    /** How we know this step's numbers. Required in practice as soon as a step shows facts or data. */
    claim: z.enum(CLAIM_LEVELS).optional(),
    sources: z.array(sourceSchema).min(1).optional(),
    /** The same step told with everyday things. Shown when the reader switches view; needs flow.everyday. */
    everyday: z.object({ label: localizedSchema.optional(), body: localizedSchema }).strict().optional(),
    /** Video only: seconds this step stays on screen. Default is estimated from the amount of text. */
    seconds: z.number().min(2).max(60).optional(),
  })
  .strict()

export const flowSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: idSchema,
    title: localizedSchema,
    summary: localizedSchema.optional(),
    /** Id of the diagram this flow animates. */
    diagram: idSchema,
    code: z
      .object({
        lang: z.string().default("text"),
        title: z.string().optional(),
        source: z.string().min(1),
      })
      .strict()
      .optional(),
    /** Turns on the Technical / Everyday switch. */
    everyday: z
      .object({
        /** Everyday names by node, group or edge id. Edges without one lose their label in this view. */
        labels: z.record(z.string(), localizedSchema),
        /** Icons by node id, from the catalog's "life" group. */
        icons: z.record(z.string(), iconNameSchema).optional(),
        /** Last resort: what the comparison still gets wrong. Fix the comparison first. */
        breaks: localizedSchema.optional(),
      })
      .strict()
      .optional(),
    steps: z.array(stepSchema).min(2),
  })
  .strict()

export type FlowInput = z.input<typeof flowSchema>
export type Flow = z.output<typeof flowSchema>
export type Step = z.output<typeof stepSchema>
