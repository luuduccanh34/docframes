"use client"

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { ClaimTag, Sources } from "@docframes/flow/evidence"
import { inline } from "@docframes/flow/rich-text"
import { useT } from "@docframes/i18n/react"
import type { Figure as FigureData, StateFigure } from "./schema"
import { Sheet } from "./Sheet"

/** Every figure answers one question. */
export function Frame({ asks, says, claim, sources, controls, children }: { asks: string; says?: ReactNode; claim?: FigureData["claim"]; sources?: FigureData["sources"]; controls?: ReactNode; children: ReactNode }) {
  return (
    <figure className="ln-figure">
      <figcaption>{asks}</figcaption>
      <div className="ln-stage">{children}</div>
      {controls ? <div className="ln-controls">{controls}</div> : null}
      {says ? <div className="ln-says"><p aria-live="polite">{says} {claim ? <ClaimTag level={claim} /> : null}</p>{claim && sources ? <Sources sources={sources} /> : null}</div> : null}
    </figure>
  )
}

export function Figure({ figure, mark }: { figure: FigureData; mark: string }) {
  return figure.how === "guess" ? <Guess figure={figure} /> : <States figure={figure} mark={mark} />
}

/** A picture with a few written-down states, and one way to go through them. */
function States({ figure, mark }: { figure: StateFigure; mark: string }) {
  const { tr, m } = useT()
  const { states, picture, how } = figure
  const [i, setI] = useState(figure.start)
  const [running, setRunning] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const name = useId()
  const now = states[i]!
  const end = states.length - 1

  // a running figure stops at the end, and when it leaves the screen
  const ms = how === "run" ? figure.ms : 0
  useEffect(() => {
    if (!running) return
    const timer = setTimeout(() => (i < end ? setI(i + 1) : setRunning(false)), ms)
    const away = new IntersectionObserver(([e]) => e!.isIntersecting || setRunning(false))
    away.observe(box.current!)
    return () => (clearTimeout(timer), away.disconnect())
  }, [running, i, end, ms])

  const slide = (label: string, value: string) => (
    <label className="ln-slider">
      <span>{label}</span>
      <input type="range" min={0} max={end} step={1} value={i} aria-valuetext={value} onChange={(e) => (setRunning(false), setI(+e.target.value))} />
      <output>{value}</output>
    </label>
  )
  const keys = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
    if (d) (e.preventDefault(), setI((x) => Math.min(end, Math.max(0, x + d))))
  }
  const controls = {
    drag: () => slide(tr((figure as { axis: string }).axis), tr(now.name)),
    toggle: () => (
      <fieldset className="ln-switch">
        <legend className="ln-sr">{tr((figure as { axis: string }).axis)}</legend>
        {states.map((s, n) => <label key={n}><input type="radio" name={name} checked={n === i} onChange={() => setI(n)} /><span>{tr(s.name)}</span></label>)}
      </fieldset>
    ),
    steps: () => (
      <div className="ln-steps" onKeyDown={keys}>
        <button type="button" disabled={i === 0} onClick={() => setI(i - 1)}>{m("notebookStepBack")}</button>
        <ol aria-hidden>{states.map((_, n) => <li key={n} data-on={n <= i || undefined} />)}</ol>
        <button type="button" className="ln-main" disabled={i === end} onClick={() => setI(i + 1)}>{i < end ? m("notebookStepNext", { name: tr(states[i + 1]!.name) }) : m("notebookStepEnd")}</button>
      </div>
    ),
    run: () => (
      <div className="ln-run">
        <button type="button" className="ln-main" onClick={() => (running ? setRunning(false) : (i === end && setI(0), setRunning(true)))}>{m(running ? "notebookStop" : "notebookRun")}</button>
        {slide(m("notebookTime"), tr(now.name))}
      </div>
    ),
    touch: () => null,
  }[how]()
  const touch = how === "touch" ? new Map(states.map((s, n) => [s.on!, { name: tr(s.name), go: () => setI(n) }])) : undefined
  const named = how !== "drag" && how !== "toggle"

  return (
    <Frame
      asks={tr(figure.asks)} claim={figure.claim} sources={figure.sources} controls={controls}
      says={<>{named ? <><strong>{how === "steps" ? `${i + 1}. ` : ""}{tr(now.name)}</strong>{now.real ? <span className="ln-real"> ({tr(now.real)})</span> : null}. </> : null}{inline(tr(now.says))}</>}
    >
      <div ref={box}>
        <Sheet picture={picture} state={now} mark={mark} label={tr(now.says).replace(/[`*]/g, "")} onTouch={touch} />
        {picture.note ? <p className="ln-note">{tr(picture.note)}</p> : null}
      </div>
    </Frame>
  )
}

function Guess({ figure }: { figure: Extract<FigureData, { how: "guess" }> }) {
  const { tr, m } = useT()
  const [pick, setPick] = useState<number | null>(null)
  const { answer, options } = figure
  const open = pick !== null
  return (
    <Frame asks={tr(figure.asks)} claim={open ? figure.claim : undefined} sources={figure.sources} says={open ? <>{pick === answer ? m("notebookRight") : m("notebookWrong", { answer: tr(options[answer]!) })} {inline(tr(figure.why))}</> : m("notebookGuess")}>
      <div className="ln-guess">
        {options.map((text, i) => (
          <button key={i} type="button" aria-pressed={pick === i} data-state={!open ? undefined : i === answer ? "right" : pick === i ? "wrong" : "off"} onClick={() => setPick(i)}>
            <i aria-hidden>{!open ? "" : i === answer ? "✓" : pick === i ? "✕" : ""}</i>{tr(text)}
          </button>
        ))}
      </div>
    </Frame>
  )
}
