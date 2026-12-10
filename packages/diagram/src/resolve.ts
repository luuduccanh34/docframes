import { edgeId, type Diagram, type DiagramState } from "./schema"

export type ElementStatus = "normal" | "lit" | "dim" | "found"

export type ResolvedState = {
  status: (id: string) => ElementStatus
  hidden: (id: string) => boolean
  hasPacket: (edgeId: string) => boolean
  say: (nodeId: string) => DiagramState["say"]
  hasFocus: boolean
}

/**
 * Edges that carry packets when a diagram stands alone: the ones marked `packet: true`,
 * otherwise every edge that moves data (control and dashed edges only if there is nothing else).
 */
export function movingEdges(diagram: Diagram): Set<string> {
  const marked = diagram.edges.filter((e) => e.packet)
  const open = diagram.edges.filter((e) => e.packet !== false)
  const data = open.filter((e) => e.variant !== "control" && e.variant !== "dashed")
  return new Set((marked.length ? marked : data.length ? data : open).map(edgeId))
}

/** Turn a declarative DiagramState into per-element lookups. Pure. */
export function resolveState(diagram: Diagram, state: DiagramState | undefined): ResolvedState {
  const lit = new Set(state?.lit ?? [])
  const found = new Set(state?.found ?? [])
  const packets = new Set(state?.packets ?? [])
  const hide = new Set(state?.hide ?? [])
  const sayTargets = new Set((state?.say ?? []).map((s) => s.target))

  // Endpoints of active edges count as "in focus" so a dimmed rest never hides them.
  const focusNodes = new Set<string>([...lit, ...found, ...sayTargets])
  for (const edge of diagram.edges) {
    const id = edgeId(edge)
    if (packets.has(id) || lit.has(id)) {
      focusNodes.add(edge.from)
      focusNodes.add(edge.to)
    }
  }
  // A lit group keeps its members in focus.
  for (const node of diagram.nodes) if (node.group && lit.has(node.group)) focusNodes.add(node.id)

  const dimRest = state?.dim === "rest"
  const dimSet = new Set(Array.isArray(state?.dim) ? state.dim : [])

  const edgeEnds = new Map(diagram.edges.map((e) => [edgeId(e), e] as const))
  const nodeGroup = new Map(diagram.nodes.map((n) => [n.id, n.group] as const))

  const hidden = (id: string): boolean => {
    if (hide.has(id)) return true
    const edge = edgeEnds.get(id)
    if (edge) return hidden(edge.from) || hidden(edge.to)
    const group = nodeGroup.get(id)
    return group ? hide.has(group) : false
  }

  const status = (id: string): ElementStatus => {
    if (found.has(id)) return "found"
    if (lit.has(id) || packets.has(id)) return "lit"
    if (dimSet.has(id)) return "dim"
    if (dimRest) {
      const edge = edgeEnds.get(id)
      if (edge) return "dim"
      if (focusNodes.has(id)) return "normal"
      // groups stay readable as context
      if (diagram.groups.some((g) => g.id === id)) return "normal"
      return "dim"
    }
    return "normal"
  }

  return {
    status,
    hidden,
    hasPacket: (id) => packets.has(id),
    say: (nodeId) => state?.say?.filter((s) => s.target === nodeId),
    hasFocus: lit.size + found.size + packets.size > 0,
  }
}
