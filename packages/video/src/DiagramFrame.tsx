import { useMemo, type CSSProperties } from "react"
import { getSmoothStepPath, Position } from "@xyflow/react"
import { Check } from "lucide-react"
import type { DiagramIR } from "@docframes/diagram"
import { computeLayout, edgeSides, type Box, type Side } from "@docframes/diagram/layout"
import { resolveState, type ElementStatus } from "@docframes/diagram/resolve"
import { edgeId, type DiagramState, type EdgeVariant } from "@docframes/diagram/schema"
import { t, type Locale } from "@docframes/i18n"
import { Icon, iconForKind } from "@docframes/icons"
import { DIM_OPACITY, PACKET_SECONDS } from "@docframes/motion"
import { cameraFor, mixCamera, type Size } from "./camera"
import { FPS } from "./timeline"

/**
 * One frame of a diagram. The interactive renderer (React Flow + CSS transitions) can't be used in a video:
 * every pixel must depend only on the frame number. Same layout, colors and motion numbers, computed per frame.
 */
export type DiagramFrameProps = {
  diagram: DiagramIR
  /** State of the previous scene, blended into `state` by `progress` (0 to 1). */
  previous: DiagramState | undefined
  state: DiagramState | undefined
  progress: number
  /** Frames since the scene started; drives packets. */
  frame: number
  locale: Locale
  size: Size
  /** Reduced motion: no moving packets. */
  still: boolean
}

const positions = { top: Position.Top, right: Position.Right, bottom: Position.Bottom, left: Position.Left }
/** Same numbers as .docframes-edge in @docframes/diagram/styles.css. */
const edgeLook: Record<EdgeVariant, { color: string; width: number; dash?: string }> = {
  default: { color: "var(--edge)", width: 1.25 },
  data: { color: "var(--edge)", width: 1.6 },
  control: { color: "var(--edge)", width: 1.25, dash: "4 3" },
  dashed: { color: "var(--subtle-foreground)", width: 1.25, dash: "6 5" },
  emphasis: { color: "var(--foreground)", width: 2 },
}
const opacityOf: Record<ElementStatus, number> = { normal: 1, lit: 1, found: 1, dim: DIM_OPACITY }

function anchor(box: Box, side: Side) {
  return {
    x: side === "left" ? box.x : side === "right" ? box.x + box.w : box.x + box.w / 2,
    y: side === "top" ? box.y : side === "bottom" ? box.y + box.h : box.y + box.h / 2,
  }
}

export function DiagramFrame({ diagram, previous, state, progress, frame, locale, size, still }: DiagramFrameProps) {
  const layout = useMemo(() => computeLayout(diagram), [diagram])
  const before = useMemo(() => resolveState(diagram, previous), [diagram, previous])
  const after = useMemo(() => resolveState(diagram, state), [diagram, state])
  const camera = mixCamera(cameraFor(diagram, layout, previous, size), cameraFor(diagram, layout, state, size), progress)

  const mix = (value: (r: typeof after) => number) => value(before) * (1 - progress) + value(after) * progress
  const opacity = (id: string) => mix((r) => (r.hidden(id) ? 0 : opacityOf[r.status(id)]))
  const amount = (id: string, status: ElementStatus) => mix((r) => (r.status(id) === status ? 1 : 0))
  const blend = (from: string, to: string, p: number) => `color-mix(in oklch, ${to} ${(p * 100).toFixed(1)}%, ${from})`

  const edges = diagram.edges.map((edge) => {
    const id = edgeId(edge)
    const sides = edgeSides(edge, layout, diagram.layout.direction)
    const source = anchor(layout.nodes[edge.from]!, sides.source)
    const target = anchor(layout.nodes[edge.to]!, sides.target)
    const [path, labelX, labelY] = getSmoothStepPath({
      sourceX: source.x,
      sourceY: source.y,
      targetX: target.x,
      targetY: target.y,
      sourcePosition: positions[sides.source],
      targetPosition: positions[sides.target],
      borderRadius: 12,
      offset: 18,
    })
    return { id, edge, path, labelX, labelY, lit: amount(id, "lit"), opacity: opacity(id) }
  })

  const packetAt = ((frame / FPS) % PACKET_SECONDS) / PACKET_SECONDS

  return (
    <div className="lv-canvas" style={{ width: size.w, height: size.h }}>
      <div
        className="lv-world"
        style={{
          transform: `translate(${size.w / 2}px, ${size.h / 2}px) scale(${camera.k}) translate(${-camera.x}px, ${-camera.y}px)`,
        }}
      >
        {diagram.groups.map((group) => {
          const box = layout.groups[group.id]
          if (!box) return null
          return (
            <div
              key={group.id}
              className="lv-group"
              data-variant={group.variant}
              style={{
                ...place(box),
                opacity: opacity(group.id),
                borderColor: blend(group.variant === "stage" ? "var(--border)" : "var(--border-strong)", "var(--accent-strong)", amount(group.id, "lit")),
              }}
            >
              <span>{t(group.label, locale)}</span>
            </div>
          )
        })}

        <svg className="lv-edges" width="1" height="1" aria-hidden>
          {edges.map(({ id, edge, path, lit, opacity }) => {
            const idle = edgeLook[edge.variant]
            const color = blend(idle.color, "var(--edge-active)", lit)
            return (
              <g key={id} style={{ opacity, color }}>
                <marker
                  id={`lv-${diagram.id}-${id.replace(/\W+/g, "_")}`}
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 9 5 L 0 9 z" style={{ fill: color }} />
                </marker>
                <path
                  d={path}
                  markerEnd={`url(#lv-${diagram.id}-${id.replace(/\W+/g, "_")})`}
                  style={{
                    fill: "none",
                    stroke: color,
                    strokeWidth: idle.width + (2 - idle.width) * lit,
                    strokeDasharray: idle.dash,
                  }}
                />
              </g>
            )
          })}
        </svg>

        {edges.map(({ id, edge, path, labelX, labelY, lit, opacity }) => (
          <div key={id}>
            {edge.label ? (
              <span
                className="lv-edge-label"
                style={{
                  transform: `translate(${labelX}px, ${labelY}px) translate(-50%, -50%)`,
                  opacity,
                  color: blend("var(--muted-foreground)", "var(--accent-soft-foreground)", lit),
                  borderColor: blend("var(--border)", "var(--accent-strong)", lit),
                }}
              >
                {t(edge.label, locale)}
              </span>
            ) : null}
            {after.hasPacket(id) && !still ? (
              <span
                className="lv-packet"
                style={{ offsetPath: `path("${path}")`, offsetDistance: `${packetAt * 100}%`, opacity: progress }}
              />
            ) : null}
          </div>
        ))}

        {diagram.nodes.map((node) => {
          const lit = amount(node.id, "lit")
          const found = amount(node.id, "found")
          const sublabel = t(node.sublabel, locale)
          const border = blend("color-mix(in oklch, var(--kind-ink) 45%, var(--kind-tint))", "var(--accent-strong)", lit)
          return (
            <div
              key={node.id}
              className="lv-node"
              data-emphasis={node.emphasis || undefined}
              style={
                {
                  "--kind-tint": `var(--kind-${node.kind}-tint)`,
                  "--kind-ink": `var(--kind-${node.kind}-ink)`,
                  ...place(layout.nodes[node.id]!),
                  opacity: opacity(node.id),
                  borderColor: blend(border, "var(--success)", found),
                  boxShadow: `0 0 0 ${lit}px var(--accent-strong)`,
                } as CSSProperties
              }
            >
              <span className="lv-node__icon">
                <Icon name={node.icon ?? iconForKind(node.kind)} size={18} />
              </span>
              <span className="lv-node__text">
                <span className="lv-node__label">{t(node.label, locale)}</span>
                {sublabel ? <span className="lv-node__sublabel">{sublabel}</span> : null}
              </span>
              {found > 0 ? (
                <span className="lv-node__found" style={{ opacity: found }}>
                  <Check size={12} strokeWidth={2.5} />
                </span>
              ) : null}
            </div>
          )
        })}

        {/* Bubbles last, so no node covers them. */}
        {diagram.nodes.map((node) => {
          const says = after.say(node.id)
          const box = layout.nodes[node.id]!
          if (!says?.length || after.hidden(node.id)) return null
          return (
            <span
              key={node.id}
              className="lv-say"
              style={{
                transform: `translate(${box.x + box.w / 2}px, ${box.y - 8}px) translate(-50%, -100%) scale(${0.96 + 0.04 * progress})`,
                opacity: progress,
              }}
            >
              {says.map((s, i) => (
                <span key={i}>{t(s.text, locale)}</span>
              ))}
            </span>
          )
        })}
      </div>
    </div>
  )
}

const place = (box: Box): CSSProperties => ({ left: box.x, top: box.y, width: box.w, height: box.h })
