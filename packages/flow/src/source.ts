import { z } from "zod"
import { localizedSchema } from "@docframes/diagram/schema"

/** Where a statement comes from: a document section, a lab script, a release note. */
export const sourceSchema = z
  .object({
    label: localizedSchema,
    /** Web address. Omit for files in the repo and name them in the label. */
    href: z
      .string()
      .regex(/^https?:\/\//, "href starts with http:// or https://")
      .optional(),
  })
  .strict()

export type Source = z.output<typeof sourceSchema>
