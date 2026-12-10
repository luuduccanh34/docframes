import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react"
import { createBook, type Book } from "./book3d"
import { chapters, cover, story } from "./content/spark"
import { PAGES, Thumb } from "./pages"
import { createStory, type Story } from "./story3d"

const Journey3D = lazy(() => import("./journey"))

type View = { at: "cover" } | { at: "contents" } | { at: "page"; i: number } | { at: "story"; n: number } | { at: "journey" }
const parse = (path: string, search: string): View => {
  const [a, b] = path.split("/").filter(Boolean)
  if (a === "muc-luc") return { at: "contents" }
  const i = chapters.findIndex((c) => c.id === a)
  if (a === "tong-quan" && b === "truyen") return { at: "story", n: Math.min(story.length, Math.max(1, Number(new URLSearchParams(search).get("trang")) || 1)) - 1 }
  if (a === "data-flow" && b === "hanh-trinh") return { at: "journey" }
  return i < 0 ? { at: "cover" } : { at: "page", i }
}
const STORY = chapters.findIndex((c) => c.id === "tong-quan")
const JOURNEY = chapters.findIndex((c) => c.id === "data-flow")
/** Which chapter a view belongs to; -1 is the contents, -2 the cover. */
const place = (v: View) => (v.at === "page" ? v.i : v.at === "story" ? STORY : v.at === "journey" ? JOURNEY : v.at === "contents" ? -1 : -2)
/** Contents and story lie open in the middle, so both sides are equally thick. */
const thickness = (i: number) => (i < 0 ? 0.5 : (i + 1) / (chapters.length + 1))

const KEY = "docframes-notebook-spark"
type Marks = { last?: string; read: string[] }
const load = (): Marks => {
  try {
    return { read: [], ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }
  } catch {
    return { read: [] }
  }
}

export function App() {
  const [view, setView] = useState<View>(() => parse(location.pathname, location.search))
  const [moving, setMoving] = useState(false)
  const [marks, setMarks] = useState(load)
  const [spread, setSpread] = useState<CSSProperties>({})
  const [flat, setFlat] = useState(false)
  const [ready, setReady] = useState(false)
  const book = useRef<Book | null>(null)
  const pop = useRef<Story | null>(null)
  const now = useRef(view)
  const queue = useRef(Promise.resolve())
  const focusNext = useRef(false)

  const mark = useCallback((change: (m: Marks) => Marks) => setMarks((m) => {
    const next = change(m)
    localStorage.setItem(KEY, JSON.stringify(next))
    return next
  }), [])

  // ---- moving the book. Reading pages are HTML; the book only shows up in between.
  const travel = useCallback(async (from: View, to: View) => {
    const b = book.current
    if (!b) return
    b.begin()
    const [i, j] = [place(from), place(to)]
    if (from.at === "story") await pop.current?.fold()
    if (to.at === "cover") return void (await b.move({ pose: "cover", open: 0, pos: 0 }, 900))
    if (from.at === "story" && to.at === "story") {
      const dir = to.n > from.n ? 1 : -1
      await b.turn(dir, 1, undefined, 520)
      return void pop.current?.show(story[to.n]!)
    }
    if (from.at === "cover") {
      b.show(to.at === "contents" ? undefined : chapters[j])
      await b.move({ pose: to.at === "contents" ? "contents" : "turn", open: 1, pos: thickness(j) }, 900)
    } else if (i !== j) {
      const far = Math.min(4, Math.max(1, Math.abs(i - j)))
      const ms = far > 1 ? 545 : 600
      const dir = j > i ? 1 : -1
      if (dir > 0) b.show(chapters[j])
      const turning = b.turn(dir, far, to.at === "contents" ? undefined : chapters[j], ms, from.at === "contents" ? 0 : 120)
      await Promise.all([turning, b.move({ pose: to.at === "contents" ? "contents" : "turn", pos: thickness(j) }, to.at === "contents" ? 620 : 400)])
      b.show(to.at === "contents" ? undefined : chapters[j])
    }
    if (to.at === "story") {
      b.show()
      await b.move({ pose: "story", pos: 0.5 }, 500)
      return void pop.current?.show(story[to.n]!)
    }
    if (to.at === "page" || to.at === "journey") await b.move({ pose: "read", pos: thickness(j) }, 400)
    else if (to.at === "contents") await b.move({ pose: "contents", pos: 0.5 }, from.at === "cover" ? 0 : 200)
  }, [])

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
  const go = useCallback((path: string) => {
    if (path === location.pathname + location.search) return
    history.pushState(null, "", path)
    moveTo(parse(location.pathname, location.search))
  }, [moveTo])

  useLayoutEffect(() => {
    const canvas = document.querySelector<HTMLCanvasElement>("#book")!
    let gone = false
    const first = now.current
    void Promise.all([document.fonts.load('800 40px "Bricolage Grotesque Variable"', "Đơn số ữước 07"), document.fonts.load('600 40px "Bricolage Grotesque Variable"', "Đơn số ữước 07")]).then(() => {
      if (gone) return
      try {
        const b = createBook(canvas, cover, chapters)
        book.current = b
        pop.current = createStory(b)
        if (import.meta.env.DEV) Object.assign(window, { book: b })
        // a direct link shows its page at once
        if (first.at !== "cover") void b.move({ pose: first.at === "contents" ? "contents" : first.at === "story" ? "story" : "read", open: 1, pos: first.at === "story" ? 0.5 : thickness(place(first)) }, 0)
        if (first.at === "story") void pop.current.show(story[first.n]!)
        canvas.dataset.ready = ""
        setReady(true)
        fitSpread()
      } catch (error) {
        console.error(error)
        setFlat(true)
      }
    })
    const fitSpread = () => {
      const s = book.current?.spread()
      if (s) setSpread({ left: s.left, top: s.top, width: s.width, height: s.height, "--u": s.height / 780 } as CSSProperties)
    }
    const onResize = () => requestAnimationFrame(fitSpread)
    const onPop = () => moveTo(parse(location.pathname, location.search))
    addEventListener("resize", onResize)
    addEventListener("popstate", onPop)
    return () => {
      gone = true
      removeEventListener("resize", onResize)
      removeEventListener("popstate", onPop)
    }
  }, [moveTo])

  // ---- a click or a key while something moves: go straight there
  useEffect(() => {
    const hurry = () => moving && book.current?.rush()
    const key = (e: KeyboardEvent) => {
      if (moving) return void hurry()
      const typing = (e.target as HTMLElement).closest("input, textarea, [role=button]")
      if (view.at === "story") {
        if (e.key === "ArrowRight") return turnStory(1)
        if (e.key === "ArrowLeft") return turnStory(-1)
      }
      if (e.key === "Escape" && !typing) {
        if (view.at === "page") go("/muc-luc")
        if (view.at === "story") go("/tong-quan")
        if (view.at === "contents") go("/")
      }
      if (e.key === "Enter" && view.at === "cover" && e.target === document.body) go("/muc-luc")
    }
    addEventListener("pointerdown", hurry)
    addEventListener("keydown", key)
    return () => {
      removeEventListener("pointerdown", hurry)
      removeEventListener("keydown", key)
    }
  })
  const turnStory = (d: number) => {
    if (view.at !== "story") return
    const n = view.n + d
    if (n >= 0 && n < story.length) go(`/tong-quan/truyen?trang=${n + 1}`)
  }

  useEffect(() => {
    document.body.dataset.view = view.at
    document.title = view.at === "page" ? `${chapters[view.i]!.title} · Sổ tay Spark` : view.at === "story" ? "Truyện · Sổ tay Spark" : "Sổ tay Spark"
    if (view.at === "page") {
      scrollTo(0, 0)
      const { id } = chapters[view.i]!
      mark((m) => ({ ...m, last: id }))
    }
    if (focusNext.current) document.querySelector<HTMLElement>("[data-focus]")?.focus({ preventScroll: true })
  }, [view, mark])

  const last = chapters.find((c) => c.id === marks.last)
  const common = { "data-moving": moving || undefined, inert: moving }
  return (
    <>
      {view.at === "cover" ? (
        <main className="cover" data-flat={flat || undefined} {...common} onClick={() => go("/muc-luc")}>
          <div className="cover-words"><h1>Sổ tay {cover.title}</h1><p>{cover.question}</p></div>
          <div className="cover-actions" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="main big" data-focus onClick={() => go("/muc-luc")}>Mở sổ</button>
            {last ? <button type="button" className="soft big" onClick={() => go(`/${last.id}`)}>Đọc tiếp: {last.title}</button> : null}
          </div>
        </main>
      ) : null}
      {view.at === "contents" ? <Contents {...{ go, marks, spread, common, book, ready }} /> : null}
      {view.at === "page" ? <Reading key={view.i} {...{ go, common, mark }} i={view.i} /> : null}
      {view.at === "story" ? <StoryPage n={view.n} {...{ go, common, turnStory }} /> : null}
      {view.at === "journey" ? <Suspense fallback={null}><Journey3D /></Suspense> : null}
    </>
  )
}

type Common = { "data-moving": true | undefined; inert: boolean }
type Go = (path: string) => void

function Contents({ go, marks, spread, common, book, ready }: { ready: boolean; go: Go; marks: Marks; spread: CSSProperties; common: Common; book: { current: Book | null } }) {
  const [i, setI] = useState(() => Math.max(0, chapters.findIndex((c) => c.id === marks.last)))
  const chapter = chapters[i]!
  const pick = (n: number) => {
    const next = (n + chapters.length) % chapters.length
    setI(next)
    document.querySelector<HTMLElement>(`[data-item="${next}"]`)?.focus()
  }
  useEffect(() => {
    book.current?.mark(i)
    return () => book.current?.mark(-1)
  }, [i, book, ready])
  const summary = (c: typeof chapter) => (
    <div className="summary" key={c.id}>
      <Thumb id={c.id} />
      <h2>{c.title}</h2>
      <p className="asks">{c.asks}</p>
      <p>{c.summary}</p>
      {c.before ? <p className="quiet">Nên đọc trước: {c.before}</p> : null}
      <button type="button" className="main" onClick={() => go(`/${c.id}`)}>Mở trang này</button>
    </div>
  )
  return (
    <main className="contents" style={spread} {...common}>
      <section className="left">
        <h1>Mục lục</h1>
        <ol onKeyDown={(e) => {
          if (!(e.target as HTMLElement).dataset.item) return
          if (e.key === "ArrowDown") (e.preventDefault(), pick(i + 1))
          if (e.key === "ArrowUp") (e.preventDefault(), pick(i - 1))
          if (e.key === "Enter") (e.preventDefault(), go(`/${chapter.id}`))
        }}>
          {chapters.map((c, n) => (
            <li key={c.id} data-on={n === i || undefined} style={{ "--tab": c.color } as CSSProperties}>
              <button type="button" data-item={n} data-focus={n === i || undefined} tabIndex={n === i ? 0 : -1} aria-current={n === i || undefined} onClick={() => setI(n)} onDoubleClick={() => go(`/${c.id}`)}>
                <span className="n">{n + 1}</span><span className="t">{c.title}</span>
                <span className="m">{marks.read.includes(c.id) ? "đã đọc" : marks.last === c.id ? "đang đọc" : `${c.minutes} phút`}</span>
              </button>
              {n === i ? <div className="under">{summary(c)}</div> : null}
            </li>
          ))}
        </ol>
        <div className="left-foot"><button type="button" className="soft big" onClick={() => go("/gioi-thieu")}>Bắt đầu đọc</button><button type="button" className="plain" onClick={() => go("/")}>Gấp sổ</button></div>
      </section>
      <section className="right" aria-live="polite">{summary(chapter)}</section>
    </main>
  )
}

function Reading({ i, go, common, mark }: { i: number; go: Go; common: Common; mark(change: (m: Marks) => Marks): void }) {
  const chapter = chapters[i]!
  const page = PAGES[chapter.id]!
  const [prev, next] = [chapters[i - 1], chapters[i + 1]]
  const foot = useRef<HTMLElement>(null)
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => {
      if (e!.isIntersecting && scrollY > 40) mark((m) => (m.read.includes(chapter.id) ? m : { ...m, read: [...m.read, chapter.id] }))
    })
    seen.observe(foot.current!)
    return () => seen.disconnect()
  }, [chapter.id, mark])
  return (
    <div className="reading" {...common} style={{ "--tab": chapter.color } as CSSProperties}>
      <header className="top">
        <button type="button" onClick={() => go("/muc-luc")}><span aria-hidden>←</span> Mục lục</button>
        <span className="where">Sổ tay Spark <i aria-hidden>/</i> {chapter.title}</span>
        <nav aria-label="Trang trước và trang sau">
          <button type="button" disabled={!prev} aria-label={prev ? `Trang trước: ${prev.title}` : "Không có trang trước"} onClick={() => go(`/${prev!.id}`)}>‹</button>
          <button type="button" disabled={!next} aria-label={next ? `Trang sau: ${next.title}` : "Không có trang sau"} onClick={() => go(`/${next!.id}`)}>›</button>
        </nav>
      </header>
      <main>
        <article>
          <p className="chapter"><span>{i + 1}</span>{chapter.title}</p>
          <h1 tabIndex={-1} data-focus>{chapter.asks}</h1>
          {page.body(go)}
          <footer ref={foot}>
            <p className="close">{page.close}</p>
            <div>
              {next ? <button type="button" className="main big" onClick={() => go(`/${next.id}`)}>Trang sau: {next.title}</button> : null}
              <button type="button" className="soft big" onClick={() => go("/muc-luc")}>Về mục lục</button>
            </div>
          </footer>
        </article>
      </main>
    </div>
  )
}

function StoryPage({ n, go, common, turnStory }: { n: number; go: Go; common: Common; turnStory(d: number): void }) {
  const page = story[n]!
  const last = n === story.length - 1
  const start = useRef<[number, number] | null>(null)
  return (
    <main
      className="story" {...common} data-last={last || undefined}
      onTouchStart={(e) => (start.current = [e.touches[0]!.clientX, e.touches[0]!.clientY])}
      onTouchEnd={(e) => {
        const [x, y] = start.current ?? [0, 0]
        const [dx, dy] = [e.changedTouches[0]!.clientX - x, e.changedTouches[0]!.clientY - y]
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) turnStory(dx < 0 ? 1 : -1)
      }}
    >
      <button type="button" className="leave" onClick={() => go("/tong-quan")}><span aria-hidden>←</span> Thoát truyện</button>
      <div className="say">
        <p className="count">Trang {n + 1} / {story.length}</p>
        <p className="line" tabIndex={-1} data-focus>{page.say}</p>
        <p className="sr">Hình: {page.alt}.</p>
        {page.rename ? <dl>{page.rename.map((r) => <div key={r.real}><dt>{r.old}</dt><dd>{r.real}</dd></div>)}</dl> : null}
        {page.breaks ? <p className="breaks"><strong>Chỗ không giống.</strong> {page.breaks}</p> : null}
        <div className="turns">
          <button type="button" className="soft big" disabled={n === 0} onClick={() => turnStory(-1)}>Trước</button>
          {last ? <button type="button" className="main big" onClick={() => go("/kien-truc")}>Sang Kiến trúc</button> : <button type="button" className="main big" onClick={() => turnStory(1)}>Lật tiếp</button>}
        </div>
      </div>
    </main>
  )
}
