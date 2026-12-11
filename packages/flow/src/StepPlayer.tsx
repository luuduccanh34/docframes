"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { ArrowLeft, ArrowRight, Pause, Play, RotateCcw } from "lucide-react"
import { Diagram, type DiagramInteraction } from "@docframes/diagram"
import type { Diagram as DiagramIR, DiagramState } from "@docframes/diagram/schema"
import { Icon } from "@docframes/icons"
import { useT } from "@docframes/i18n/react"
import { stepSwap, usePrefersReducedMotion } from "@docframes/motion"
import { Button } from "@docframes/ui/components/button"
import { Kbd } from "@docframes/ui/components/kbd"
import { cn } from "@docframes/ui/lib/utils"
import { ClaimTag } from "./ClaimTag"
import { dataStage } from "./data"
import { DataView } from "./DataView"
import { everydayDiagram } from "./everyday"
import type { Flow, Step } from "./schema"
import { Sources } from "./Sources"
import { saveFlowStep, useProgress } from "./progress"
import { RichText } from "./RichText"

/** A step without state shows the plain diagram, not the diagram's own standalone packets. */
const NO_STATE: DiagramState = {}

export type FlowView = "technical" | "everyday"

/** How long auto-play stays on a step: time to look, plus time to read. */
function readingMs(text: string) {
  return Math.min(20_000, Math.max(6_000, 3_000 + text.length * 50))
}

export type StepPlayerProps = {
  flow: Flow
  diagram: DiagramIR
  resolve?: (id: string) => DiagramIR | undefined
  /** Shown on the last step. */
  nextLesson?: { href: string; label: string }
  /** Sync the step to the URL hash (#<flow-id>/<n>). Use for at most one player per page. */
  deepLink?: boolean
  /** Arrow keys move steps while the player is on screen. */
  keyboard?: boolean
  /** What the reader can do with the diagram. Step controls always work. Default "full". */
  interaction?: DiagramInteraction
  /** Which view opens first when the flow has an everyday version. Default "technical". */
  view?: FlowView
  height?: number
  className?: string
}

export function StepPlayer({
  flow,
  diagram,
  resolve,
  nextLesson,
  deepLink = true,
  keyboard = true,
  interaction,
  view: initialView = "technical",
  height,
  className,
}: StepPlayerProps) {
  const { tr, m } = useT()
  const reduced = usePrefersReducedMotion()
  const rootRef = useRef<HTMLElement>(null)
  const total = flow.steps.length
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const [mode, setMode] = useState<"still" | "live" | null>(null)
  const [playing, setPlaying] = useState(false)
  const [resumeFrom, setResumeFrom] = useState<number | null>(null)
  const [view, setView] = useState<FlowView>(initialView)
  const progress = useProgress()

  // Initial step: URL hash first, otherwise offer to resume. Later hash changes (links) also move the player.
  useEffect(() => {
    const fromHash = () => {
      const match = window.location.hash.match(new RegExp(`^#${flow.id}/(\\d+)$`))
      if (!match) return false
      setIndex(Math.min(Math.max(Number(match[1]) - 1, 0), total - 1))
      setResumeFrom(null)
      return true
    }
    if (deepLink && fromHash()) {
      rootRef.current?.scrollIntoView({ block: "start" })
    } else {
      const saved = progress.flows[flow.id]
      if (saved && saved.step > 0 && saved.step < total) setResumeFrom(saved.step)
    }
    if (!deepLink) return
    const onHash = () => {
      if (fromHash()) rootRef.current?.scrollIntoView({ block: "start", behavior: "smooth" })
    }
    window.addEventListener("hashchange", onHash)
    return () => window.removeEventListener("hashchange", onHash)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flow.id, deepLink, total])

  const moveTo = useCallback(
    (next: number) => {
      const clamped = Math.min(Math.max(next, 0), total - 1)
      setDirection(clamped >= index ? 1 : -1)
      setIndex(clamped)
      setResumeFrom(null)
      saveFlowStep(flow.id, clamped, total)
      if (deepLink) window.history.replaceState(null, "", `#${flow.id}/${clamped + 1}`)
    },
    [index, total, flow.id, deepLink],
  )
  /** A step the reader picked: they take over from auto-play. */
  const go = useCallback(
    (next: number) => {
      setPlaying(false)
      moveTo(next)
    },
    [moveTo],
  )

  useEffect(() => {
    if (!keyboard) return
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target?.closest("input, textarea, select, [contenteditable=true], [role=dialog]")) return
      const rect = rootRef.current?.getBoundingClientRect()
      if (!rect || rect.bottom < 80 || rect.top > window.innerHeight - 80) return
      if (event.key === "ArrowRight") {
        event.preventDefault()
        go(index + 1)
      } else if (event.key === "ArrowLeft") {
        event.preventDefault()
        go(index - 1)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [keyboard, go, index])

  const step = flow.steps[index]!
  const nextStep = flow.steps[index + 1]
  const isLast = index === total - 1
  const everyday = view === "everyday" ? flow.everyday : undefined
  const shownDiagram = useMemo(() => (everyday ? everydayDiagram(diagram, everyday) : diagram), [diagram, everyday])
  // Callouts and code use technical words, so the everyday view leaves them out.
  const state = useMemo(
    () => (everyday ? { ...step.state, say: undefined } : (step.state ?? NO_STATE)),
    [everyday, step.state],
  )
  const spoken = tr((everyday && step.everyday?.body) || step.body)
  useEffect(() => {
    if (!playing) return
    if (index === total - 1) {
      setPlaying(false)
      return
    }
    const id = window.setTimeout(() => moveTo(index + 1), readingMs(spoken ?? ""))
    return () => window.clearTimeout(id)
  }, [playing, index, total, moveTo, spoken])
  // Steps differ in height, so playing off screen would move the page under the reader.
  useEffect(() => {
    if (!playing || !rootRef.current) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) setPlaying(false)
    })
    observer.observe(rootRef.current)
    return () => observer.disconnect()
  }, [playing])
  const flowMoves = flow.steps.some((s) => s.state?.packets?.length)
  const data = useMemo(() => (everyday ? undefined : dataStage(flow, index)), [everyday, flow, index])
  const labelOf = (s: Step) => tr((everyday && s.everyday?.label) || s.label)
  const codeLines = everyday ? undefined : flow.code?.source.replace(/\n$/, "").split("\n")

  return (
    <section
      ref={rootRef}
      className={cn("docframes-player not-prose", className)}
      aria-roledescription="step-by-step explanation"
      aria-label={tr(flow.title)}
    >
      <header className="docframes-player__head">
        <div className="min-w-0">
          <h3 className="docframes-player__title">{tr(flow.title)}</h3>
          {flow.summary ? <p className="docframes-player__summary">{tr(flow.summary)}</p> : null}
        </div>
        <div className="docframes-player__tools">
          {resumeFrom !== null ? (
            <Button variant="outline" size="sm" onClick={() => go(resumeFrom)}>
              {m("resume", { n: resumeFrom + 1 })}
            </Button>
          ) : null}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (!playing && isLast) moveTo(0)
              setPlaying(!playing)
            }}
          >
            {playing ? <Pause /> : <Play />}
            {m(playing ? "autoplayStop" : "autoplay")}
          </Button>
          {flow.everyday ? (
            <div className="docframes-segment" role="group" aria-label={m("view")}>
              {(["technical", "everyday"] as const).map((value) => (
                <button key={value} type="button" aria-pressed={view === value} onClick={() => setView(value)}>
                  {m(`view_${value}`)}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </header>

      <div className="docframes-player__body">
        <div className="docframes-player__stage">
          <Diagram
            diagram={shownDiagram}
            state={state}
            interaction={interaction}
            resolve={resolve}
            mode={mode ?? (reduced ? "still" : "live")}
            onModeChange={setMode}
            keepMotionControls={flowMoves}
            height={height}
            showTitle={false}
            className="docframes-player__diagram"
          />
        </div>

        <div className="docframes-player__panel">
          <StepRail labels={flow.steps.map(labelOf)} index={index} onSelect={go} />

          <div className="docframes-player__narrative" aria-live={playing ? "off" : "polite"}>
            <AnimatePresence mode="wait" custom={direction} initial={false}>
              <motion.div
                key={index}
                custom={direction}
                variants={stepSwap}
                initial={reduced ? false : "enter"}
                animate="center"
                exit="exit"
              >
                <StepView step={step} everyday={Boolean(everyday)} index={index} total={total} />
              </motion.div>
            </AnimatePresence>
          </div>

          {data ? <DataView key={index} stage={data} diagram={diagram} className="docframes-player__data" /> : null}

          {everyday?.breaks ? (
            <p className="docframes-player__breaks">
              <b>{m("analogyBreaks")}</b> {tr(everyday.breaks)}
            </p>
          ) : null}

          {codeLines ? (
            <CodePane lines={codeLines} focus={step.lines} title={flow.code?.title} lang={flow.code?.lang} />
          ) : null}

          <footer className="docframes-player__controls">
            <div className="docframes-player__bar" aria-hidden>
              <span style={{ transform: `scaleX(${(index + 1) / total})` }} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <Button variant="ghost" size="sm" onClick={() => go(index - 1)} disabled={index === 0}>
                <ArrowLeft />
                {m("back")}
              </Button>
              <span className="hidden items-center gap-1 text-xs text-subtle sm:inline-flex" aria-hidden>
                <Kbd>←</Kbd>
                <Kbd>→</Kbd>
              </span>
              {!isLast ? (
                <Button size="sm" onClick={() => go(index + 1)} className="min-w-0 shrink">
                  <span className="truncate">{m("nextStep", { label: labelOf(nextStep!) })}</span>
                  <ArrowRight />
                </Button>
              ) : nextLesson ? (
                <Button size="sm" asChild className="min-w-0 shrink">
                  <a href={nextLesson.href}>
                    <span className="truncate">{m("nextLesson", { label: nextLesson.label })}</span>
                    <ArrowRight />
                  </a>
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={() => go(0)}>
                  <RotateCcw />
                  {m("restart")}
                </Button>
              )}
            </div>
          </footer>
        </div>
      </div>
    </section>
  )
}

function StepRail({ labels, index, onSelect }: { labels: string[]; index: number; onSelect: (i: number) => void }) {
  const { m } = useT()
  return (
    <ol className="docframes-rail" aria-label={m("progress")}>
      {labels.map((label, i) => (
        <li key={i}>
          <button
            type="button"
            onClick={() => onSelect(i)}
            aria-current={i === index ? "step" : undefined}
            data-state={i < index ? "past" : i === index ? "current" : "future"}
            title={`${i + 1}. ${label}`}
          >
            <span className="sr-only">
              {i + 1}. {label}
            </span>
          </button>
        </li>
      ))}
    </ol>
  )
}

function StepView({ step, everyday, index, total }: { step: Step; everyday: boolean; index: number; total: number }) {
  const { tr, m } = useT()
  if (everyday && step.everyday) {
    return (
      <div className="docframes-step">
        <p className="docframes-step__meta">
          <span>{m("stepOf", { n: index + 1, total })}</span>
          <span aria-hidden>·</span>
          <span>{tr(step.label)}</span>
        </p>
        <h4 className="docframes-step__label">{tr(step.everyday.label ?? step.label)}</h4>
        <RichText text={tr(step.everyday.body)} className="docframes-step__body" />
      </div>
    )
  }
  return (
    <div className="docframes-step">
      <p className="docframes-step__meta">
        <span>{m("stepOf", { n: index + 1, total })}</span>
        <span aria-hidden>·</span>
        <span className="docframes-step__kind" data-kind={step.kind}>
          {m(`stepKind_${step.kind}`)}
        </span>
        {step.claim ? <ClaimTag level={step.claim} /> : null}
      </p>
      <h4 className="docframes-step__label">{tr(step.label)}</h4>
      {step.body ? <RichText text={tr(step.body)} className="docframes-step__body" /> : null}
      {step.analogy ? (
        <div className="docframes-step__analogy">
          <span className="docframes-step__analogy-icon">
            <Icon name={step.analogy.icon ?? "lightbulb"} size={16} />
          </span>
          <div>
            <p className="docframes-step__analogy-label">{m("analogy")}</p>
            <p>{tr(step.analogy.text)}</p>
          </div>
        </div>
      ) : null}
      {step.facts?.length ? (
        <dl className="docframes-step__facts">
          {step.facts.map((f, i) => (
            <div key={i}>
              <dt>{tr(f.label)}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {step.note ? (
        <aside className="docframes-step__note">
          {step.note.title ? <p className="font-medium">{tr(step.note.title)}</p> : null}
          <p>{tr(step.note.text)}</p>
        </aside>
      ) : null}
      <Sources sources={step.sources} />
    </div>
  )
}

function CodePane({ lines, focus, title, lang }: { lines: string[]; focus?: number[]; title?: string; lang?: string }) {
  const focused = new Set(focus ?? [])
  return (
    <div className="docframes-code" data-focus={focused.size > 0 || undefined}>
      {title || lang ? (
        <div className="docframes-code__title">
          <span>{title}</span>
          <span>{lang}</span>
        </div>
      ) : null}
      <pre>
        <code>
          {lines.map((line, i) => (
            <span key={i} className="docframes-code__line" data-focus={focused.has(i + 1) || undefined}>
              <span className="docframes-code__num" aria-hidden>
                {i + 1}
              </span>
              {line || " "}
              {"\n"}
            </span>
          ))}
        </code>
      </pre>
    </div>
  )
}
