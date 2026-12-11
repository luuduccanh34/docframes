import matter from "gray-matter"
import { z } from "zod"

/**
 * A topic teaches one technology in a fixed order, so a reader knows why before how:
 * what it is → the problem → how the system works → what happens to the data → everyday example → versions.
 */
export const PARTS = ["what", "problem", "system-flow", "data-flow", "example", "versions"] as const
export type Part = (typeof PARTS)[number]

/** "spark/index.mdx" → "spark", "index" → "" (the home page) */
export const slugOf = (file: string) => file.replace(/\.mdx$/, "").replace(/(^|\/)index$/, "")

const slugs = z.array(z.string().transform(slugOf)).default([])

export const frontmatterSchema = z
  .object({
    title: z.string().min(1),
    description: z.string().optional(),
    section: z.string(),
    order: z.number().default(100),
    prerequisites: slugs,
    related: slugs,
    draft: z.boolean().default(false),
    /** Topic this page belongs to, e.g. "spark". Goes together with part. */
    topic: z.string().optional(),
    part: z.enum(PARTS).optional(),
  })
  .strict()
  .refine((v) => Boolean(v.topic) === Boolean(v.part), { message: "topic and part go together: set both or neither", path: ["part"] })

export type Frontmatter = z.output<typeof frontmatterSchema>

export type ParsedPage = { ok: true; frontmatter: Frontmatter; body: string } | { ok: false; problems: { path: string; message: string }[] }

export function parsePage(raw: string): ParsedPage {
  let data: unknown
  let content: string
  try {
    ;({ data, content } = matter(raw, {}))
  } catch (error) {
    const reason = error instanceof Error ? error.message.split("\n")[0]! : String(error)
    return { ok: false, problems: [{ path: "yaml", message: `${reason}. Put titles and descriptions that contain ":" in quotes.` }] }
  }
  const parsed = frontmatterSchema.safeParse(data)
  if (parsed.success) return { ok: true, frontmatter: parsed.data, body: content }
  return { ok: false, problems: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }
}

/**
 * MDX drops up to two leading spaces from every line inside a JSX expression, so code passed as
 * code={`...`} loses its indentation (Python then no longer runs). Pad those lines by the same two
 * spaces before compiling. Fenced blocks are left alone: MDX does not touch them.
 */
export function keepIndent(body: string): string {
  return body.replace(/^(```+)[^\n]*\n[\s\S]*?^\1[^\n]*$|=\{`(?:\\[\s\S]|[^`\\])*`\}/gm, (found) => (found.startsWith("```") ? found : found.replace(/\n/g, "\n  ")))
}
