"use client"

import { lazy, Suspense, useEffect, useRef, useState } from "react"
import { useT } from "@docframes/i18n/react"
import type { FlowPlayerProps } from "./Player"

export { buildSrt, buildTimeline, FORMATS, FPS, type Scene, type Timeline, type VideoFormat } from "./timeline"

const Player = lazy(() => import("./Player"))

/**
 * A flow as a video in the page. Remotion is only downloaded when the player comes near the screen,
 * so pages that don't reach it pay nothing.
 */
export function FlowVideo({ flow, diagram }: Pick<FlowPlayerProps, "flow" | "diagram">) {
  const { m, tr } = useT()
  const ref = useRef<HTMLElement>(null)
  const [near, setNear] = useState(false)
  const [portrait, setPortrait] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const seen = new IntersectionObserver(([entry]) => entry?.isIntersecting && setNear(true), { rootMargin: "400px" })
    // The landscape picture gets too small to read on a phone; switch to the portrait composition.
    const size = new ResizeObserver(([entry]) => entry && setPortrait(entry.contentRect.width < 560))
    seen.observe(el)
    size.observe(el)
    return () => {
      seen.disconnect()
      size.disconnect()
    }
  }, [])

  const format = portrait ? "portrait" : "landscape"
  const placeholder = <div className="docframes-video__stage" style={{ aspectRatio: portrait ? "9 / 16" : "16 / 9" }} />
  return (
    <section ref={ref} className="docframes-video not-prose" aria-label={`${m("video")}: ${tr(flow.title)}`}>
      {near ? (
        <Suspense fallback={placeholder}>
          <Player key={format} flow={flow} diagram={diagram} format={format} container={ref} />
        </Suspense>
      ) : (
        placeholder
      )}
    </section>
  )
}
