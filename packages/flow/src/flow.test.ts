import { describe, expect, it } from "vitest"
import { defineDiagram } from "@docframes/diagram/validate"
import { dataStages } from "./data"
import { everydayDiagram } from "./everyday"
import type { ChangesInput } from "./changes"
import type { FlowInput } from "./schema"
import { adviseFlow, defineFlow, validateChanges, validateFlow } from "./validate"

const diagram = defineDiagram({
  schemaVersion: 1,
  id: "mini",
  title: "Mini",
  nodes: [
    { id: "scan", kind: "compute", label: "Scan", sublabel: "parquet" },
    { id: "sum", kind: "compute", label: "Sum" },
  ],
  edges: [{ from: "scan", to: "sum", label: "rows" }],
})
const diagrams = { mini: diagram }

const flow = (steps: Partial<FlowInput["steps"][number]>[], extra: Partial<FlowInput> = {}): FlowInput => ({
  schemaVersion: 1,
  id: "mini-flow",
  title: "Mini",
  diagram: "mini",
  steps: steps.map((s, i) => ({ kind: i ? "mechanics" : "problem", label: `s${i}`, ...s })),
  ...extra,
})
const source = {
  op: "Read",
  output: { columns: ["id", "key", "amount"], rows: [
    { id: "1", cells: [1, "a", 10] },
    { id: "2", cells: [2, "a", 5] },
    { id: "3", cells: [3, "b", 7] },
  ] },
}

describe("step data", () => {
  it("derives dropped, merged and changed cells, and chains tables between steps", () => {
    const value = defineFlow(
      flow([
        { data: source },
        { label: "no data here" },
        { data: { op: "Filter", at: "scan", output: { columns: ["id", "key", "amount"], rows: [{ id: "1", cells: [1, "a", 10] }, { id: "2", cells: [2, "a", 5] }] } } },
        { data: { op: "Sum", at: "sum", output: { columns: ["key", "amount"], rows: [{ id: "a", cells: ["a", 15], from: ["1", "2"] }] } } },
      ]),
    )
    expect(validateFlow(value, diagrams).ok).toBe(true)
    const [read, filter, sum] = dataStages(value)
    expect(read!.input).toBeUndefined()
    expect(filter!.dropped).toBe(1)
    expect(filter!.input!.rows.map((r) => r.status)).toEqual(["used", "used", "dropped"])
    expect(filter!.output.rows.every((r) => r.status === "same")).toBe(true)
    expect(sum!.dropped).toBe(0)
    expect(sum!.output.rows[0]).toMatchObject({ status: "merged", sources: ["1", "2"], fresh: [false, true] })
  })

  it("rejects wrong cell counts, unknown sources and tables without lineage", () => {
    const bad = (rows: { id?: string; cells: (string | number)[]; from?: string[] }[]) =>
      validateFlow(flow([{ data: source }, { data: { op: "x", output: { columns: ["key", "amount"], rows } } }]), diagrams).issues.map((i) => i.path)
    expect(bad([{ cells: ["a"], from: ["1"] }])).toEqual(["steps[1].data.output.rows[0].cells"])
    expect(bad([{ cells: ["a", 1], from: ["9"] }])).toContain("steps[1].data.output.rows[0].from")
    expect(bad([{ cells: ["a", 1] }])).toEqual(["steps[1].data.output.rows"])
  })
})

describe("advice", () => {
  it("asks for a claim next to numbers, and for a source next to a measured claim", () => {
    const value = defineFlow(flow([{ body: "Nothing to see" }, { data: source }, { claim: "measured", body: "648 B" }, { claim: "illustration", body: "648 B" }]))
    expect(adviseFlow(value).map((i) => i.path)).toEqual(["steps[1]", "steps[2].sources"])
  })
})

describe("everyday view", () => {
  const everyday = { labels: { scan: "Clerk" }, breaks: "Clerks remember; tasks don't." }

  it("renames nodes, keeps the technical name, and never moves anything", () => {
    const result = everydayDiagram(diagram, everyday)
    expect(result.nodes[0]).toMatchObject({ id: "scan", label: "Clerk", sublabel: "Scan" })
    expect(result.edges[0]!.label).toBeUndefined()
    expect(result.layout).toEqual(diagram.layout)
  })

  it("flags names for ids that don't exist", () => {
    const result = validateFlow(flow([{}, {}], { everyday: { ...everyday, labels: { scann: "Clerk" } } }), diagrams)
    expect(result.ok).toBe(false)
    expect(result.issues[0]!.hint).toContain('"scan"')
  })
})

describe("validateChanges", () => {
  const changes: ChangesInput = {
    schemaVersion: 1,
    id: "mini-changes",
    title: "Mini",
    diagram: "mini",
    releases: [{ version: "1.0", date: "2024-05" }, { version: "2.0" }],
    changes: [{ id: "faster", title: "Faster", type: "improved", problem: "slow", solution: "less work", milestones: [{ version: "1.0" }, { version: "2.0", note: "default" }], affects: ["sum"], claim: "background" }],
  }
  it("accepts a valid file and checks versions and places", () => {
    expect(validateChanges(changes, diagrams).ok).toBe(true)
    const change = changes.changes[0]!
    const result = validateChanges({ ...changes, changes: [{ ...change, milestones: [{ version: "3.0" }], affects: ["summ"] }] }, diagrams)
    expect(result.issues.map((i) => i.path)).toEqual(["changes[0].milestones[0].version", "changes[0].affects[0]"])
  })
})
