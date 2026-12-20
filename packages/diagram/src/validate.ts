import type { z } from "zod"
import { iconNames } from "@docframes/icons/names"
import { NODE_KINDS } from "@docframes/tokens"
import {
  diagramSchema,
  diagramStateSchema,
  edgeId,
  DocframesValidationError,
  type Diagram,
  type DiagramInput,
  type DiagramState,
} from "./schema"

/**
 * Validation with repair hints (pattern from Archify): every issue says where, what,
 * and how to fix it, so an AI author can repair the file in one or two rounds.
 */
export type Issue = {
  path: string
  message: string
  hint?: string
}

export type ValidationResult<T> = { ok: true; value: T; issues: [] } | { ok: false; issues: Issue[] }

export function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]!
    dp[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j]!
      dp[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j]!, dp[j - 1]!)
      prev = tmp
    }
  }
  return dp[b.length]!
}

export function closest(value: string, options: readonly string[]): string | undefined {
  let best: string | undefined
  let bestScore = Infinity
  for (const option of options) {
    const score = levenshtein(value.toLowerCase(), option.toLowerCase())
    if (score < bestScore) {
      best = option
      bestScore = score
    }
  }
  return bestScore <= Math.max(2, Math.floor(value.length / 3)) ? best : undefined
}

function didYouMean(value: string, options: readonly string[]): string {
  const guess = closest(value, options)
  return guess ? `Did you mean "${guess}"? ` : ""
}

export function formatPath(path: readonly PropertyKey[]): string {
  return path.reduce<string>((acc, key) => {
    if (typeof key === "number") return `${acc}[${key}]`
    return acc ? `${acc}.${String(key)}` : String(key)
  }, "")
}

/** Turn zod issues into Docframes issues with hints for the common mistakes. */
export function fromZod(error: z.ZodError, input: unknown): Issue[] {
  return error.issues.map((issue) => {
    const path = formatPath(issue.path)
    const last = issue.path[issue.path.length - 1]
    let hint: string | undefined
    if (issue.code === "unrecognized_keys") {
      hint = `Remove ${issue.keys.map((k) => `"${k}"`).join(", ")}. Allowed fields are listed in ai/json-schema.`
    } else if (issue.code === "invalid_value" && last === "kind") {
      const got = getAt(input, issue.path)
      hint = `${didYouMean(String(got), NODE_KINDS)}Allowed kinds: ${NODE_KINDS.join(", ")}.`
    } else if (issue.code === "invalid_value" && last === "icon") {
      const got = getAt(input, issue.path)
      hint = `${didYouMean(String(got), iconNames)}See ai/catalog/icons.json for all names.`
    } else if (issue.code === "invalid_format" && last === "id") {
      hint = "Use kebab-case, e.g. \"task-scheduler\"."
    } else if (issue.code === "invalid_union" && path.endsWith("label")) {
      hint = 'Use a string, or { vi: "...", en: "..." } with both languages.'
    }
    return { path, message: issue.message, hint }
  })
}

function getAt(input: unknown, path: readonly PropertyKey[]): unknown {
  let cur: unknown = input
  for (const key of path) {
    if (cur === null || typeof cur !== "object") return undefined
    cur = (cur as Record<PropertyKey, unknown>)[key]
  }
  return cur
}

/** All ids a DiagramState may reference: nodes, groups and edges. */
export function diagramTargets(diagram: Diagram): { nodes: string[]; groups: string[]; edges: string[] } {
  return {
    nodes: diagram.nodes.map((n) => n.id),
    groups: diagram.groups.map((g) => g.id),
    edges: diagram.edges.map(edgeId),
  }
}

/** Cross-reference checks that the schema alone can't express. */
export function checkDiagram(diagram: Diagram, knownDiagramIds?: readonly string[]): Issue[] {
  const issues: Issue[] = []
  const nodeIds = diagram.nodes.map((n) => n.id)
  const groupIds = diagram.groups.map((g) => g.id)

  const seen = new Set<string>()
  diagram.nodes.forEach((node, i) => {
    if (seen.has(node.id)) issues.push({ path: `nodes[${i}].id`, message: `Duplicate node id "${node.id}".`, hint: "Node ids must be unique within a diagram." })
    seen.add(node.id)
    if (groupIds.includes(node.id)) issues.push({ path: `nodes[${i}].id`, message: `"${node.id}" is used by both a node and a group.`, hint: "Rename one of them." })
    if (node.group && !groupIds.includes(node.group)) {
      issues.push({ path: `nodes[${i}].group`, message: `Unknown group "${node.group}".`, hint: `${didYouMean(node.group, groupIds)}Declare it in "groups" first.` })
    }
    if (diagram.layout.mode === "grid" && !node.pos) {
      issues.push({ path: `nodes[${i}].pos`, message: `Node "${node.id}" has no pos but layout.mode is "grid".`, hint: 'Add pos: { col, row }, or set layout.mode to "auto".' })
    }
    if (node.drilldown && knownDiagramIds && !knownDiagramIds.includes(node.drilldown)) {
      issues.push({ path: `nodes[${i}].drilldown`, message: `Unknown diagram "${node.drilldown}".`, hint: `${didYouMean(node.drilldown, knownDiagramIds)}Create that diagram or remove drilldown.` })
    }
  })

  const edgeIds = new Set<string>()
  diagram.edges.forEach((edge, i) => {
    for (const end of ["from", "to"] as const) {
      if (!nodeIds.includes(edge[end])) {
        issues.push({ path: `edges[${i}].${end}`, message: `Edge ${end} "${edge[end]}" is not a node.`, hint: `${didYouMean(edge[end], nodeIds)}Edges connect node ids.` })
      }
    }
    if (edge.from === edge.to) issues.push({ path: `edges[${i}]`, message: "Edge connects a node to itself.", hint: "Self-loops are not supported; describe the loop in the node explanation." })
    const id = edgeId(edge)
    if (edgeIds.has(id)) issues.push({ path: `edges[${i}]`, message: `Duplicate edge "${id}".`, hint: 'Give one of them an explicit "id".' })
    edgeIds.add(id)
  })

  diagram.groups.forEach((group, i) => {
    if (!diagram.nodes.some((n) => n.group === group.id) && !diagram.groups.some((c) => c.parent === group.id)) {
      issues.push({ path: `groups[${i}]`, message: `Group "${group.id}" has no nodes.`, hint: "Set node.group on its members, give it child groups with parent, or remove the group." })
    }
    if (group.parent && !groupIds.includes(group.parent)) {
      issues.push({ path: `groups[${i}].parent`, message: `Unknown group "${group.parent}".`, hint: `${didYouMean(group.parent, groupIds)}Declare it in "groups".` })
    }
    // a parent chain must end
    const chain = [group.id]
    for (let p = group.parent; p; p = diagram.groups.find((g) => g.id === p)?.parent) {
      if (chain.includes(p)) {
        issues.push({ path: `groups[${i}].parent`, message: `Group "${group.id}" is inside itself.`, hint: "Break the loop of parent." })
        break
      }
      chain.push(p)
    }
  })

  return issues
}

export function validateDiagram(input: unknown, knownDiagramIds?: readonly string[]): ValidationResult<Diagram> {
  const parsed = diagramSchema.safeParse(input)
  if (!parsed.success) return { ok: false, issues: fromZod(parsed.error, input) }
  const issues = checkDiagram(parsed.data, knownDiagramIds)
  return issues.length ? { ok: false, issues } : { ok: true, value: parsed.data, issues: [] }
}

/**
 * Typed helper for `*.diagram.ts` files: autocomplete while writing, validation (with hints) at load.
 * Cross-diagram checks (drilldown targets) run in `docframes validate` and defineVisuals().
 */
export function defineDiagram(input: DiagramInput): Diagram {
  const result = validateDiagram(input)
  if (!result.ok) throw new DocframesValidationError(`diagram "${(input as { id?: string }).id ?? "?"}"`, result.issues)
  return result.value
}

/** Check that every id in a state exists in the diagram. Used by flow validation. */
export function checkState(state: DiagramState, diagram: Diagram, basePath: string): Issue[] {
  const parsed = diagramStateSchema.safeParse(state)
  if (!parsed.success) return fromZod(parsed.error, state).map((i) => ({ ...i, path: `${basePath}.${i.path}` }))
  const { nodes, groups, edges } = diagramTargets(diagram)
  const elementIds = [...nodes, ...groups, ...edges]
  const issues: Issue[] = []
  const check = (ids: readonly string[] | undefined, field: string, allowed: readonly string[], what: string) => {
    ids?.forEach((id, i) => {
      if (!allowed.includes(id)) {
        issues.push({
          path: `${basePath}.${field}[${i}]`,
          message: `"${id}" is not a ${what} in diagram "${diagram.id}".`,
          hint: `${didYouMean(id, allowed)}Valid: ${allowed.slice(0, 12).join(", ")}${allowed.length > 12 ? ", …" : ""}.`,
        })
      }
    })
  }
  check(parsed.data.lit, "lit", elementIds, "node, group or edge")
  if (Array.isArray(parsed.data.dim)) check(parsed.data.dim, "dim", elementIds, "node, group or edge")
  check(parsed.data.found, "found", nodes, "node")
  check(parsed.data.hide, "hide", elementIds, "node, group or edge")
  check(parsed.data.packets, "packets", edges, 'edge (format "from->to")')
  check(parsed.data.say?.map((s) => s.target), "say", nodes, "node")
  return issues
}
