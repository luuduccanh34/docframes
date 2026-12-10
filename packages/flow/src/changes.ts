import { z } from "zod"
import { CLAIM_LEVELS } from "@docframes/tokens"
import { idSchema, localizedSchema } from "@docframes/diagram/schema"
import { sourceSchema } from "./source"

/**
 * Docframes Changes, version 1: a technology's releases and what each one changed, pinned to a diagram.
 * Every change answers: which problem did this step of the system have, and what fixed it?
 */

export const CHANGE_TYPES = ["new", "improved", "default", "removed"] as const

export const releaseSchema = z
  .object({
    version: z.string().min(1),
    date: z
      .string()
      .regex(/^\d{4}(-\d{2}(-\d{2})?)?$/, "dates are YYYY, YYYY-MM or YYYY-MM-DD")
      .optional(),
    /** One line: what this release is about, or its support status. */
    summary: localizedSchema.optional(),
    source: sourceSchema.optional(),
  })
  .strict()

export const changeSchema = z
  .object({
    id: idSchema,
    title: localizedSchema,
    /** What the first milestone is. new: did not exist. improved: same job, better. default: an existing option became the default. removed: gone. */
    type: z.enum(CHANGE_TYPES),
    /** What hurt before this change, at this point of the system. */
    problem: localizedSchema,
    /** What changed and why that helps. */
    solution: localizedSchema,
    /**
     * When it arrived and how it matured, oldest first:
     * [{ version: "3.0" }, { version: "3.2", type: "default", note: "on by default" }].
     * Later milestones are "improved" unless they say otherwise.
     */
    milestones: z
      .array(z.object({ version: z.string(), type: z.enum(CHANGE_TYPES).optional(), note: localizedSchema.optional() }).strict())
      .min(1),
    /** Nodes, groups or edges of the diagram where the change lives. */
    affects: z.array(z.string()).min(1),
    claim: z.enum(CLAIM_LEVELS),
    sources: z.array(sourceSchema).min(1).optional(),
  })
  .strict()

export const changesSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: idSchema,
    title: localizedSchema,
    /** Id of the diagram that shows the system. */
    diagram: idSchema,
    /** Oldest first. */
    releases: z.array(releaseSchema).min(1),
    changes: z.array(changeSchema).min(1),
  })
  .strict()

export type ChangeType = (typeof CHANGE_TYPES)[number]
export type ChangesInput = z.input<typeof changesSchema>
export type Changes = z.output<typeof changesSchema>
export type Change = z.output<typeof changeSchema>

/** What a change meant in one release. */
export function typeIn(change: Change, version: string): ChangeType {
  const i = change.milestones.findIndex((m) => m.version === version)
  return change.milestones[i]?.type ?? (i > 0 ? "improved" : change.type)
}
export type Release = z.output<typeof releaseSchema>
