import dagre from "@dagrejs/dagre"
import type { Diagram, DiagramEdge } from "./schema"

export const NODE_W = 200
export const NODE_H = 64
const COL_W = 260
const ROW_H = 124
const GROUP_PAD = 20
const GROUP_LABEL = 26

export type Box = { x: number; y: number; w: number; h: number }
export type Side = "top" | "right" | "bottom" | "left"

export type Layout = {
  nodes: Record<string, Box>
  groups: Record<string, Box>
}

/** Positions for every node (top-left) and group bounding box. Pure, no React. */
export function computeLayout(diagram: Diagram): Layout {
  const nodes: Record<string, Box> = {}

  if (diagram.layout.mode === "grid") {
    for (const node of diagram.nodes) {
      const pos = node.pos ?? { col: 0, row: 0 }
      nodes[node.id] = { x: pos.col * COL_W, y: pos.row * ROW_H, w: NODE_W, h: NODE_H }
    }
  } else {
    const g = new dagre.graphlib.Graph({ compound: true })
    g.setGraph({ rankdir: diagram.layout.direction, nodesep: 40, ranksep: 88, marginx: 0, marginy: 0 })
    g.setDefaultEdgeLabel(() => ({}))
    for (const group of diagram.groups) g.setNode(`group:${group.id}`, {})
    for (const group of diagram.groups) if (group.parent) g.setParent(`group:${group.id}`, `group:${group.parent}`)
    for (const node of diagram.nodes) {
      g.setNode(node.id, { width: NODE_W, height: NODE_H })
      if (node.group) g.setParent(node.id, `group:${node.group}`)
    }
    for (const edge of diagram.edges) g.setEdge(edge.from, edge.to)
    dagre.layout(g)
    for (const node of diagram.nodes) {
      const n = g.node(node.id)
      nodes[node.id] = { x: n.x - NODE_W / 2, y: n.y - NODE_H / 2, w: NODE_W, h: NODE_H }
    }
  }

  // a group wraps its own nodes and the boxes of its child groups
  const groups: Record<string, Box> = {}
  const boxOf = (id: string, seen: string[] = []): Box | undefined => {
    if (id in groups) return groups[id]
    if (seen.includes(id)) return undefined
    const members = [
      ...diagram.nodes.filter((n) => n.group === id).map((n) => nodes[n.id]!),
      ...diagram.groups.filter((c) => c.parent === id).flatMap((c) => boxOf(c.id, [...seen, id]) ?? []),
    ]
    if (!members.length) return undefined
    const minX = Math.min(...members.map((b) => b.x))
    const minY = Math.min(...members.map((b) => b.y))
    const maxX = Math.max(...members.map((b) => b.x + b.w))
    const maxY = Math.max(...members.map((b) => b.y + b.h))
    return (groups[id] = {
      x: minX - GROUP_PAD,
      y: minY - GROUP_PAD - GROUP_LABEL,
      w: maxX - minX + GROUP_PAD * 2,
      h: maxY - minY + GROUP_PAD * 2 + GROUP_LABEL,
    })
  }
  for (const group of diagram.groups) boxOf(group.id)

  return { nodes, groups }
}

/** Choose which sides of the two boxes an edge leaves and enters, unless the IR pins them. */
export function edgeSides(edge: DiagramEdge, layout: Layout, direction: "LR" | "TB"): { source: Side; target: Side } {
  const a = layout.nodes[edge.from]
  const b = layout.nodes[edge.to]
  if (!a || !b) return { source: "right", target: "left" }
  const dx = b.x + b.w / 2 - (a.x + a.w / 2)
  const dy = b.y + b.h / 2 - (a.y + a.h / 2)
  // Follow the reading direction; only switch axis when the nodes are on the same rank.
  const horizontal = direction === "LR" ? Math.abs(dx) >= NODE_W * 0.5 : Math.abs(dy) < NODE_H * 0.75
  const auto: { source: Side; target: Side } = horizontal
    ? dx >= 0
      ? { source: "right", target: "left" }
      : { source: "left", target: "right" }
    : dy >= 0
      ? { source: "bottom", target: "top" }
      : { source: "top", target: "bottom" }
  return { source: edge.fromSide ?? auto.source, target: edge.toSide ?? auto.target }
}
