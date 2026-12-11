import type { Chapter, Notebook } from "./schema"

/** Content pages inside the book. Free of React and three.js: the server and the CLI use it too. */

/** "flow/shuffle" is the page "shuffle" of its chapter. */
export const leafOf = (slug: string) => slug.slice(slug.lastIndexOf("/") + 1)

/** Where a content page lives behind the notebook's own address: "/steps/shuffle". */
export function addressOf(notebook: Notebook, slug: string): string | undefined {
  const chapter = notebook.chapters.find((c) => c.pages?.includes(slug))
  return chapter && `/${chapter.id}/${leafOf(slug)}`
}

/** Every page to read, in order: a chapter, then the pages it holds. `key` is also what "read" is stored under. */
export type Stop = { i: number; slug?: string; key: string }
export const stopsOf = (notebook: Notebook): Stop[] =>
  notebook.chapters.flatMap((c, i) => [{ i, key: c.id }, ...(c.pages ?? []).map((slug) => ({ i, slug, key: `${c.id}/${leafOf(slug)}` }))])

/** The 3D journeys a chapter holds. */
export const journeysOf = (chapter: Chapter): string[] => [...(chapter.journey ? [chapter.journey] : []), ...(chapter.journeys ?? [])]

/** Where a journey lives behind the notebook's own address: "/data-flow/journey", or "/data-flow/<id>" when the chapter has several. */
export function journeyAddress(notebook: Notebook, id: string): string | undefined {
  const chapter = notebook.chapters.find((c) => journeysOf(c).includes(id))
  return chapter && `/${chapter.id}/${chapter.journey === id ? "journey" : id}`
}
