import type { Flow } from "@docframes/flow/schema"
import { t, type Locale } from "@docframes/i18n"

/** Pure timing for flow videos: no React, no Remotion. Used by the player, the renderer and the captions. */

export const FPS = 30
/** Words a learner reads per second. Slow on purpose: they also watch the diagram. */
const WORDS_PER_SECOND = 3.4
const INTRO_SECONDS = 3
const MIN_STEP_SECONDS = 4
const MAX_STEP_SECONDS = 20

/** Design sizes. Rendered at 1.5x for Full HD; the player scales them to the page. */
export const FORMATS = {
  landscape: { width: 1280, height: 720 },
  portrait: { width: 720, height: 1280 },
} as const
export type VideoFormat = keyof typeof FORMATS

export const compositionId = (flow: string, format: VideoFormat) => `${flow}-${format}`

export type Scene = {
  /** Step index in the flow; -1 is the title card. */
  step: number
  label: string
  from: number
  duration: number
}

export type Timeline = { scenes: Scene[]; durationInFrames: number }

const words = (text: string | undefined) => text?.split(/\s+/).filter(Boolean).length ?? 0

/** One intro scene, then one scene per step, each as long as its text takes to read. */
export function buildTimeline(flow: Flow, locale: Locale): Timeline {
  const scenes: Scene[] = []
  let from = 0
  const push = (step: number, label: string, seconds: number) => {
    const duration = Math.round(seconds * FPS)
    scenes.push({ step, label, from, duration })
    from += duration
  }

  push(-1, t(flow.title, locale), INTRO_SECONDS)
  flow.steps.forEach((step, i) => {
    const count = words(t(step.label, locale)) + words(t(step.body, locale)) + words(t(step.analogy?.text, locale))
    const estimate = Math.min(Math.max(1.5 + count / WORDS_PER_SECOND, MIN_STEP_SECONDS), MAX_STEP_SECONDS)
    push(i, t(step.label, locale), step.seconds ?? estimate)
  })
  return { scenes, durationInFrames: from }
}

export function sceneAt(timeline: Timeline, frame: number): Scene {
  return timeline.scenes.findLast((s) => frame >= s.from) ?? timeline.scenes[0]!
}

/** A frame near the end of a step, when every element of it is on screen. `step` is 1-based; 0 is the title card. */
export function stillFrame(timeline: Timeline, step: number): number {
  const scene = timeline.scenes[step]
  if (!scene) throw new Error(`Step ${step} does not exist. This flow has steps 1-${timeline.scenes.length - 1} (0 = title card).`)
  return scene.from + scene.duration - 10
}

const pad = (n: number, width = 2) => String(n).padStart(width, "0")

function timestamp(frame: number) {
  const ms = Math.round((frame / FPS) * 1000)
  return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)},${pad(ms % 1000, 3)}`
}

const plain = (text: string) => text.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/`([^`]+)`/g, "$1")

/** Subtitles (.srt): the label, then the body sentence by sentence, timed by length. */
export function buildSrt(flow: Flow, locale: Locale): string {
  const cues: { from: number; to: number; text: string }[] = []
  for (const scene of buildTimeline(flow, locale).scenes) {
    const step = flow.steps[scene.step]
    const sentences = plain(t(step?.body, locale) ?? "")
      .split(/\n\s*\n|(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean)
    const parts = [scene.label, ...sentences]
    const total = parts.reduce((n, p) => n + words(p), 0)
    let from = scene.from
    for (const text of parts) {
      const to = from + (scene.duration * words(text)) / total
      cues.push({ from, to, text })
      from = to
    }
  }
  return cues.map((c, i) => `${i + 1}\n${timestamp(c.from)} --> ${timestamp(c.to)}\n${c.text}\n`).join("\n")
}
