"use client"

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from "react"
import { Player, type PlayerRef } from "@remotion/player"
import { useReducedMotion } from "motion/react"
import { Maximize, Pause, Play } from "lucide-react"
import type { DiagramIR } from "@docframes/diagram"
import type { Flow } from "@docframes/flow/schema"
import { useT } from "@docframes/i18n/react"
import { FlowVideo } from "./FlowVideo"
import { buildTimeline, FORMATS, FPS, sceneAt, type VideoFormat } from "./timeline"

export type FlowPlayerProps = {
  flow: Flow
  diagram: DiagramIR
  format: VideoFormat
  /** Element that goes full screen (picture + controls). */
  container: RefObject<HTMLElement | null>
}

const SPEEDS = [1, 1.5, 2, 0.75]
/** Far enough in for the title card to be visible before anyone presses play. */
const POSTER_FRAME = 20

const clock = (frame: number) => {
  const s = Math.floor(frame / FPS)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

/** Remotion Player with Docframes controls: play, chapters (one per step), speed, full screen. Never autoplays. */
export default function FlowPlayer({ flow, diagram, format, container }: FlowPlayerProps) {
  const { locale, m } = useT()
  const reduced = useReducedMotion() ?? false
  const player = useRef<PlayerRef>(null)
  const [frame, setFrame] = useState(POSTER_FRAME)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const timeline = useMemo(() => buildTimeline(flow, locale), [flow, locale])
  const inputProps = useMemo(() => ({ flow, diagram, locale, reduced }), [flow, diagram, locale, reduced])
  const last = timeline.durationInFrames - 1
  const scene = sceneAt(timeline, frame)
  const { width, height } = FORMATS[format]

  useEffect(() => {
    const p = player.current
    if (!p) return
    const onFrame = (e: { detail: { frame: number } }) => setFrame(e.detail.frame)
    const onPlay = () => setPlaying(true)
    const onPause = () => setPlaying(false)
    p.addEventListener("frameupdate", onFrame)
    p.addEventListener("play", onPlay)
    p.addEventListener("pause", onPause)
    p.addEventListener("ended", onPause)
    return () => {
      p.removeEventListener("frameupdate", onFrame)
      p.removeEventListener("play", onPlay)
      p.removeEventListener("pause", onPause)
      p.removeEventListener("ended", onPause)
    }
  }, [])

  const toggle = () => {
    if (!playing && frame >= last) player.current?.seekTo(0)
    player.current?.toggle()
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== " ") return
    event.preventDefault()
    toggle()
  }
  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void container.current?.requestFullscreen()
  }

  const chapter = scene.step < 0 ? m("intro") : `${scene.step + 1}. ${scene.label}`
  return (
    <>
      {/* Mouse shortcut only; the play button below is the accessible control. */}
      <div className="docframes-video__stage" style={{ aspectRatio: `${width} / ${height}` }} onClick={toggle}>
        <Player
          ref={player}
          component={FlowVideo}
          inputProps={inputProps}
          durationInFrames={timeline.durationInFrames}
          fps={FPS}
          compositionWidth={width}
          compositionHeight={height}
          initialFrame={POSTER_FRAME}
          playbackRate={speed}
          moveToBeginningWhenEnded={false}
          spaceKeyToPlayOrPause={false}
          style={{ width: "100%", height: "100%" }}
        />
      </div>
      <div className="docframes-video__track">
        {timeline.scenes.map((s) => (
          <i key={s.step} style={{ flexGrow: s.duration, flexBasis: 0 }}>
            <b style={{ transform: `scaleX(${Math.min(Math.max((frame - s.from) / s.duration, 0), 1)})` }} />
          </i>
        ))}
        <input
          type="range"
          min={0}
          max={last}
          step={1}
          value={frame}
          aria-label={m("timeline")}
          aria-valuetext={`${clock(frame)}, ${chapter}`}
          onChange={(e) => player.current?.seekTo(Number(e.target.value))}
          onKeyDown={(e) => {
            // Arrows move by a second, not by a frame.
            const delta = { ArrowLeft: -FPS, ArrowRight: FPS }[e.key]
            if (!delta) return onKeyDown(e)
            e.preventDefault()
            player.current?.seekTo(Math.min(Math.max(frame + delta, 0), last))
          }}
        />
      </div>
      <div className="docframes-video__controls">
        <button type="button" className="docframes-icon-btn" onClick={toggle} aria-label={playing ? m("pause") : m("play")}>
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <span className="docframes-video__time">
          {clock(frame)} / {clock(timeline.durationInFrames)}
        </span>
        <span className="docframes-video__chapter" title={chapter}>
          {chapter}
        </span>
        <button
          type="button"
          className="docframes-video__speed"
          aria-label={`${m("speed")}: ${speed}×`}
          onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!)}
        >
          {speed}×
        </button>
        {/* iPhone Safari has no element full screen. This component only renders in the browser, so document exists. */}
        {document.fullscreenEnabled ? (
          <button type="button" className="docframes-icon-btn" onClick={toggleFullscreen} aria-label={m("fullscreen")}>
            <Maximize size={15} />
          </button>
        ) : null}
      </div>
    </>
  )
}
