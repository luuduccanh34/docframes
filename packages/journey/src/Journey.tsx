"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ClaimTag, Sources } from "@docframes/flow/evidence"
import { inline, RichText } from "@docframes/flow/rich-text"
import { useT } from "@docframes/i18n/react"
import { Blocks } from "./Blocks"
import type { Journey as JourneyData, Sheet } from "./schema"
import { cssVars } from "./skin"
import type { LabelEl, Page, Stage } from "./stage"
import { compile, frame } from "./timeline"
import "./styles.css"

type Mode = "brief" | "tour" | "flow"
type View = { mode: Mode; i: number; /** Opened from a name in the flow: "next" goes back to it. */ visit: boolean }
const CHAPTERS = [["brief", "journeyBrief"], ["tour", "journeyTour"], ["flow", "journeyFlow"]] as const
const AUTO_MS = 14000
/** Keeps the router's own history state: with it, Next.js leaves the page alone and "back" keeps working. */
const setHash = (id: string) => history.replaceState(history.state, "", `#${id}`)

/** A whole page: the problem, the parts, then the data flow told by scrolling. */
export function Journey({ journey, home }: { journey: JourneyData; /** Where the brand links back to. */ home?: string }) {
  const { tr, m, locale } = useT()
  const { stations, brief, tour, world, guess } = journey
  const [view, setView] = useState<View>({ mode: "flow", i: 0, visit: false })
  const [station, setStation] = useState(0)
  const [left, setLeft] = useState(() => journey.parcels.filter((p) => p.home && p.counted).length)
  const [meter, setMeter] = useState(true)
  const [auto, setAuto] = useState(false)
  const [pick, setPick] = useState<number | null>(null)
  const [sheet, setSheet] = useState<Sheet | null>(null)

  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const veil = useRef<HTMLDivElement>(null)
  const guide = useRef<HTMLElement>(null)
  const head = useRef<HTMLElement>(null)
  const strip = useRef<HTMLElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const stage = useRef<Stage | null>(null)
  const viewRef = useRef(view)
  const tl = useMemo(() => compile(journey), [journey])
  const height = `${Math.round(tl.end * 12) + 100}vh`

  const steps = view.mode === "flow" ? null : view.mode === "brief" ? brief : tour
  const step = steps?.[view.i]
  const cardOf = useMemo(() => {
    const all = [...world.places, ...world.floors, ...world.trucks].flatMap((x) => (x.label ? [[x.id, { label: x.label, card: x.card }] as const] : []))
    return new Map<string, { label: { text: typeof journey.title; note?: typeof journey.title }; card?: string }>([["hero", { label: { text: "" }, card: journey.hero.card }], ...all])
  }, [journey, world])

  const open = useCallback((next: View) => {
    stage.current?.depart()
    viewRef.current = next
    setView(next)
    if (next.mode !== "tour") setAuto(false)
    const id = next.mode === "flow" ? null : (next.mode === "brief" ? brief : tour)[next.i]!.id
    if (id) setHash(id)
  }, [brief, tour])
  const forward = useCallback(() => {
    const { mode, i, visit } = viewRef.current
    if (mode === "flow") return
    if (visit) return open({ mode: "flow", i: 0, visit: false })
    if (i < (mode === "brief" ? brief : tour).length - 1) return open({ mode, i: i + 1, visit })
    if (mode === "brief") return open({ mode: "tour", i: 0, visit })
    open({ mode: "flow", i: 0, visit })
    root.current!.scrollTop = 0
    stage.current?.go(1)
  }, [brief, tour, open])
  const back = useCallback(() => {
    const { mode, i, visit } = viewRef.current
    if (visit) open({ mode: "flow", i: 0, visit: false })
    else if (mode !== "flow" && i > 0) open({ mode, i: i - 1, visit })
  }, [open])

  // ---- the scene, loaded only in the browser
  useEffect(() => {
    let gone = false
    const el = root.current!
    const pages = new Map<string, Page>([...brief, ...tour].map((x) => {
      const stop = tl.stops.find((y) => y.id === x.when.station)!
      return [x.id, { s: stop.start + x.when.t, ...frame(journey, x.camera), ring: "ring" in x ? x.ring : undefined, labels: x.labels }]
    }))
    const labels = [...el.querySelectorAll<HTMLElement>(".lj-label")].map((x): LabelEl => ({ id: x.dataset.id!, el: x, text: x.firstElementChild as HTMLElement, note: x.lastElementChild as HTMLElement }))
    const parcels = new Map(journey.parcels.map((p) => [p.id, p.label]))
    const first = parcels.get(journey.hero.parcel)
    let heroLabel = { text: first ? tr(first.text) : "", note: first?.note && tr(first.note) }
    void import("./stage").then(async ({ createStage }) => {
      const made = await createStage({
        root: el, canvas: canvas.current!, veil: veil.current!, guide: guide.current!, labels,
        sections: [...el.querySelectorAll<HTMLElement>(".lj-stop[data-station]")],
        ceiling: () => (strip.current && viewRef.current.mode === "flow" ? strip.current.offsetTop + strip.current.offsetHeight + 8 : head.current!.offsetHeight),
        page: () => {
          const { mode, i } = viewRef.current
          return mode === "flow" ? null : pages.get((mode === "brief" ? brief : tour)[i]!.id)!
        },
        // a copy has no label of its own, so it keeps the one of its original
        hero: (id) => {
          const own = parcels.get(id)
          if (own) heroLabel = { text: tr(own.text), note: own.note && tr(own.note) }
          return heroLabel
        },
        note: (id, i) => {
          const here = stations[i]!.labels.find((x) => typeof x !== "string" && x.id === id)
          const note = (typeof here === "object" ? here.note : undefined) ?? cardOf.get(id)?.label.note
          return note && tr(note)
        },
        words: { empty: m("journeyEmpty") },
        onStation: (i) => {
          setStation(i)
          setHash(stations[i]!.id)
        },
        onLeft: setLeft,
      }, journey, locale)
      if (gone) return made.dispose()
      stage.current = made
      const id = decodeURIComponent(location.hash.slice(1))
      const j = stations.findIndex((x) => x.id === id)
      if (j > 0) made.jump(j)
      made.arrive()
      el.dataset.ready = ""
      if (process.env.NODE_ENV !== "production") Object.assign(window, { journey: { show: made.show, open, tl: made.tl } })
    })
    return () => {
      gone = true
      stage.current?.dispose()
      stage.current = null
    }
    // the scene is built once per journey and language
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [journey, locale])

  // ---- deep links into the first two chapters, and the page behind stays still
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1))
    for (const [mode, list] of [["brief", brief], ["tour", tour]] as const) {
      const i = list.findIndex((x) => x.id === id)
      if (i >= 0) open({ mode, i, visit: false })
    }
    setMeter(innerWidth > 760)
    const html = document.documentElement
    const before = html.style.overflow
    html.style.overflow = "hidden"
    // the site around it is covered, so Tab must not wander there
    const covered: HTMLElement[] = []
    for (let node: HTMLElement = root.current!; node.parentElement && node !== document.body; node = node.parentElement)
      for (const other of node.parentElement.children) if (other !== node && other instanceof HTMLElement && !other.inert) covered.push(other)
    for (const x of covered) x.inert = true
    return () => {
      html.style.overflow = before
      for (const x of covered) x.inert = false
    }
  }, [brief, tour, open])

  // ---- wheel, swipe and arrow keys
  useEffect(() => {
    const el = root.current!
    let pushed = 0
    let rest = 0
    let touch = 0
    const push = (dy: number) => {
      const now = performance.now()
      if (viewRef.current.mode === "flow" || dialog.current?.open || now < rest) return
      pushed += dy
      if (Math.abs(pushed) < 80) return
      setAuto(false)
      if (pushed > 0) forward()
      else back()
      pushed = 0
      rest = now + 1300
    }
    const wheel = (e: WheelEvent) => push(e.deltaY)
    const down = (e: TouchEvent) => void (touch = e.touches[0]!.clientY)
    const up = (e: TouchEvent) => {
      const dy = touch - e.changedTouches[0]!.clientY
      if (Math.abs(dy) > 60) push(dy * 2)
    }
    const key = (e: KeyboardEvent) => {
      if (dialog.current?.open || e.metaKey || e.ctrlKey || e.altKey) return
      const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
      if (!dir) return
      e.preventDefault()
      setAuto(false)
      if (viewRef.current.mode !== "flow") return dir > 0 ? forward() : back()
      const s = stage.current
      s?.go(Math.min(stations.length - 1, Math.max(0, s.station() + dir)))
    }
    el.addEventListener("wheel", wheel, { passive: true })
    el.addEventListener("touchstart", down, { passive: true })
    el.addEventListener("touchend", up, { passive: true })
    addEventListener("keydown", key)
    return () => {
      el.removeEventListener("wheel", wheel)
      el.removeEventListener("touchstart", down)
      el.removeEventListener("touchend", up)
      removeEventListener("keydown", key)
    }
  }, [forward, back, stations.length])

  useEffect(() => {
    if (!auto) return
    if (view.i === tour.length - 1) return setAuto(false)
    const timer = setTimeout(forward, AUTO_MS)
    return () => clearTimeout(timer)
  }, [auto, view.i, forward, tour.length])

  useEffect(() => {
    if (sheet) dialog.current!.showModal()
  }, [sheet])

  const toFlow = (i: number) => {
    if (viewRef.current.mode !== "flow") open({ mode: "flow", i: 0, visit: false })
    stage.current?.go(i)
  }
  const rail = steps ? steps.map((x) => x.name) : stations.map((x) => x.name)
  const here = steps ? view.i : station
  const last = stations.length - 1
  const fill = (text: string) => text.replace("{left}", String(left))

  return (
    <div ref={root} className="docframes-journey" data-mode={view.mode} style={cssVars as React.CSSProperties} lang={locale}>
      {/* as tall as the story; the stage sticks inside it */}
      <div style={{ height }}>
      <div className="lj-stage">
        <canvas ref={canvas} aria-hidden />
        <div aria-hidden className="lj-labels">
          {[...cardOf].map(([id, { label, card }]) => (
            // the same cards are reachable from the second chapter, so these stay out of the tab order
            <button key={id} type="button" tabIndex={-1} className="lj-label" data-id={id} onClick={() => viewRef.current.mode === "flow" && open({ mode: "tour", i: Math.max(0, tour.findIndex((x) => x.id === card)), visit: true })}>
              <span>{tr(label.text)}</span>
              <small />
            </button>
          ))}
        </div>
        <div ref={veil} aria-hidden className="lj-veil" />

        <header ref={head} className="lj-top">
          {home ? <a href={home} className="lj-brand" aria-label={m("journeyHome")}><i aria-hidden>←</i><span>{journey.brand}</span></a> : <span className="lj-brand"><span>{journey.brand}</span></span>}
          <nav className="lj-chapters" aria-label={m("journeyChapters")}>
            {CHAPTERS.map(([mode, key]) => (
              <button key={mode} type="button" aria-current={view.mode === mode || undefined} onClick={() => open({ mode, i: 0, visit: false })}>{m(key)}</button>
            ))}
          </nav>
          <button type="button" className="lj-toggle" aria-expanded={meter} aria-label={m("journeyMeter")} onClick={() => setMeter(!meter)}><span>{m("journeyMeter")}</span></button>
        </header>
        {meter && view.mode === "flow" ? (
          <section ref={strip} className="lj-meter" aria-label={m("journeyMeter")}>
            <dl style={{ "--n": journey.meter.length } as React.CSSProperties}>
              {journey.meter.map((name, i) => (
                <div key={i}><dt>{tr(name)}</dt><dd>{tr(stations[station]!.meter[i]!)}</dd></div>
              ))}
            </dl>
            <button type="button" onClick={() => setSheet(journey.profile)}>{m("journeyProfile")}</button>
          </section>
        ) : null}

        <div>
          {stations.map((x, i) => (
            <section key={x.id} className="lj-stop" data-station={x.id} data-side={x.side}>
              {i > 0 && i < last ? <p className="lj-where">{m("journeyStation", { n: i })}</p> : null}
              {i === 0 ? <h1>{tr(x.title)}</h1> : <h2>{tr(x.title)}</h2>}
              <RichText text={tr(x.body)} />
              {i === last && guess ? <p>{tr(pick === null ? guess.silent : guess.replies[pick]!)}</p> : null}
              {x.figure && "sum" in x.figure ? (
                <p className="lj-sum">{x.figure.sum.map((n, j) => <span key={j}>{j ? <i>+</i> : null}{n}</span>)}<i>=</i><b>{x.figure.total}</b></p>
              ) : x.figure ? (
                <p className="lj-count"><output>{fill(tr(x.figure.value))}</output><span>{tr(x.figure.text)}</span></p>
              ) : null}
              {x.term ? <p className="lj-muted">{inline(tr(x.term))}</p> : null}
              {i === 0 ? (
                <>
                  <p className="lj-cue"><button type="button" onClick={() => open({ mode: "brief", i: 0, visit: false })}>{m("journeyStart")}</button></p>
                  <p className="lj-cue"><button type="button" className="lj-plain" onClick={() => toFlow(1)}>{m("journeySkip")}</button></p>
                </>
              ) : null}
              {x.more ? <button type="button" className="lj-more" onClick={() => setSheet({ ...x.more! })}>{i === last ? tr(x.more.title) : m("journeyMore")}</button> : null}
              {i === last ? <button type="button" className="lj-more" onClick={() => toFlow(0)}>{m("journeyAgain")}</button> : null}
            </section>
          ))}
        </div>

        <section ref={guide} className="lj-stop lj-guide" data-side="left" aria-live="polite">
          {step && steps ? (
            <>
              <p className="lj-where">{m(view.mode === "brief" ? "journeyBrief" : "journeyTour")}, {view.i + 1}/{steps.length}</p>
              <h2>{tr(step.title)}</h2>
              {"blocks" in step ? <Blocks blocks={step.blocks} /> : (
                <>
                  <dl className="lj-about">
                    {([["journeyWhat", step.what], ["journeyRole", step.role], ["journeyWhy", step.why], ["journeyNot", step.not]] as const).map(([key, text]) => (text ? <div key={key}><dt>{m(key)}</dt><dd>{inline(tr(text))}</dd></div> : null))}
                  </dl>
                  <ul className="lj-chips">{step.facts.map((f, i) => <li key={i}>{tr(f)}</li>)}</ul>
                </>
              )}
              {"guess" in step && step.guess && guess ? (
                <>
                  <div className="lj-guess" role="group" aria-label={tr(step.title)}>
                    {guess.options.map((o, i) => <button key={i} type="button" aria-pressed={pick === i} onClick={() => setPick(i)}>{tr(o)}</button>)}
                  </div>
                  <p className="lj-muted">{pick === null ? m("journeyGuessNote") : m("journeyGuessed", { guess: tr(guess.options[pick]!) })}</p>
                </>
              ) : null}
              <div className="lj-steps">
                {view.i > 0 && !view.visit ? <button type="button" className="lj-plain" onClick={() => (setAuto(false), back())}>{m("back")}</button> : null}
                <button type="button" className="lj-next" onClick={() => (setAuto(false), forward())}>
                  {view.visit ? m("journeyReturn") : view.i < steps.length - 1 ? m("next") : m(view.mode === "brief" ? "journeyMeet" : "journeyFollow")}
                </button>
                {view.mode === "tour" && !view.visit ? <button type="button" className="lj-plain" aria-pressed={auto} onClick={() => setAuto(!auto)}>{m(auto ? "autoplayStop" : "autoplay")}</button> : null}
              </div>
            </>
          ) : null}
        </section>

        <nav className="lj-rail" aria-label={m(view.mode === "brief" ? "journeyBrief" : view.mode === "tour" ? "journeyTour" : "journeyFlow")}>
          <ol>
            {rail.map((name, i) => (
              <li key={i}><button type="button" aria-current={i === here ? "step" : undefined} onClick={() => (setAuto(false), view.mode === "flow" ? stage.current?.go(i) : open({ mode: view.mode, i, visit: false }))}>{tr(name)}</button></li>
            ))}
          </ol>
        </nav>
      </div>
      </div>

      <dialog ref={dialog} aria-labelledby="lj-sheet" onClose={() => setSheet(null)} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        {sheet ? (
          <>
            <form method="dialog"><button type="submit">{m("close")}</button></form>
            <h2 id="lj-sheet">{tr(sheet.title)}</h2>
            <Blocks blocks={sheet.blocks} />
            <div className="lj-proof">{sheet.claim ? <ClaimTag level={sheet.claim} /> : null}<Sources sources={sheet.sources} /></div>
          </>
        ) : null}
      </dialog>
    </div>
  )
}
