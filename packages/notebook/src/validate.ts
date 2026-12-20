import { DocframesValidationError } from "@docframes/diagram/schema"
import { closest, fromZod, type Issue } from "@docframes/diagram/validate"
import type { Localized } from "@docframes/i18n"
import { journeysOf, leafOf } from "./pages"
import { notebookSchema, type Block, type Chapter, type Drawing, type Figure, type Notebook, type NotebookInput, type StoryPage } from "./schema"

const texts = (value: Localized): string[] => (typeof value === "string" ? [value] : [value.vi, value.en])
const words = (value: Localized) => Math.max(...texts(value).map((x) => x.replace(/[`*]/g, "").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length))

export { addressOf, journeyAddress, journeysOf, leafOf } from "./pages"

/** Typed helper for `*.notebook.ts` files. */
export function defineNotebook(input: NotebookInput): Notebook {
  const target = `notebook "${(input as { id?: string }).id ?? "?"}"`
  const parsed = notebookSchema.safeParse(input)
  if (!parsed.success) throw new DocframesValidationError(target, fromZod(parsed.error, input))
  const issues = checkNotebook(parsed.data)
  if (issues.length) throw new DocframesValidationError(target, issues)
  return parsed.data
}

/** The list a site exports from src/visuals/notebooks.ts. */
export function defineNotebooks(notebooks: readonly Notebook[]): Record<string, Notebook> {
  const out: Record<string, Notebook> = {}
  for (const notebook of notebooks) {
    if (out[notebook.id]) throw new DocframesValidationError(`notebook "${notebook.id}"`, [{ path: "id", message: "Two notebooks share this id." }])
    out[notebook.id] = notebook
  }
  return out
}

/** Ids of other data files this notebook opens. A site passes only these to the page. */
export function refsOf(notebook: Notebook): { journeys: string[]; changes: string[]; pages: string[]; diagrams: string[] } {
  return {
    diagrams: notebook.chapters.flatMap((c) => c.blocks.flatMap((b) => (typeof b === "object" && "diagram" in b ? b.diagram : []))),
    pages: notebook.chapters.flatMap((c) => c.pages ?? []),
    journeys: notebook.chapters.flatMap(journeysOf),
    changes: notebook.chapters.flatMap((c) => c.blocks.flatMap((b) => (typeof b === "object" && "versions" in b ? b.versions : []))),
  }
}

const LIMITS = { chapters: 10, layers: [3, 5], perLayer: 4, names: 10, links: 5, story: [8, 15], say: 35, summary: [25, 45], between: 80 } as const
const has = <K extends string>(b: Block, key: K): b is Extract<Block, Record<K, unknown>> => typeof b === "object" && key in b
const figures = (c: Chapter): { figure: Figure; path: string }[] => c.blocks.flatMap((b, i) => (has(b, "figure") ? { figure: b.figure, path: `blocks[${i}].figure` } : []))

/** Errors: the book would be incomplete, broken, or say something false. */
export function checkNotebook(notebook: Notebook, known?: { journeys: readonly string[]; changes: readonly string[]; pages?: readonly string[]; diagrams?: readonly string[] }): Issue[] {
  const { chapters, drawings } = notebook
  const issues: Issue[] = []
  const bad = (path: string, message: string, hint?: string) => void issues.push({ path, message, hint })
  const need = (path: string, id: string, ids: readonly string[], what: string) => {
    if (ids.includes(id)) return true
    const guess = closest(id, ids)
    bad(path, `Unknown ${what} "${id}".`, `${guess ? `Did you mean "${guess}"? ` : ""}Valid: ${ids.join(", ") || "none"}.`)
    return false
  }

  // ---- the book as a whole
  const ids = chapters.map((c) => c.id)
  if (ids.length > LIMITS.chapters) bad("chapters", `${ids.length} chapters; a notebook has at most ${LIMITS.chapters}.`, "Split it into two notebooks.")
  for (const part of ["intro", "overview", "architecture"] as const) if (!chapters.some((c) => c.part === part)) bad("chapters", `Missing the "${part}" chapter.`, "Cover, contents, intro, overview and architecture are always there.")
  const slugs = chapters.flatMap((c) => c.pages ?? [])
  chapters.forEach((chapter, i) => {
    const path = `chapters[${i}]`
    if (ids.indexOf(chapter.id) !== i) bad(`${path}.id`, `Duplicate id "${chapter.id}".`)
    if (chapter.id === "contents") bad(`${path}.id`, '"contents" is the address of the contents page.', "Use another id.")
    if (chapter.part !== "deeper" && chapters.findIndex((c) => c.part === chapter.part) !== i) bad(`${path}.part`, `Two chapters are "${chapter.part}".`, 'Use part "deeper" for extra chapters.')
    if (chapter.part === "intro" && i) bad(`${path}.part`, "The intro is not the first chapter.", "It explains how to read the book. The other chapters may come in the order that suits the topic.")
    if (chapter.before && need(`${path}.before`, chapter.before, ids, "chapter") && ids.indexOf(chapter.before) >= i) bad(`${path}.before`, `"${chapter.before}" does not come before this chapter.`)

    const leaves = (chapter.pages ?? []).map(leafOf)
    chapter.pages?.forEach((slug, j) => {
      const at = `${path}.pages[${j}]`
      if (known?.pages) need(at, slug, known.pages, "page")
      if (slugs.indexOf(slug) !== slugs.lastIndexOf(slug)) bad(at, `"${slug}" is in the book twice.`, "Give it one place, and link to it from the other.")
      else if (leaves.indexOf(leaves[j]!) !== j) bad(at, `Two pages of this chapter are called "${leaves[j]}".`, "The last part of the slug is the page's address. Rename one, or move it to another chapter.")
      if (journeysOf(chapter).includes(leaves[j]!)) bad(at, `"${leaves[j]}" is also a journey of this chapter.`, "They would share an address. Rename one.")
      if (leaves[j] === "story" || leaves[j] === "journey") bad(at, `"${leaves[j]}" is the address of the chapter's own ${leaves[j]}.`, "Rename the page.")
    })

    if (chapter.story && chapter.part !== "overview") bad(`${path}.story`, "Only the overview can be read as a story.")
    const own = journeysOf(chapter)
    if (own.length && chapter.part !== "data-flow") bad(`${path}.${chapter.journey ? "journey" : "journeys"}`, "Only the data flow chapter holds 3D journeys.", "Other chapters open them with { flows: [{ journey, title, text }] }.")
    if (known) own.forEach((id) => need(`${path}.${id === chapter.journey ? "journey" : "journeys"}`, id, known.journeys, "journey"))
    own.forEach((id, k) => own.indexOf(id) !== k && bad(`${path}.journeys`, `"${id}" is listed twice.`))
    const cards = chapter.blocks.flatMap((b) => (has(b, "flows") ? b.flows.map((f) => f.journey) : []))
    for (const id of chapter.journeys ?? []) if (!cards.includes(id)) bad(`${path}.blocks`, `Nothing on the page opens the journey "${id}".`, "Add { flows: [{ journey, title, text }] }.")
    if (chapter.journey && !chapter.blocks.some((b) => has(b, "hero"))) bad(`${path}.blocks`, "Nothing on the page opens the journey.", "Add { hero: \"who it is, and what to do\" }.")
    if (!chapter.journey && chapter.blocks.some((b) => has(b, "hero"))) bad(`${path}.blocks`, "{ hero } opens the 3D journey, but the chapter has none.", "Set journey to the id of a *.journey.ts file, or drop the block.")
    if (chapter.part === "data-flow" && !own.length && !figures(chapter).some(({ figure }) => figure.how === "steps" || figure.how === "run")) bad(path, "The data flow shows no data moving.", 'Set journey, or add a figure with how: "steps" or "run".')
    if (chapter.part === "architecture" && !chapter.blocks.some((b) => has(b, "drawing") || has(b, "diagram"))) bad(`${path}.blocks`, "The architecture chapter has no drawing.", 'Add { drawing: "<id>" } and describe it in drawings, or show a site diagram with { diagram: "<id>" }.')
    if (chapter.part === "intro") {
      for (const [key, hint] of [["answers", "2 to 5 questions the reader can answer afterwards."], ["figure", "A figure to try at once, so the reader learns how to operate the book."], ["claims", "{ claims: true } explains the trust labels."], ["ways", "Two routes: from the start, and the ten-minute one."]] as const)
        if (!chapter.blocks.some((b) => has(b, key))) bad(`${path}.blocks`, `The intro has no { ${key} }.`, hint)
    }

    chapter.blocks.forEach((b, j) => {
      const at = `${path}.blocks[${j}]`
      if (has(b, "drawing")) need(`${at}.drawing`, b.drawing, drawings.map((d) => d.id), "drawing")
      if (has(b, "versions") && known) need(`${at}.versions`, b.versions, known.changes, "changes file")
      if (has(b, "diagram") && known?.diagrams) need(`${at}.diagram`, b.diagram, known.diagrams, "diagram")
      if (has(b, "flows")) b.flows.forEach((f, k) => need(`${at}.flows[${k}].journey`, f.journey, chapters.flatMap(journeysOf), "journey of this book"))
      if (has(b, "ways")) b.ways.forEach((w, k) => need(`${at}.ways[${k}].to`, w.to, chapters.flatMap((c) => [c.id, ...(c.story ? [`${c.id}/story`] : []), ...(c.pages ?? []).map((x) => `${c.id}/${leafOf(x)}`)]), "page"))
      const tables = has(b, "table") ? [b.table] : has(b, "more") ? b.more.blocks.flatMap((x) => (typeof x === "object" && "table" in x ? x.table : [])) : []
      for (const table of tables) {
        if (table.rows.some((r) => r.length !== table.columns.length + 1)) bad(`${at}.table`, "A row does not match the columns.", "Each row is its name, then one cell per column.")
        if (table.claims && table.claims.length !== table.columns.length) bad(`${at}.table.claims`, "Give one claim per column.")
      }
    })
    for (const { figure, path: at } of figures(chapter)) checkFigure(figure, `${path}.${at}`, bad, need)
    if (chapter.story) checkStory(chapter.story, `${path}.story`, notebook, bad)
  })

  // ---- drawings
  const names = drawings.map((d) => d.id)
  names.forEach((id, i) => names.indexOf(id) !== i && bad(`drawings[${i}].id`, `Duplicate id "${id}".`))
  drawings.forEach((d, i) => checkDrawing(d, `drawings[${i}]`, names, bad, need))
  const inside = (d: Drawing) => d.layers.flatMap((l) => l.parts.flatMap((p) => p.inside ?? []))
  const roots = chapters.flatMap((c) => c.blocks.flatMap((b) => (has(b, "drawing") ? b.drawing : [])))
  const second = drawings.filter((d) => roots.includes(d.id)).flatMap(inside)
  drawings.forEach((d, i) => {
    if (!roots.includes(d.id) && !second.includes(d.id)) bad(`drawings[${i}]`, `Nothing opens the drawing "${d.id}".`, "Use it in a chapter, or as `inside` of a part. Two levels at most.")
    if (second.includes(d.id) && inside(d).length) bad(`drawings[${i}]`, `"${d.id}" opens a third level.`, "A drawing goes two levels deep at most.")
  })
  return issues
}

type Bad = (path: string, message: string, hint?: string) => void
type Need = (path: string, id: string, ids: readonly string[], what: string) => boolean

function checkFigure(figure: Figure, path: string, bad: Bad, need: Need) {
  if (figure.how === "guess") {
    if (figure.answer >= figure.options.length) bad(`${path}.answer`, `There is no option ${figure.answer}.`, "Options count from 0.")
    return
  }
  const things = figure.picture.things.flatMap((x) => x.id ?? [])
  things.forEach((id, i) => things.indexOf(id) !== i && bad(`${path}.picture`, `Two things are called "${id}".`))
  if (figure.start >= figure.states.length) bad(`${path}.start`, `There is no state ${figure.start}.`, "States count from 0.")
  figure.states.forEach((s, i) => {
    for (const id of Object.keys(s.put)) need(`${path}.states[${i}].put`, id, things, "thing")
    if (figure.how === "touch" && !s.on) bad(`${path}.states[${i}]`, "Which thing opens this state?", "Set on to the id of a thing in the picture.")
    if (figure.how !== "touch" && s.on) bad(`${path}.states[${i}].on`, 'Only how: "touch" uses on.')
    if (s.on) need(`${path}.states[${i}].on`, s.on, things, "thing")
  })
}

/** Everything a story page says or shows as text, except the new names on the last page. */
const spoken = (page: StoryPage) => [page.say, page.alt, ...page.scene.flatMap((p) => ("lines" in p ? p.lines : "name" in p && p.name ? [p.name] : []))].flatMap(texts)
function checkStory(story: StoryPage[], path: string, notebook: Notebook, bad: Bad) {
  const [min, max] = LIMITS.story
  if (story.length < min || story.length > max) bad(path, `The story has ${story.length} page(s).`, `Keep it between ${min} and ${max}.`)
  const last = story.at(-1)
  if (!last) return
  if (!last.rename) bad(`${path}[${story.length - 1}]`, "The last page does not give things their real names.", "Add rename: [{ old, real }].")
  const terms = [notebook.title, ...(last.rename ?? []).map((r) => r.real)].flatMap(texts)
  story.slice(0, -1).forEach((page, i) => {
    if (page.rename || page.breaks) bad(`${path}[${i}]`, "Real names come on the last page only.")
    for (const term of new Set(terms)) {
      const found = new RegExp(`(?<![\\p{L}\\p{N}])${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu")
      if (spoken(page).some((x) => found.test(x))) bad(`${path}[${i}]`, `"${term}" is used before the last page introduces it.`, "Say it in everyday words.")
    }
  })
}

function checkDrawing(d: Drawing, path: string, drawings: string[], bad: Bad, need: Need) {
  const parts = d.layers.flatMap((l) => l.parts)
  const ids = parts.map((p) => p.id)
  const [min, max] = LIMITS.layers
  if (d.layers.length < min || d.layers.length > max) bad(`${path}.layers`, `${d.layers.length} layer(s).`, `Keep it between ${min} and ${max}.`)
  if (parts.length > LIMITS.names) bad(path, `${parts.length} names at once; ${LIMITS.names} is the most a reader can take in.`, "Move some into a second drawing with `inside`.")
  if (d.links.length > LIMITS.links) bad(`${path}.links`, `${d.links.length} links; at most ${LIMITS.links}.`, "Keep who talks to whom. The order of things belongs to the data flow.")
  ids.forEach((id, i) => ids.indexOf(id) !== i && bad(path, `Duplicate part "${id}".`))
  d.layers.forEach((layer, i) => {
    if (layer.parts.length > LIMITS.perLayer) bad(`${path}.layers[${i}]`, `${layer.parts.length} parts on one layer; at most ${LIMITS.perLayer}.`)
    layer.parts.forEach((p, j) => p.inside && need(`${path}.layers[${i}].parts[${j}].inside`, p.inside, drawings, "drawing"))
  })
  d.links.forEach((l, i) => (need(`${path}.links[${i}].from`, l.from, ids, "part"), need(`${path}.links[${i}].to`, l.to, ids, "part")))
  if (d.start) need(`${path}.start`, d.start, ids, "part")
}

const wordsIn = (b: Block): number => {
  if (typeof b === "string" || "vi" in b) return words(b)
  if ("lead" in b) return words(b.lead)
  if ("h" in b) return words(b.h)
  if ("muted" in b) return words(b.muted)
  if ("list" in b) return b.list.reduce((n, x) => n + words(x), 0)
  if ("columns" in b) return b.columns.reduce((n, c) => n + words(c.title) + c.items.reduce((m, x) => m + words(x), 0), 0)
  return 0
}
const isFigure = (b: Block) => has(b, "figure") || has(b, "drawing") || has(b, "diagram") || has(b, "versions") || has(b, "hero") || has(b, "flows")

/** Warnings: it works, but it is heavier than a notebook should be, or a number lacks its source. */
export function adviseNotebook(notebook: Notebook): Issue[] {
  const notes: Issue[] = []
  const say = (path: string, message: string, hint?: string) => void notes.push({ path, message, hint })
  const source = (path: string, x: { claim?: string; sources?: unknown }) => {
    if ((x.claim === "measured" || x.claim === "release-notes") && !x.sources) say(path, `"${x.claim}" has no source.`, "Add sources: [{ label, href? }]. Never invent one.")
  }
  notebook.chapters.forEach((chapter, i) => {
    const path = `chapters[${i}]`
    const [min, max] = LIMITS.summary
    const n = words(chapter.summary)
    if (n < min || n > max) say(`${path}.summary`, `The summary has ${n} words.`, `Keep it between ${min} and ${max}.`)
    const at = chapter.blocks.flatMap((b, j) => (isFigure(b) ? [j] : []))
    if (!at.length && !chapter.pages) say(`${path}.blocks`, "Nothing on this page can be operated.", "Every page has at least one figure.")
    let last = 0
    for (const j of at) {
      const between = chapter.blocks.slice(last, j).reduce((sum, b) => sum + wordsIn(b), 0)
      if (between > LIMITS.between) say(`${path}.blocks[${j}]`, `${between} words before this figure.`, `At most ${LIMITS.between}: let the reader do something sooner, or move text into { more }.`)
      last = j + 1
    }
    const tables = chapter.blocks.flatMap((b, j) => (has(b, "table") ? [j] : []))
    if (tables.length > 1) say(`${path}.blocks`, `${tables.length} tables on one page.`, "Keep one.")
    if (tables[0] === 0) say(`${path}.blocks[0]`, "The page opens with a table.", "Start with one to three sentences.")
    for (const { figure, path: p } of figures(chapter)) source(`${path}.${p}`, figure)
    chapter.blocks.forEach((b, j) => {
      if (has(b, "muted")) source(`${path}.blocks[${j}]`, b)
      if (has(b, "table")) for (const claim of b.table.claims ?? []) source(`${path}.blocks[${j}].table`, { claim, sources: b.table.sources })
    })
    chapter.story?.forEach((page, j) => words(page.say) > LIMITS.say && say(`${path}.story[${j}].say`, `${words(page.say)} words on one story page.`, `At most ${LIMITS.say}.`))
  })
  return notes
}
