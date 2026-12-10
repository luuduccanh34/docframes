import type { CSSProperties } from "react"
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion"
import type { DiagramIR } from "@docframes/diagram"
import { ClaimTag, inline } from "@docframes/flow"
import { dataStage } from "@docframes/flow/data"
import type { Flow, Step } from "@docframes/flow/schema"
import { message, t, type Locale } from "@docframes/i18n"
import { LocaleProvider } from "@docframes/i18n/react"
import { Icon } from "@docframes/icons"
import { duration, ease } from "@docframes/tokens"
import { DiagramFrame } from "./DiagramFrame"
import { buildTimeline, FPS, sceneAt } from "./timeline"

export type FlowVideoProps = {
  flow: Flow
  diagram: DiagramIR
  locale: Locale
  /** prefers-reduced-motion: cuts instead of moves, packets stand still. */
  reduced?: boolean
  /** Draw the step rail inside the picture. Off in the player, which has its own. */
  rail?: boolean
}

const standard = Easing.bezier(...ease.standard)
const PANEL_W = 480
const PORTRAIT_STAGE_H = 620
const CODE_H = 170

/** The composition: diagram on one side, the step's text on the other. A pure function of the frame. */
export function FlowVideo({ flow, diagram, locale, reduced = false, rail = false }: FlowVideoProps) {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()
  const portrait = height > width
  const timeline = buildTimeline(flow, locale)
  const scene = sceneAt(timeline, frame)
  const local = frame - scene.from
  const step = flow.steps[scene.step]
  const isLast = scene.step === flow.steps.length - 1

  const over = (seconds: number, delay = 0) =>
    reduced
      ? 1
      : interpolate(local - delay * FPS, [0, seconds * FPS], [0, 1], {
          easing: standard,
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
  const leave =
    isLast || reduced
      ? 1
      : interpolate(local, [scene.duration - duration.instant * FPS, scene.duration], [1, 0], { extrapolateLeft: "clamp" })

  const code = step?.lines?.length && flow.code ? flow.code : undefined
  const stage = portrait
    ? { w: width, h: PORTRAIT_STAGE_H }
    : { w: width - PANEL_W, h: height - (code ? CODE_H : 0) }

  return (
    <LocaleProvider locale={locale}>
      <div className="lv" data-portrait={portrait || undefined} style={{ width, height }}>
        <div className="lv-stage" style={portrait ? { height: PORTRAIT_STAGE_H } : { width: width - PANEL_W }}>
          <DiagramFrame
            diagram={diagram}
            previous={scene.step > 0 ? flow.steps[scene.step - 1]?.state : undefined}
            state={step?.state}
            progress={scene.step < 0 ? 1 : over(duration.slow)}
            frame={local}
            locale={locale}
            size={stage}
            still={reduced}
          />
          {code && !portrait ? <Code source={code.source} title={code.title} lines={step!.lines!} /> : null}
        </div>

        <div className="lv-panel">
          {step ? (
            <>
              <p className="lv-panel__flow">{t(flow.title, locale)}</p>
              <div
                className="lv-step"
                style={{ opacity: over(duration.fast) * leave, transform: `translateX(${12 * (1 - over(duration.fast))}px)` }}
              >
                <StepText flow={flow} step={step} index={scene.step} total={flow.steps.length} locale={locale} appear={over} />
              </div>
            </>
          ) : (
            <div className="lv-intro" style={{ opacity: over(duration.base) * leave }}>
              <h1>{t(flow.title, locale)}</h1>
              {flow.summary ? <p>{t(flow.summary, locale)}</p> : null}
            </div>
          )}
          {rail ? (
            <div className="lv-rail">
              {timeline.scenes.slice(1).map((s) => (
                <i key={s.step}>
                  <b style={{ transform: `scaleX(${Math.min(Math.max((frame - s.from) / s.duration, 0), 1)})` }} />
                </i>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </LocaleProvider>
  )
}

type Appear = (seconds: number, delay?: number) => number

function StepText({ flow, step, index, total, locale, appear }: { flow: Flow; step: Step; index: number; total: number; locale: Locale; appear: Appear }) {
  const paragraphs = (t(step.body, locale) ?? "").split(/\n\s*\n/).filter((p) => p.trim())
  const analogy = t(step.analogy?.text, locale)
  // Tables are for the page, where they can be read at leisure. The video keeps the operation and the row counts.
  const data = dataStage(flow, index)
  // Long steps get smaller text instead of running off the frame.
  const length = paragraphs.join("").length + (analogy?.length ?? 0) * 0.8
  const size = length > 620 ? 17 : length > 460 ? 19 : 21
  // rise-in (M02), one block after the other.
  const rise = (i: number): CSSProperties => {
    const p = appear(duration.base, 0.15 + i * 0.35)
    return { opacity: p, transform: `translateY(${8 * (1 - p)}px)` }
  }
  return (
    <div style={{ fontSize: size }}>
      <p className="lv-step__meta">
        {message(locale, "stepOf", { n: index + 1, total })} · <b>{message(locale, `stepKind_${step.kind}`)}</b>
        {step.claim ? <ClaimTag level={step.claim} /> : null}
      </p>
      <h2 className="lv-step__label">{t(step.label, locale)}</h2>
      {paragraphs.map((p, i) => (
        <p key={i} className="lv-step__body" style={rise(i)}>
          {inline(p)}
        </p>
      ))}
      {analogy ? (
        <div className="lv-step__analogy" style={rise(paragraphs.length)}>
          <Icon name={step.analogy?.icon ?? "lightbulb"} size={20} />
          <p>{analogy}</p>
        </div>
      ) : null}
      {data ? (
        <p className="lv-step__data" style={rise(paragraphs.length)}>
          {t(data.op, locale)}
          <b>
            {data.input ? `${data.input.rows.length} → ` : null}
            {message(locale, "rows", { n: data.output.rows.length })}
          </b>
        </p>
      ) : null}
      {step.facts?.length ? (
        <dl className="lv-step__facts" style={rise(paragraphs.length + (analogy ? 1 : 0))}>
          {step.facts.map((f, i) => (
            <div key={i}>
              <dt>{t(f.label, locale)}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  )
}

const CODE_LINES = 5

/** A window of the code around the focused lines (line-focus, M13). */
function Code({ source, title, lines }: { source: string; title?: string; lines: number[] }) {
  const all = source.replace(/\n$/, "").split("\n")
  const first = Math.min(...lines)
  const last = Math.max(...lines)
  const center = Math.floor((first + Math.min(last, first + CODE_LINES - 1)) / 2)
  const start = Math.max(1, Math.min(center - Math.floor(CODE_LINES / 2), all.length - CODE_LINES + 1))
  return (
    <div className="lv-code" style={{ height: CODE_H }}>
      <p className="lv-code__title">{title}</p>
      {all.slice(start - 1, start - 1 + CODE_LINES).map((line, i) => {
        const n = start + i
        return (
          <pre key={n} data-focus={lines.includes(n) || undefined}>
            <span>{n}</span>
            {line || " "}
          </pre>
        )
      })}
    </div>
  )
}
