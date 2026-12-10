import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { message, t } from "@docframes/i18n"
import { Notebook } from "@docframes/notebook"
import { refsOf } from "@docframes/notebook/validate"
import { toLocale } from "@/lib/site"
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
  return { title: { absolute: chapter ? `${t(chapter.title, locale)} · ${name}` : name }, description: t(chapter?.summary ?? notebook.cover.question, locale) }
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
  return (
    <main id="main">
      <Notebook
        notebook={notebook}
        base={`/${locale}/notebook/${id}`}
        path={`/${path.join("/")}${page ? `?page=${page}` : ""}`}
        home={`/${locale}/${home}`}
        journeys={opened}
        versions={versions}
      />
    </main>
  )
}
