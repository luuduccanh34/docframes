import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { renderMdx } from "@docframes/content"
import { message, t } from "@docframes/i18n"
import { Notebook } from "@docframes/notebook"
import { leafOf, refsOf } from "@docframes/notebook/validate"
import { mdxComponents } from "@/components/mdx"
import { content, toLocale } from "@/lib/site"
import { journeys } from "@/visuals/journeys"
import { notebooks } from "@/visuals/notebooks"
import { visuals } from "@/visuals"

type Params = {
  params: Promise<{ locale: string; id: string; path?: string[] }>
  searchParams: Promise<{ page?: string; from?: string }>
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale: raw, id, path } = await params
  const locale = toLocale(raw)
  const notebook = notebooks[id]
  if (!notebook) return {}
  const name = message(locale, "notebookName", { title: t(notebook.title, locale) })
  const chapter = notebook.chapters.find((c) => c.id === path?.[0])
  const slug = chapter?.pages?.find((x) => leafOf(x) === path?.[1])
  const page = slug ? (await content.getPage(locale, slug))?.frontmatter : undefined
  const about = chapter?.summary ?? notebook.cover.question
  return { title: { absolute: chapter ? `${page?.title ?? t(chapter.title, locale)} · ${name}` : name }, description: page?.description ?? (about && t(about, locale)) }
}

/** A 3D notebook, full screen over the site shell. Every chapter has its own address; moving between them happens in the browser. */
export default async function Page({ params, searchParams }: Params) {
  const { locale: raw, id, path = [] } = await params
  const locale = toLocale(raw)
  const notebook = notebooks[id]
  if (!notebook || (path[0] && path[0] !== "contents" && !notebook.chapters.some((c) => c.id === path[0]))) notFound()
  const { page, from } = await searchParams
  // only a path inside this site
  const home = from && /^[\w-]+(\/[\w-]+)*$/.test(from) ? from : ""

  // only what this notebook opens goes to the browser
  const refs = refsOf(notebook)
  const opened = Object.fromEntries(refs.journeys.map((x) => [x, journeys[x]!]))
  const versions = Object.fromEntries(refs.changes.map((x) => [x, { changes: visuals.changes[x]!, diagram: visuals.diagrams[visuals.changes[x]!.diagram]! }]))
  // a diagram, plus the diagrams it drills down into
  const shown = new Set<string>()
  const add = (x: string) => {
    const d = visuals.diagrams[x]
    if (!d || shown.has(x)) return
    shown.add(x)
    d.nodes.forEach((n) => n.drilldown && add(n.drilldown))
  }
  refs.diagrams.forEach(add)
  const diagrams = Object.fromEntries([...shown].map((x) => [x, visuals.diagrams[x]!]))
  const pages = Object.fromEntries(
    await Promise.all(
      refs.pages.map(async (slug) => {
        const page = await content.getPage(locale, slug)
        if (!page) throw new Error(`Notebook "${id}" holds the page "${slug}", but content/ has no such page.`)
        const { title, description } = page.frontmatter
        return [slug, { title, description, body: await renderMdx(page.body, mdxComponents) }] as const
      }),
    ),
  )
  return (
    <main id="main">
      <Notebook
        notebook={notebook}
        base={`/${locale}/notebook/${id}`}
        path={`/${path.join("/")}${page ? `?page=${page}` : ""}`}
        home={`/${locale}/${home}`}
        journeys={opened}
        versions={versions}
        diagrams={diagrams}
        pages={pages}
      />
    </main>
  )
}
