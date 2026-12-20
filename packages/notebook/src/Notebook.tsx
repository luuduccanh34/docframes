"use client"

import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react"
import type { JourneyData } from "@docframes/journey"
import { t, type Localized } from "@docframes/i18n"
import { useT } from "@docframes/i18n/react"
import type { Book } from "./book3d"
import { Chapter, Thumb, type Diagrams, type Versions } from "./Chapter"
import type { Chapter as ChapterData, Notebook as NotebookData, StoryPage } from "./schema"
import { addressOf, journeyAddress, journeysOf, leafOf, stopsOf } from "./pages"
import { cssVars, DISPLAY, TAB, toneOf } from "./skin"
import type { Story } from "./story3d"
import "./styles.css"

const Journey = lazy(() => import("@docframes/journey").then((x) => ({ default: x.Journey })))

type View = { at: "cover" } | { at: "contents" } | { at: "page"; i: number; /** A content page of the chapter; left out: the chapter itself. */ slug?: string } | { at: "story"; i: number; n: number } | { at: "journey"; i: number; id: string }
/** Which chapter a view belongs to; -1 is the contents, -2 the cover. */
const place = (v: View) => ("i" in v ? v.i : v.at === "contents" ? -1 : -2)

/** `rest` is the address behind the notebook's own: "", "/contents", "/overview/story?page=3". */
function parse(chapters: ChapterData[], rest: string): View {
  const [path = "", search = ""] = rest.split("?")
  const [a, b] = path.split("/").filter(Boolean)
  if (a === "contents") return { at: "contents" }
  const i = chapters.findIndex((c) => c.id === a)
  const chapter = chapters[i]
  if (!chapter) return { at: "cover" }
  if (b === "story" && chapter.story) return { at: "story", i, n: Math.min(chapter.story.length, Math.max(1, Number(new URLSearchParams(search).get("page")) || 1)) - 1 }
  // "/data-flow/journey" keeps working when a chapter grows from one journey to several
  const id = b === "journey" ? journeysOf(chapter)[0] : journeysOf(chapter).find((x) => x === b)
  if (id) return { at: "journey", i, id }
  return { at: "page", i, slug: chapter.pages?.find((x) => leafOf(x) === b) }
}
const same = (a: View, b: View) => JSON.stringify(a) === JSON.stringify(b)

/** A page of the site's content folder, already rendered. */
export type ContentPage = { title: string; description?: string; body: ReactNode }
type Pages = Record<string, ContentPage>

type Marks = { last?: string; read: string[] }
type Change = (m: Marks) => Marks
function load(key: string): Marks {
  try {
    return { read: [], ...(JSON.parse(localStorage.getItem(key) ?? "{}") as Partial<Marks>) }
  } catch {
    return { read: [] }
  }
}

type Props = {
  notebook: NotebookData
  /** Address of the notebook, without a slash at the end: "/vi/notebook/spark". */
  base: string
  /** What the reader opened, behind `base`: "/overview". */
  path?: string
  /** Where "back to the lesson" leads. */
  home?: string
  journeys?: Record<string, JourneyData>
  versions?: Versions
  /** By id: every diagram that `{ diagram }` blocks show. */
  diagrams?: Diagrams
  /** By slug: every page that `chapters[].pages` names, plus the pages its diagrams' nodes open as docs. */
  pages?: Pages
}

/** A whole doc set as one book. The 3D book shows up between pages; what is read is plain HTML. */
export function Notebook({ notebook, base, path = "", home, journeys = {}, versions = {}, diagrams = {}, pages = {} }: Props) {
  const { tr, m, locale } = useT()
  const { chapters, cover, hero } = notebook
  const name = m("notebookName", { title: tr(notebook.title) })
  const [view, setView] = useState<View>(() => parse(chapters, path))
  const [moving, setMoving] = useState(false)
  const [marks, setMarks] = useState<Marks>({ read: [] })
  const [spread, setSpread] = useState<CSSProperties>({})
  /** No WebGL: pages, contents and story still work, as flat pages. */
  const [flat, setFlat] = useState(false)
  const [ready, setReady] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const book = useRef<Book | null>(null)
  const pop = useRef<Story | null>(null)
  const now = useRef(view)
  const queue = useRef(Promise.resolve())
  const focusNext = useRef(false)
  /** The page a journey was opened from; leaving the journey leads back there. */
  const from = useRef<string | null>(null)
  const key = `docframes-notebook-${notebook.id}`

  const pages3d = useMemo(() => chapters.map((c) => ({ title: t(c.title, locale), color: TAB[c.part] })), [chapters, locale])
  const mark = useCallback((change: Change) => setMarks((was) => {
    const next = change(was)
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      /* private mode: marks last as long as the page */
    }
    return next
  }), [key])
  useEffect(() => setMarks((was) => ({ ...load(key), ...(was.last ? { last: was.last } : {}) })), [key])

  // ---- moving the book. Contents and story lie open in the middle, so both sides are equally thick.
  const thickness = useCallback((i: number) => (i < 0 ? 0.5 : (i + 1) / (chapters.length + 1)), [chapters])
  const travel = useCallback(async (from: View, to: View) => {
    const b = book.current
    if (!b) return
    const page = (v: View): StoryPage => chapters[place(v)]!.story![(v as { n: number }).n]!
    b.begin()
    const [i, j] = [place(from), place(to)]
    const target = pages3d[j]
    if (from.at === "story") await pop.current?.fold()
    if (to.at === "cover") return void (await b.move({ pose: "cover", open: 0, pos: 0 }, 900))
    if (from.at === "story" && to.at === "story") {
      await b.turn(to.n > from.n ? 1 : -1, 1, undefined, 520)
      return void pop.current?.show(page(to))
    }
    if (from.at === "cover") {
      b.show(target)
      await b.move({ pose: to.at === "contents" ? "contents" : "turn", open: 1, pos: thickness(j) }, 900)
    } else if (i !== j) {
      const far = Math.min(4, Math.max(1, Math.abs(i - j)))
      const dir = j > i ? 1 : -1
      if (dir > 0) b.show(target)
      const turning = b.turn(dir, far, target, far > 1 ? 545 : 600, from.at === "contents" ? 0 : 120)
      await Promise.all([turning, b.move({ pose: to.at === "contents" ? "contents" : "turn", pos: thickness(j) }, to.at === "contents" ? 620 : 400)])
      b.show(target)
    }
    // the next page of the same chapter
    else if (from.at === "page" && to.at === "page" && from.slug !== to.slug) {
      const order = [undefined, ...(chapters[i]!.pages ?? [])]
      await b.turn(order.indexOf(to.slug) > order.indexOf(from.slug) ? 1 : -1, 1, undefined, 520)
    }
    if (to.at === "story") {
      b.show()
      await b.move({ pose: "story", pos: 0.5 }, 500)
      return void pop.current?.show(page(to))
    }
    if (to.at === "contents") await b.move({ pose: "contents", pos: 0.5 }, from.at === "cover" ? 0 : 200)
    else await b.move({ pose: "read", pos: thickness(j) }, 400)
  }, [chapters, pages3d, thickness])

  const moveTo = useCallback((to: View) => {
    const from = now.current
    now.current = to
    book.current?.rush()
    focusNext.current = true
    queue.current = queue.current.then(async () => {
      setMoving(true)
      await travel(from, to)
      // a newer click already asked for another place
      if (now.current !== to) return
      setView(to)
      setMoving(false)
    })
  }, [travel])
  const here = useCallback(() => parse(chapters, location.pathname.slice(base.length) + location.search), [chapters, base])
  const go = useCallback((to: string) => {
    if (base + to === location.pathname + location.search) return
    history.pushState(null, "", base + to)
    moveTo(here())
  }, [base, here, moveTo])
  useEffect(() => {
    // "back" may also leave the notebook: that is the site's business
    const onPop = () => void ((location.pathname === base || location.pathname.startsWith(`${base}/`)) && !same(here(), now.current) && moveTo(here()))
    addEventListener("popstate", onPop)
    return () => removeEventListener("popstate", onPop)
  }, [base, here, moveTo])

  // ---- the 3D book, loaded only in the browser
  useEffect(() => {
    let gone = false
    const letters = "Đơn số ữước 07"
    const fit = () => {
      const s = book.current?.spread()
      if (s) setSpread({ left: s.left, top: s.top, width: s.width, height: s.height, "--ln-u": s.height / 780 } as CSSProperties)
    }
    const onResize = () => requestAnimationFrame(fit)
    addEventListener("resize", onResize)
    const say = (x: Localized) => t(x, locale)
    void Promise.all([import("./book3d"), import("./story3d"), document.fonts.load(`800 40px ${DISPLAY}`, letters), document.fonts.load(`600 40px ${DISPLAY}`, letters)])
      .then(([{ createBook }, { createStory }]) => {
        if (gone) return
        const b = createBook(canvas.current!, { title: say(notebook.title), question: cover.question && say(cover.question), object: cover.object, mark: hero.mark }, pages3d, (dark) => toneOf(cover.color, dark))
        book.current = b
        pop.current = createStory(b, say)
        // a direct link shows its page at once
        const at = now.current
        if (at.at !== "cover") void b.move({ pose: at.at === "contents" || at.at === "story" ? at.at : "read", open: 1, pos: at.at === "story" ? 0.5 : thickness(place(at)) }, 0)
        if (at.at === "story") void pop.current.show(chapters[at.i]!.story![at.n]!)
        setReady(true)
        fit()
      })
      .catch((error: unknown) => {
        console.warn("The 3D book cannot be shown, reading flat pages instead.", error)
        if (!gone) setFlat(true)
      })
    return () => {
      gone = true
      removeEventListener("resize", onResize)
      book.current?.dispose()
      book.current = pop.current = null
      setReady(false)
    }
  }, [notebook, chapters, cover, hero, pages3d, thickness, locale])

  // ---- the site around it is covered, so Tab and the wheel must not wander there
  useEffect(() => {
    const html = document.documentElement
    const before = html.style.overflow
    html.style.overflow = "hidden"
    const covered: HTMLElement[] = []
    for (let node: HTMLElement = root.current!; node.parentElement && node !== document.body; node = node.parentElement)
      for (const other of node.parentElement.children) if (other !== node && other instanceof HTMLElement && !other.inert) covered.push(other)
    for (const x of covered) x.inert = true
    return () => {
      html.style.overflow = before
      for (const x of covered) x.inert = false
    }
  }, [])

  const chapter = "i" in view ? chapters[view.i] : undefined
  const turnStory = (d: number) => {
    if (view.at !== "story") return
    const n = view.n + d
    if (n >= 0 && n < chapter!.story!.length) go(`/${chapter!.id}/story?page=${n + 1}`)
  }
  // ---- a click or a key while something moves: go straight there
  useEffect(() => {
    const hurry = () => void (moving && book.current?.rush())
    const onKey = (e: KeyboardEvent) => {
      if (moving) return hurry()
      const busy = e.target instanceof Element && (e.target.closest("input, textarea, [role=button], .ln-body") || root.current!.querySelector("[data-expanded]"))
      if (view.at === "story") {
        if (e.key === "ArrowRight") return turnStory(1)
        if (e.key === "ArrowLeft") return turnStory(-1)
      }
      if (e.key === "Escape" && !busy) {
        if (view.at === "page") go("/contents")
        if (view.at === "story") go(`/${chapter!.id}`)
        if (view.at === "contents") go("")
      }
      if (e.key === "Enter" && view.at === "cover" && e.target === document.body) go("/contents")
    }
    addEventListener("pointerdown", hurry)
    addEventListener("keydown", onKey)
    return () => {
      removeEventListener("pointerdown", hurry)
      removeEventListener("keydown", onKey)
    }
  })

  useEffect(() => {
    const page = "i" in view ? chapters[view.i]! : undefined
    const slug = view.at === "page" ? view.slug : undefined
    document.title = page ? `${slug ? pages[slug]!.title : t(page.title, locale)} · ${name}` : name
    if (view.at === "page") {
      root.current!.scrollTop = 0
      from.current = slug ? `${page!.id}/${leafOf(slug)}` : page!.id
      mark((was) => ({ ...was, last: slug ? `${page!.id}/${leafOf(slug)}` : page!.id }))
    }
    if (focusNext.current) root.current!.querySelector<HTMLElement>("[data-focus]")?.focus({ preventScroll: true })
  }, [view, mark, chapters, pages, locale, name])

  const last = stopsOf(notebook).find((s) => s.key === marks.last)
  // content pages are written for the site too: what they link to opens inside the book when the book holds it
  const onLink = (e: MouseEvent) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>(".ln-body a[href]")
    if (!a || a.target || a.origin !== location.origin || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const [, , ...rest] = a.pathname.split("/")
    const to = rest[0] === "journey" && rest[1] ? journeyAddress(notebook, rest[1]) : addressOf(notebook, rest.join("/"))
    if (!to) return
    e.preventDefault()
    e.stopPropagation()
    go(to)
  }
  const common: Common = { "data-moving": moving || undefined, inert: moving }
  const journey = view.at === "journey" ? journeys[view.id] : undefined
  return (
    <>
      <div className="docframes-notebook" ref={root} data-view={view.at} data-busy={moving || undefined} data-flat={flat || undefined} style={cssVars(cover.color) as CSSProperties} onClickCapture={onLink}>
        <canvas ref={canvas} className="ln-book" data-ready={ready || undefined} aria-hidden />
        {view.at === "cover" ? (
          <div className="ln-cover" {...common} onClick={() => go("/contents")}>
            {home ? <a className="ln-leave" href={home} onClick={(e) => e.stopPropagation()}><span aria-hidden>←</span> {m("journeyHome")}</a> : null}
            <div className="ln-cover-words"><h1>{name}</h1>{cover.question ? <p>{tr(cover.question)}</p> : null}</div>
            <div className="ln-cover-actions" onClick={(e) => e.stopPropagation()}>
              <button type="button" className="ln-main ln-big" data-focus onClick={() => go("/contents")}>{m("notebookOpen")}</button>
              {last ? <button type="button" className="ln-soft ln-big" onClick={() => go(`/${last.key}`)}>{m("notebookResume", { title: last.slug ? pages[last.slug]!.title : tr(chapters[last.i]!.title) })}</button> : null}
            </div>
          </div>
        ) : null}
        {view.at === "contents" ? <Contents {...{ notebook, pages, go, marks, spread, common, book, ready }} /> : null}
        {view.at === "page" ? <Reading key={view.slug ?? view.i} {...{ notebook, pages, name, go, common, mark, versions, diagrams, root }} i={view.i} slug={view.slug} /> : null}
        {view.at === "story" ? <StoryView {...{ notebook, go, common, turnStory, flat }} i={view.i} n={view.n} /> : null}
      </div>
      {journey ? <Suspense fallback={null}><Journey journey={journey} home={`${base}/${from.current ?? chapter!.id}`} /></Suspense> : null}
    </>
  )
}

type Common = { "data-moving": true | undefined; inert: boolean }
type Go = (path: string) => void

function Contents({ notebook, pages, go, marks, spread, common, book, ready }: { notebook: NotebookData; pages: Pages; ready: boolean; go: Go; marks: Marks; spread: CSSProperties; common: Common; book: { current: Book | null } }) {
  const { tr, m } = useT()
  const { chapters } = notebook
  const list = useRef<HTMLOListElement>(null)
  const [picked, setPicked] = useState<number | null>(null)
  // until the reader picks one: the chapter they were in, else the first
  const i = picked ?? Math.max(0, chapters.findIndex((c) => c.id === marks.last?.split("/")[0]))
  const chapter = chapters[i]!
  const pick = (n: number) => {
    const next = (n + chapters.length) % chapters.length
    setPicked(next)
    list.current!.querySelector<HTMLElement>(`[data-item="${next}"]`)?.focus()
  }
  useEffect(() => {
    const b = book.current
    b?.mark(i)
    return () => b?.mark(-1)
  }, [i, book, ready])
  const stops = stopsOf(notebook)
  const state = (c: ChapterData) => {
    const all = stops.filter((s) => chapters[s.i] === c)
    const done = all.filter((s) => marks.read.includes(s.key)).length
    if (done === all.length) return m("notebookRead")
    if (done && all.length > 1) return m("notebookReadSome", { n: done, total: all.length })
    return marks.last?.split("/")[0] === c.id ? m("notebookReading") : m("notebookMinutes", { n: c.minutes })
  }
  const summary = (c: ChapterData) => (
    <div className="ln-summary" key={c.id} data-long={(c.pages?.length ?? 0) > 3 || undefined}>
      <Thumb chapter={c} notebook={notebook} />
      <h2>{tr(c.title)}</h2>
      <p className="ln-asks">{tr(c.asks)}</p>
      <p>{tr(c.summary)}</p>
      {c.before ? <p className="ln-quiet">{m("notebookBefore", { title: tr(chapters.find((x) => x.id === c.before)!.title) })}</p> : null}
      {c.pages ? <PageList {...{ chapter: c, pages, go, read: marks.read }} /> : null}
      <button type="button" className="ln-main" onClick={() => go(`/${c.id}`)}>{m("notebookOpenPage")}</button>
    </div>
  )
  return (
    <div className="ln-contents" style={spread} {...common}>
      <section className="ln-left">
        <h1>{m("notebookContents")}</h1>
        <ol ref={list} data-many={chapters.length > 7 || undefined} onKeyDown={(e) => {
          if (!(e.target as HTMLElement).dataset.item) return
          if (e.key === "ArrowDown") (e.preventDefault(), pick(i + 1))
          if (e.key === "ArrowUp") (e.preventDefault(), pick(i - 1))
          if (e.key === "Enter") (e.preventDefault(), go(`/${chapter.id}`))
        }}>
          {chapters.map((c, n) => (
            <li key={c.id} data-on={n === i || undefined} style={{ "--ln-tab": TAB[c.part] } as CSSProperties}>
              <button type="button" data-item={n} data-focus={n === i || undefined} tabIndex={n === i ? 0 : -1} aria-current={n === i || undefined} onClick={() => setPicked(n)} onDoubleClick={() => go(`/${c.id}`)}>
                <span className="ln-n">{n + 1}</span><span className="ln-title">{tr(c.title)}</span>
                <span className="ln-min">{state(c)}</span>
              </button>
              {n === i ? <div className="ln-under">{summary(c)}</div> : null}
            </li>
          ))}
        </ol>
        <div className="ln-left-foot"><button type="button" className="ln-soft ln-big" onClick={() => go(`/${chapters.find((c) => c.part === "intro")!.id}`)}>{m("notebookStart")}</button><button type="button" className="ln-plain" onClick={() => go("")}>{m("notebookClose")}</button></div>
      </section>
      <section className="ln-right" aria-live="polite">{summary(chapter)}</section>
    </div>
  )
}

/** The content pages of a chapter. One click opens one: their names already say what is inside. */
function PageList({ chapter, pages, go, read = [], full }: { chapter: ChapterData; pages: Pages; go: Go; read?: string[]; full?: boolean }) {
  const { m } = useT()
  return (
    <ul className="ln-pages" data-full={full || undefined}>
      {chapter.pages!.map((slug) => {
        const key = `${chapter.id}/${leafOf(slug)}`
        const page = pages[slug]!
        return (
          <li key={slug}>
            <button type="button" onClick={() => go(`/${key}`)}>
              <strong>{page.title}</strong>{read.includes(key) ? <small>{m("notebookRead")}</small> : null}
              {full && page.description ? <span>{page.description}</span> : null}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

function Reading({ notebook, pages, name, i, slug, go, common, mark, versions, diagrams, root }: { notebook: NotebookData; pages: Pages; name: string; i: number; slug?: string; go: Go; common: Common; mark(change: Change): void; versions: Versions; diagrams: Diagrams; root: { current: HTMLDivElement | null } }) {
  const { tr, m } = useT()
  const { chapters } = notebook
  const chapter = chapters[i]!
  const page = slug ? pages[slug] : undefined
  const stops = stopsOf(notebook)
  const at = stops.findIndex((s) => s.i === i && s.slug === slug)
  const key = stops[at]!.key
  const [prev, next] = [stops[at - 1], stops[at + 1]]
  const title = (s: (typeof stops)[number]) => (s.slug ? pages[s.slug]!.title : tr(chapters[s.i]!.title))
  const foot = useRef<HTMLElement>(null)
  // read = scrolled to the last sentence
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => {
      if (e!.isIntersecting && root.current!.scrollTop > 40) mark((was) => (was.read.includes(key) ? was : { ...was, read: [...was.read, key] }))
    })
    seen.observe(foot.current!)
    return () => seen.disconnect()
  }, [key, mark, root])
  return (
    <div className="ln-reading" {...common} style={{ "--ln-tab": TAB[chapter.part] } as CSSProperties}>
      <header className="ln-top">
        <button type="button" onClick={() => go("/contents")}><span aria-hidden>←</span> {m("notebookContents")}</button>
        <span className="ln-where">{name} <i aria-hidden>/</i> {page ? <button type="button" onClick={() => go(`/${chapter.id}`)}>{tr(chapter.title)}</button> : tr(chapter.title)}</span>
        <nav aria-label={m("notebookPager")}>
          <button type="button" disabled={!prev} aria-label={prev ? m("notebookPrev", { title: title(prev) }) : m("notebookNoPrev")} onClick={() => go(`/${prev!.key}`)}>‹</button>
          <button type="button" disabled={!next} aria-label={next ? m("notebookNext", { title: title(next) }) : m("notebookNoNext")} onClick={() => go(`/${next!.key}`)}>›</button>
        </nav>
      </header>
      <article className="ln-article" data-wide={page ? true : undefined}>
        <p className="ln-chapter"><span>{i + 1}</span>{tr(chapter.title)}</p>
        <h1 tabIndex={-1} data-focus>{page ? page.title : tr(chapter.asks)}</h1>
        {page ? (
          <>
            {page.description ? <p className="ln-lead">{page.description}</p> : null}
            <div className="ln-body docframes-prose">{page.body}</div>
          </>
        ) : (
          <>
            <Chapter {...{ chapter, notebook, versions, diagrams, go }} docs={pages} />
            {chapter.pages ? <><h2>{m("notebookMore")}</h2><PageList {...{ chapter, pages, go }} full /></> : null}
          </>
        )}
        <footer ref={foot}>
          {page ? null : <p className="ln-close">{tr(chapter.close)}</p>}
          <div>
            {next ? <button type="button" className="ln-main ln-big" onClick={() => go(`/${next.key}`)}>{m("notebookNext", { title: title(next) })}</button> : null}
            <button type="button" className="ln-soft ln-big" onClick={() => go("/contents")}>{m("notebookToContents")}</button>
          </div>
        </footer>
      </article>
    </div>
  )
}

function StoryView({ notebook, i, n, go, common, turnStory, flat }: { notebook: NotebookData; i: number; n: number; go: Go; common: Common; turnStory(d: number): void; flat: boolean }) {
  const { tr, m } = useT()
  const chapter = notebook.chapters[i]!
  const story = chapter.story!
  const page = story[n]!
  const last = n === story.length - 1
  const after = (notebook.chapters[i + 1] ?? notebook.chapters.find((c) => c.part === "architecture"))!
  const start = useRef<[number, number] | null>(null)
  const picture = m("notebookStoryPicture", { alt: tr(page.alt) })
  return (
    <div
      className="ln-story" {...common} data-last={last || undefined}
      onTouchStart={(e) => (start.current = [e.touches[0]!.clientX, e.touches[0]!.clientY])}
      onTouchEnd={(e) => {
        const [x, y] = start.current ?? [0, 0]
        const [dx, dy] = [e.changedTouches[0]!.clientX - x, e.changedTouches[0]!.clientY - y]
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) turnStory(dx < 0 ? 1 : -1)
      }}
    >
      <button type="button" className="ln-leave" onClick={() => go(`/${chapter.id}`)}><span aria-hidden>←</span> {m("notebookStoryLeave")}</button>
      <div className="ln-say">
        <p className="ln-count">{m("notebookStoryPage", { n: n + 1, total: story.length })}</p>
        <p className="ln-line" tabIndex={-1} data-focus>{tr(page.say)}</p>
        <p className={flat ? "ln-quiet" : "ln-sr"}>{picture}</p>
        {page.rename ? <dl>{page.rename.map((r, k) => <div key={k}><dt>{tr(r.old)}</dt><dd>{tr(r.real)}</dd></div>)}</dl> : null}
        {page.breaks ? <p className="ln-breaks"><strong>{m("notebookLimit")}</strong> {tr(page.breaks)}</p> : null}
        <div className="ln-turns">
          <button type="button" className="ln-soft ln-big" disabled={n === 0} onClick={() => turnStory(-1)}>{m("notebookStoryBack")}</button>
          {last ? <button type="button" className="ln-main ln-big" onClick={() => go(`/${after.id}`)}>{m("notebookGoTo", { title: tr(after.title) })}</button> : <button type="button" className="ln-main ln-big" onClick={() => turnStory(1)}>{m("notebookStoryNext")}</button>}
        </div>
      </div>
    </div>
  )
}
