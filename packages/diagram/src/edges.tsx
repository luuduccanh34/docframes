"use client"

import { useEffect, useRef } from "react"
import { BaseEdge, EdgeLabelRenderer, getSmoothStepPath, type Edge, type EdgeProps } from "@xyflow/react"
import { PACKET_SECONDS } from "@docframes/motion"
import type { EdgeVariant } from "./schema"
import type { ElementStatus } from "./resolve"

export type DocframesEdgeData = {
  variant: EdgeVariant
  status: ElementStatus
  label?: string
  packet: boolean
  live: boolean
  /** Packets freeze where they are. */
  paused: boolean
  markerId: string
}
export type DocframesFlowEdge = Edge<DocframesEdgeData, "docframes">

export function DocframesEdge(props: EdgeProps<DocframesFlowEdge>) {
  const { id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data } = props
  const [path, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    borderRadius: 12,
    offset: 18,
  })
  const ref = useRef<SVGGElement>(null)
  const moving = Boolean(data?.packet && data.live)
  const paused = Boolean(data?.paused)
  useEffect(() => {
    const svg = ref.current?.ownerSVGElement
    if (!svg || !moving) return
    if (paused) svg.pauseAnimations()
    else svg.unpauseAnimations()
  }, [moving, paused])
  if (!data) return null
  // Packets of a step make their edge "lit" (see resolveState). Packets of a standalone diagram don't: nothing is in focus there.
  const active = data.status === "lit"
  const marker = `url(#${data.markerId}-${active ? "active" : "idle"})`

  return (
    <g ref={ref} className="docframes-edge" data-variant={data.variant} data-status={data.status} data-active={active || undefined}>
      <BaseEdge id={id} path={path} markerEnd={marker} className="docframes-edge__path" />
      {moving ? (
        <circle r={4} className="docframes-packet">
          <animateMotion dur={`${PACKET_SECONDS}s`} repeatCount="indefinite" path={path} />
        </circle>
      ) : null}
      {data.label ? (
        <EdgeLabelRenderer>
          <span
            className="docframes-edge__label nodrag nopan"
            data-status={data.status}
            data-active={active || undefined}
            style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
          >
            {data.label}
          </span>
        </EdgeLabelRenderer>
      ) : null}
    </g>
  )
}

export const edgeTypes = { docframes: DocframesEdge }

/** Arrowhead markers styled by CSS (presentation attributes can't use CSS variables). */
export function EdgeMarkers({ id }: { id: string }) {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
      <defs>
        {(["idle", "active"] as const).map((kind) => (
          <marker
            key={kind}
            id={`${id}-${kind}`}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 9 5 L 0 9 z" className={`docframes-marker docframes-marker--${kind}`} />
          </marker>
        ))}
      </defs>
    </svg>
  )
}
