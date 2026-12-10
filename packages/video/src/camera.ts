import type { DiagramIR } from "@docframes/diagram"
import type { Box, Layout } from "@docframes/diagram/layout"
import { edgeId, type DiagramState } from "@docframes/diagram/schema"

/** camera-focus (M15): which part of the diagram the frame shows. x/y is the center in diagram units, k the zoom. */
export type Camera = { x: number; y: number; k: number }
export type Size = { w: number; h: number }

const MAX_ZOOM = 1.15
const FOCUS_ZOOM = 1.6
const PAD = 36

function bounds(boxes: Box[]): Box {
  const x = Math.min(...boxes.map((b) => b.x))
  const y = Math.min(...boxes.map((b) => b.y))
  return {
    x,
    y,
    w: Math.max(...boxes.map((b) => b.x + b.w)) - x,
    h: Math.max(...boxes.map((b) => b.y + b.h)) - y,
  }
}

const zoomToFit = (box: Box, view: Size) => Math.min(view.w / (box.w + PAD * 2), view.h / (box.h + PAD * 2))

/** Keep the view inside the diagram so a focused corner doesn't leave half the frame empty. */
function clampCenter(center: number, start: number, length: number, visible: number) {
  if (visible >= length + PAD * 2) return start + length / 2
  return Math.min(Math.max(center, start - PAD + visible / 2), start + length + PAD - visible / 2)
}

export function cameraFor(diagram: DiagramIR, layout: Layout, state: DiagramState | undefined, view: Size): Camera {
  const all = bounds([...Object.values(layout.nodes), ...Object.values(layout.groups)])
  const overview = Math.min(zoomToFit(all, view), MAX_ZOOM)

  const focus = new Set([...(state?.lit ?? []), ...(state?.found ?? []), ...(state?.say ?? []).map((s) => s.target)])
  const moving = new Set([...(state?.packets ?? []), ...(state?.lit ?? [])])
  for (const edge of diagram.edges) {
    if (!moving.has(edgeId(edge))) continue
    focus.add(edge.from)
    focus.add(edge.to)
  }
  const boxes = [...focus].flatMap((id) => layout.nodes[id] ?? layout.groups[id] ?? [])
  if (!boxes.length) return { x: all.x + all.w / 2, y: all.y + all.h / 2, k: overview }

  const box = bounds(boxes)
  const k = Math.max(overview, Math.min(zoomToFit(box, view), overview * FOCUS_ZOOM, MAX_ZOOM))
  return {
    x: clampCenter(box.x + box.w / 2, all.x, all.w, view.w / k),
    y: clampCenter(box.y + box.h / 2, all.y, all.h, view.h / k),
    k,
  }
}

export function mixCamera(a: Camera, b: Camera, p: number): Camera {
  const mix = (from: number, to: number) => from + (to - from) * p
  return { x: mix(a.x, b.x), y: mix(a.y, b.y), k: Math.exp(mix(Math.log(a.k), Math.log(b.k))) }
}
