import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { cache } from "react"
import * as runtime from "react/jsx-runtime"
import { evaluate } from "@mdx-js/mdx"
import type { MDXComponents } from "mdx/types"
import GithubSlugger from "github-slugger"
import rehypeSlug from "rehype-slug"
import remarkGfm from "remark-gfm"
import { z } from "zod"
import { LOCALES, message, t, type Locale } from "@docframes/i18n"
import { keepIndent, PARTS, parsePage, slugOf, type Frontmatter } from "./page"

export { PARTS, frontmatterSchema, type Frontmatter, type Part } from "./page"

/**
 * Content layout in a site repo:
 *
 *   content/
 *     meta.json                 sections (order + bilingual titles)
 *     vi/<slug>.mdx             Vietnamese pages
 *     en/<slug>.mdx             English pages (same slugs; missing ones fall back to vi)
 *
 * Diagrams and flows live next to code (e.g. src/visuals/*.diagram.ts) and are referenced
 * from MDX by id: <Diagram id="..."/>, <StepPlayer flow="..."/>.
 */

const metaSchema = z
  .object({
    title: z.union([z.string(), z.object({ vi: z.string(), en: z.string() })]),
    sections: z.array(
      z.object({ id: z.string(), title: z.union([z.string(), z.object({ vi: z.string(), en: z.string() })]) }).strict(),
    ),
  })
  .strict()

export type Heading = { depth: 2 | 3; text: string; id: string }

export type Page = {
  slug: string
  locale: Locale
  /** True when this locale had no file and the default locale's page is used. */
  fallback: boolean
  frontmatter: Frontmatter
  body: string
  headings: Heading[]
}

export type NavSection = { id: string; title: string; pages: { slug: string; title: string }[] }

/** One stop on a topic's learning path. */
export type TopicStop = { part: string; label: string; title: string; slug: string; current: boolean }

export type SearchEntry = {
  slug: string
  title: string
  section: string
  description?: string
  headings: { id: string; text: string }[]
}

async function listMdx(dir: string): Promise<string[]> {
  try {
    const entries = await readdir(dir, { recursive: true })
    return entries.filter((f) => f.endsWith(".mdx")).map((f) => f.split(path.sep).join("/"))
  } catch {
    return []
  }
}

function extractHeadings(body: string): Heading[] {
  const slugger = new GithubSlugger()
  const headings: Heading[] = []
  let inFence = false
  for (const line of body.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence
    if (inFence) continue
    const match = /^(#{2,3})\s+(.+?)\s*#*$/.exec(line)
    if (!match) continue
    const text = match[2]!.replace(/`([^`]+)`/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1")
    headings.push({ depth: match[1]!.length as 2 | 3, text, id: slugger.slug(text) })
  }
  return headings
}

export function createContentSource(options: { root: string; defaultLocale?: Locale }) {
  const root = path.resolve(options.root)
  const defaultLocale = options.defaultLocale ?? "vi"

  const loadLocale = cache(async (locale: Locale): Promise<Map<string, Page>> => {
    const pages = new Map<string, Page>()
    const files = await listMdx(path.join(root, locale))
    for (const file of files) {
      const raw = await readFile(path.join(root, locale, file), "utf8")
      const parsed = parsePage(raw)
      if (!parsed.ok) {
        throw new Error(
          `Invalid frontmatter in content/${locale}/${file}:\n` +
            parsed.problems.map((i) => `  - ${i.path}: ${i.message}`).join("\n"),
        )
      }
      const { frontmatter, body } = parsed
      if (frontmatter.draft && process.env.NODE_ENV === "production") continue
      const slug = slugOf(file)
      pages.set(slug, { slug, locale, fallback: false, frontmatter, body, headings: extractHeadings(body) })
    }
    return pages
  })

  const loadMeta = cache(async () => {
    const raw = await readFile(path.join(root, "meta.json"), "utf8").catch(() => '{"title":"Docs","sections":[]}')
    return metaSchema.parse(JSON.parse(raw))
  })

  async function getPages(locale: Locale): Promise<Page[]> {
    const own = await loadLocale(locale)
    if (locale === defaultLocale) return [...own.values()]
    const base = await loadLocale(defaultLocale)
    const merged = new Map(own)
    for (const [slug, page] of base) if (!merged.has(slug)) merged.set(slug, { ...page, locale, fallback: true })
    return [...merged.values()]
  }

  async function getPage(locale: Locale, slug: string): Promise<Page | undefined> {
    return (await getPages(locale)).find((p) => p.slug === slug)
  }

  async function getNav(locale: Locale): Promise<NavSection[]> {
    const [pages, meta] = await Promise.all([getPages(locale), loadMeta()])
    const known = meta.sections.map((s) => s.id)
    const extra = [...new Set(pages.map((p) => p.frontmatter.section))].filter((s) => !known.includes(s))
    return [...meta.sections.map((s) => ({ id: s.id, title: t(s.title, locale) })), ...extra.map((id) => ({ id, title: id }))]
      .map((section) => ({
        ...section,
        pages: pages
          .filter((p) => p.frontmatter.section === section.id)
          .sort((a, b) => a.frontmatter.order - b.frontmatter.order || a.slug.localeCompare(b.slug))
          .map((p) => ({ slug: p.slug, title: p.frontmatter.title })),
      }))
      .filter((s) => s.pages.length)
  }

  /** Previous/next pages in nav order. */
  async function getNeighbours(locale: Locale, slug: string) {
    const flat = (await getNav(locale)).flatMap((s) => s.pages)
    const i = flat.findIndex((p) => p.slug === slug)
    return { prev: i > 0 ? flat[i - 1] : undefined, next: i >= 0 ? flat[i + 1] : undefined }
  }

  async function getRelated(locale: Locale, slug: string) {
    const pages = await getPages(locale)
    const page = pages.find((p) => p.slug === slug)
    if (!page) return { prerequisites: [], related: [] }
    const pick = (slugs: string[]) =>
      slugs
        .map((s) => pages.find((p) => p.slug === s))
        .filter((p): p is Page => Boolean(p))
        .map((p) => ({ slug: p.slug, title: p.frontmatter.title, description: p.frontmatter.description }))
    // Pages that list this one as related also count, so links work both ways.
    const backlinks = pages.filter((p) => p.frontmatter.related.includes(slug)).map((p) => p.slug)
    return {
      prerequisites: pick(page.frontmatter.prerequisites),
      related: pick([...new Set([...page.frontmatter.related, ...backlinks])].filter((s) => s !== slug)),
    }
  }

  /** The learning path of the topic this page belongs to, in teaching order. Empty for other pages. */
  async function getTopic(locale: Locale, slug: string): Promise<TopicStop[]> {
    const pages = await getPages(locale)
    const topic = pages.find((p) => p.slug === slug)?.frontmatter.topic
    if (!topic) return []
    return PARTS.flatMap((part) =>
      pages
        .filter((p) => p.frontmatter.topic === topic && p.frontmatter.part === part)
        .map((p) => ({ part, label: message(locale, `part_${part}`), title: p.frontmatter.title, slug: p.slug, current: p.slug === slug })),
    )
  }

  async function getSearchIndex(locale: Locale): Promise<SearchEntry[]> {
    const [pages, nav] = await Promise.all([getPages(locale), getNav(locale)])
    const sectionTitle = (id: string) => nav.find((s) => s.id === id)?.title ?? id
    return pages.map((p) => ({
      slug: p.slug,
      title: p.frontmatter.title,
      section: sectionTitle(p.frontmatter.section),
      description: p.frontmatter.description,
      headings: p.headings.map((h) => ({ id: h.id, text: h.text })),
    }))
  }

  async function getMeta(locale: Locale) {
    const meta = await loadMeta()
    return { title: t(meta.title, locale) }
  }

  return { getPages, getPage, getNav, getNeighbours, getRelated, getTopic, getSearchIndex, getMeta, locales: LOCALES }
}

export type ContentSource = ReturnType<typeof createContentSource>

/** Compile MDX to a React element on the server. `components` are what MDX tags resolve to. */
export async function renderMdx(body: string, components: MDXComponents) {
  const { default: Content } = await evaluate(keepIndent(body), {
    ...runtime,
    remarkPlugins: [remarkGfm],
    rehypePlugins: [rehypeSlug],
  })
  return Content({ components })
}
