import { DocframesValidationError, type Diagram } from "@docframes/diagram/schema"
import { checkDiagram, checkState, closest, diagramTargets, fromZod, type Issue, type ValidationResult } from "@docframes/diagram/validate"
import { changesSchema, type Changes, type ChangesInput } from "./changes"
import { inputOf, sourcesOf, type DataTable } from "./data"
import { flowSchema, type Flow, type FlowInput } from "./schema"

const list = (ids: readonly string[]) => `${ids.slice(0, 12).join(", ")}${ids.length > 12 ? ", …" : ""}`
const suggest = (id: string, known: readonly string[]) => {
  const guess = closest(id, known)
  return `${guess ? `Did you mean "${guess}"? ` : ""}Valid: ${list(known)}.`
}

/**
 * Typed helper for `*.flow.ts` files. Validates the flow's own shape at load;
 * step states are checked against the diagram in defineVisuals() and `docframes validate`.
 */
export function defineFlow(input: FlowInput): Flow {
  const parsed = flowSchema.safeParse(input)
  if (!parsed.success) {
    throw new DocframesValidationError(`flow "${(input as { id?: string }).id ?? "?"}"`, fromZod(parsed.error, input))
  }
  return parsed.data
}

/** Typed helper for `*.changes.ts` files. Cross-checks against the diagram run in defineVisuals() and `docframes validate`. */
export function defineChanges(input: ChangesInput): Changes {
  const parsed = changesSchema.safeParse(input)
  if (!parsed.success) {
    throw new DocframesValidationError(`changes "${(input as { id?: string }).id ?? "?"}"`, fromZod(parsed.error, input))
  }
  return parsed.data
}

function unknownDiagram(id: string, diagrams: Record<string, Diagram>): Issue {
  const known = Object.keys(diagrams)
  return {
    path: "diagram",
    message: `Unknown diagram "${id}".`,
    hint: known.length ? `Known diagrams: ${known.join(", ")}.` : "Create the diagram file first.",
  }
}

function checkTable(table: DataTable, path: string): Issue[] {
  const issues: Issue[] = []
  const seen = new Set<string>()
  table.rows.forEach((row, i) => {
    if (row.cells.length !== table.columns.length) {
      issues.push({
        path: `${path}.rows[${i}].cells`,
        message: `Row has ${row.cells.length} cell(s) but the table has ${table.columns.length} column(s).`,
        hint: "Give one value per column; use null for an empty cell.",
      })
    }
    if (row.id) {
      if (seen.has(row.id)) issues.push({ path: `${path}.rows[${i}].id`, message: `Duplicate row id "${row.id}".`, hint: "Row ids must be unique within a table." })
      seen.add(row.id)
    }
  })
  return issues
}

function checkData(flow: Flow, diagram: Diagram): Issue[] {
  const issues: Issue[] = []
  const { nodes, groups } = diagramTargets(diagram)
  flow.steps.forEach((step, i) => {
    const data = step.data
    if (!data) return
    const path = `steps[${i}].data`
    const places = [...nodes, ...groups]
    for (const id of data.at === undefined ? [] : Array.isArray(data.at) ? data.at : [data.at]) {
      if (!places.includes(id)) issues.push({ path: `${path}.at`, message: `"${id}" is not a node or group in diagram "${diagram.id}".`, hint: suggest(id, places) })
    }
    if (data.input) issues.push(...checkTable(data.input, `${path}.input`))
    issues.push(...checkTable(data.output, `${path}.output`))

    const input = inputOf(flow, i)
    input?.rows.forEach((row, j) => {
      if (row.id || !data.output.rows.length) return
      issues.push({
        path: `${path}.input`,
        message: `Input row ${j + 1} (${row.cells.join(", ")}) has no id, so it can't be traced to the output.`,
        hint: data.input ? "Give every input row an id." : "Give every output row of the previous data step an id.",
      })
    })
    const inputIds = input?.rows.map((r) => r.id).filter((id): id is string => Boolean(id)) ?? []
    data.output.rows.forEach((row, j) => {
      row.from?.forEach((id) => {
        if (inputIds.includes(id)) return
        issues.push({
          path: `${path}.output.rows[${j}].from`,
          message: input ? `"${id}" is not a row id of this step's input.` : "Row has a source but this step has no input.",
          hint: inputIds.length ? suggest(id, inputIds) : "Give the rows of the input (or of the previous step's output) an id.",
        })
      })
    })
    if (input?.rows.length && data.output.rows.length && !data.output.rows.some((row) => sourcesOf(row, input).length)) {
      issues.push({
        path: `${path}.output.rows`,
        message: "No output row says which input rows it came from, so every input row would look dropped.",
        hint: 'Add from: ["<input row id>", …], or keep the same id for a row that passes through.',
      })
    }
  })
  return issues
}

/** Validate a flow and cross-check every step state against its diagram. */
export function validateFlow(input: unknown, diagrams: Record<string, Diagram>): ValidationResult<Flow> {
  const parsed = flowSchema.safeParse(input)
  if (!parsed.success) return { ok: false, issues: fromZod(parsed.error, input) }
  const flow = parsed.data
  const issues: Issue[] = []

  const diagram = diagrams[flow.diagram]
  if (!diagram) return { ok: false, issues: [unknownDiagram(flow.diagram, diagrams)] }

  const lineCount = flow.code ? flow.code.source.replace(/\n$/, "").split("\n").length : 0
  flow.steps.forEach((step, i) => {
    if (step.state) issues.push(...checkState(step.state, diagram, `steps[${i}].state`))
    step.lines?.forEach((line, j) => {
      if (!flow.code) {
        issues.push({ path: `steps[${i}].lines`, message: "Step has lines but the flow has no code.", hint: "Add flow.code or remove lines." })
      } else if (line > lineCount) {
        issues.push({ path: `steps[${i}].lines[${j}]`, message: `Line ${line} is past the end of the code (${lineCount} lines).`, hint: "Lines are 1-based." })
      }
    })
    if (step.everyday && !flow.everyday) {
      issues.push({ path: `steps[${i}].everyday`, message: "Step has an everyday version but the flow has no everyday names.", hint: "Add flow.everyday with labels and breaks." })
    }
  })
  issues.push(...checkData(flow, diagram))

  if (flow.everyday) {
    const { nodes, groups, edges } = diagramTargets(diagram)
    const all = [...nodes, ...groups, ...edges]
    for (const id of Object.keys(flow.everyday.labels)) {
      if (!all.includes(id)) issues.push({ path: `everyday.labels["${id}"]`, message: `"${id}" is not in diagram "${diagram.id}".`, hint: suggest(id, all) })
    }
    for (const id of Object.keys(flow.everyday.icons ?? {})) {
      if (!nodes.includes(id)) issues.push({ path: `everyday.icons["${id}"]`, message: `"${id}" is not a node in diagram "${diagram.id}".`, hint: suggest(id, nodes) })
    }
  }

  const first = flow.steps[0]?.kind
  if (first !== "problem" && first !== "concept") {
    issues.push({
      path: "steps[0].kind",
      message: `First step is "${first}".`,
      hint: 'Open with "problem" (why this exists) or "concept" so the learner knows what question the flow answers.',
    })
  }

  return issues.length ? { ok: false, issues } : { ok: true, value: flow, issues: [] }
}

/** Validate a changes file against its diagram. */
export function validateChanges(input: unknown, diagrams: Record<string, Diagram>): ValidationResult<Changes> {
  const parsed = changesSchema.safeParse(input)
  if (!parsed.success) return { ok: false, issues: fromZod(parsed.error, input) }
  const value = parsed.data
  const diagram = diagrams[value.diagram]
  if (!diagram) return { ok: false, issues: [unknownDiagram(value.diagram, diagrams)] }

  const issues: Issue[] = []
  const versions = value.releases.map((r) => r.version)
  versions.forEach((v, i) => {
    if (versions.indexOf(v) !== i) issues.push({ path: `releases[${i}].version`, message: `Duplicate release "${v}".`, hint: "List every version once." })
  })
  const { nodes, groups, edges } = diagramTargets(diagram)
  const places = [...nodes, ...groups, ...edges]
  const ids = new Set<string>()
  value.changes.forEach((change, i) => {
    if (ids.has(change.id)) issues.push({ path: `changes[${i}].id`, message: `Duplicate change id "${change.id}".`, hint: "Change ids must be unique." })
    ids.add(change.id)
    change.milestones.forEach((m, j) => {
      if (!versions.includes(m.version)) {
        issues.push({ path: `changes[${i}].milestones[${j}].version`, message: `Version "${m.version}" is not in releases.`, hint: suggest(m.version, versions) })
      }
    })
    change.affects.forEach((id, j) => {
      if (!places.includes(id)) issues.push({ path: `changes[${i}].affects[${j}]`, message: `"${id}" is not in diagram "${diagram.id}".`, hint: suggest(id, places) })
    })
  })
  return issues.length ? { ok: false, issues } : { ok: true, value, issues: [] }
}

const NEEDS_SOURCE = new Set(["measured", "release-notes"])
/** A number with a unit in running text: "648 B", "84 s", "50%". */
const QUANTITY = /\d\s?(%|ms\b|s\b|[KMGT]?B\b|giây|phút|dòng\b|rows?\b|seconds?\b|minutes?\b)/

/**
 * Advice, not errors: the flow works, but a reader can't tell where its numbers come from.
 * `docframes validate` prints these as warnings; --strict makes them fail.
 */
export function adviseFlow(flow: Flow): Issue[] {
  const issues: Issue[] = []
  flow.steps.forEach((step, i) => {
    const body = step.body === undefined ? "" : typeof step.body === "string" ? step.body : step.body.vi
    const shows = step.facts?.length ? "facts" : step.data ? "data" : step.kind !== "recap" && QUANTITY.test(body) ? "numbers in body" : undefined
    if (shows && !step.claim) {
      issues.push({ path: `steps[${i}]`, message: `Step shows ${shows} but has no claim.`, hint: 'Say how we know: claim "measured", "release-notes", "illustration" or "background".' })
    }
    if (step.claim && NEEDS_SOURCE.has(step.claim) && !step.sources) {
      issues.push({ path: `steps[${i}].sources`, message: `Claim "${step.claim}" has no source.`, hint: 'Add sources: [{ label: "docs/03-core-flow.md 1.7" }], with href for a web page. Never invent one.' })
    }
    if (flow.everyday && !step.everyday) {
      issues.push({ path: `steps[${i}].everyday`, message: "Step has no everyday version, so the Everyday view falls back to the technical text.", hint: "Add everyday: { label, body }." })
    }
  })
  return issues
}

export function adviseChanges(value: Changes): Issue[] {
  const issues: Issue[] = []
  value.changes.forEach((change, i) => {
    if (NEEDS_SOURCE.has(change.claim) && !change.sources) {
      issues.push({ path: `changes[${i}].sources`, message: `"${change.id}" is "${change.claim}" but has no source.`, hint: "Link the release note, ticket or lab. Never invent one." })
    }
  })
  value.releases.forEach((release, i) => {
    if (!value.changes.some((c) => c.milestones.some((m) => m.version === release.version)) && !release.summary) {
      issues.push({ path: `releases[${i}]`, message: `Release "${release.version}" has no change and no summary.`, hint: "Add a summary, a change, or remove the release." })
    }
  })
  return issues
}

export type Visuals = {
  diagrams: Record<string, Diagram>
  flows: Record<string, Flow>
  changes: Record<string, Changes>
  getDiagram: (id: string) => Diagram | undefined
  getFlow: (id: string) => Flow | undefined
  getChanges: (id: string) => Changes | undefined
}

/**
 * Register a site's diagrams, flows and changes in one place (src/visuals/index.ts).
 * Runs every cross-check (drilldowns, step states, data rows, code lines) and throws with hints if any fail.
 */
export function defineVisuals(input: { diagrams: Diagram[]; flows?: Flow[]; changes?: Changes[] }): Visuals {
  const diagrams = Object.fromEntries(input.diagrams.map((d) => [d.id, d]))
  const flows = Object.fromEntries((input.flows ?? []).map((f) => [f.id, f]))
  const changes = Object.fromEntries((input.changes ?? []).map((c) => [c.id, c]))
  const ids = Object.keys(diagrams)
  const problems: { target: string; issues: Issue[] }[] = []
  for (const d of input.diagrams) {
    const issues = checkDiagram(d, ids)
    if (issues.length) problems.push({ target: `diagram "${d.id}"`, issues })
  }
  for (const f of input.flows ?? []) {
    const result = validateFlow(f, diagrams)
    if (!result.ok) problems.push({ target: `flow "${f.id}"`, issues: result.issues })
  }
  for (const c of input.changes ?? []) {
    const result = validateChanges(c, diagrams)
    if (!result.ok) problems.push({ target: `changes "${c.id}"`, issues: result.issues })
  }
  if (problems.length) {
    throw new DocframesValidationError(
      problems.map((p) => p.target).join(", "),
      problems.flatMap((p) => p.issues.map((i) => ({ ...i, path: `${p.target} › ${i.path}` }))),
    )
  }
  return {
    diagrams,
    flows,
    changes,
    getDiagram: (id) => diagrams[id],
    getFlow: (id) => flows[id],
    getChanges: (id) => changes[id],
  }
}
