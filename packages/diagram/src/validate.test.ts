import { describe, expect, it } from "vitest"
import { validateDiagram, checkState } from "./validate"
import { defineDiagram } from "./validate"
import { movingEdges, resolveState } from "./resolve"
import { computeLayout } from "./layout"

const base = {
  schemaVersion: 1,
  id: "mini",
  title: "Mini",
  nodes: [
    { id: "driver", kind: "service", label: "Driver" },
    { id: "executor", kind: "compute", label: { vi: "Executor", en: "Executor" } },
  ],
  edges: [{ from: "driver", to: "executor", label: "tasks" }],
}

describe("validateDiagram", () => {
  it("accepts a valid diagram and fills defaults", () => {
    const result = validateDiagram(base)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value.layout).toEqual({ mode: "auto", direction: "LR" })
      expect(result.value.edges[0]?.variant).toBe("default")
    }
  })

  it("suggests the closest node kind", () => {
    const result = validateDiagram({ ...base, nodes: [{ id: "db", kind: "storge", label: "DB" }], edges: [] })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.issues[0]?.path).toBe("nodes[0].kind")
      expect(result.issues[0]?.hint).toContain('"storage"')
    }
  })

  it("rejects unknown fields with a removal hint", () => {
    const result = validateDiagram({ ...base, color: "red" })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.issues[0]?.hint).toContain('"color"')
  })

  it("reports dangling edges with a did-you-mean", () => {
    const result = validateDiagram({ ...base, edges: [{ from: "driver", to: "executer" }] })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.issues[0]?.path).toBe("edges[0].to")
      expect(result.issues[0]?.hint).toContain('"executor"')
    }
  })

  it("requires pos in grid mode", () => {
    const result = validateDiagram({ ...base, layout: { mode: "grid" } })
    expect(result.ok).toBe(false)
  })
})

describe("edge.packet", () => {
  const withPacket = (packet: unknown) => ({ ...base, edges: [{ from: "driver", to: "executor", packet }] })

  it("accepts a moving edge and rejects anything but a boolean", () => {
    expect(validateDiagram(withPacket(true)).ok).toBe(true)
    const result = validateDiagram(withPacket("yes"))
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.issues[0]?.path).toBe("edges[0].packet")
  })

  it("moves the data edges of a standalone diagram unless the author chose", () => {
    const edges = (list: object[]) => movingEdges(defineDiagram({ ...base, edges: list } as Parameters<typeof defineDiagram>[0]))
    const there = { from: "driver", to: "executor" }
    const back = { from: "executor", to: "driver" }
    expect([...edges([there, { ...back, variant: "control" }])]).toEqual(["driver->executor"])
    expect([...edges([{ ...there, variant: "control" }])]).toEqual(["driver->executor"])
    expect([...edges([there, { ...back, packet: true }])]).toEqual(["executor->driver"])
    expect([...edges([there, { ...back, packet: false }])]).toEqual(["driver->executor"])
  })

  it("never leaks into a step: only state.packets moves there", () => {
    const diagram = defineDiagram(withPacket(true) as Parameters<typeof defineDiagram>[0])
    const r = resolveState(diagram, {})
    expect(r.hasPacket("driver->executor")).toBe(false)
    expect(r.status("driver->executor")).toBe("normal")
  })
})

describe("state", () => {
  const diagram = defineDiagram(base as Parameters<typeof defineDiagram>[0])

  it("flags unknown ids in a step state", () => {
    const issues = checkState({ lit: ["drivr"], packets: ["driver->executor"] }, diagram, "steps[0].state")
    expect(issues).toHaveLength(1)
    expect(issues[0]?.path).toBe("steps[0].state.lit[0]")
    expect(issues[0]?.hint).toContain('"driver"')
  })

  it("dims the rest but keeps packet endpoints in focus", () => {
    const r = resolveState(diagram, { packets: ["driver->executor"], dim: "rest" })
    expect(r.status("driver")).toBe("normal")
    expect(r.status("driver->executor")).toBe("lit")
  })

  it("lays out every node", () => {
    const layout = computeLayout(diagram)
    expect(Object.keys(layout.nodes)).toEqual(["driver", "executor"])
    expect(layout.nodes.executor!.x).toBeGreaterThan(layout.nodes.driver!.x)
  })
})

describe("group.parent", () => {
  const nested = {
    ...base,
    layout: { mode: "grid" },
    groups: [{ id: "platform", label: "Platform" }, { id: "layer", label: "Layer", parent: "platform" }],
    nodes: [
      { id: "driver", kind: "service", label: "Driver", group: "layer", pos: { col: 0, row: 0 } },
      { id: "executor", kind: "compute", label: "Executor", group: "platform", pos: { col: 1, row: 1 } },
    ],
  }
  it("accepts a group whose only members are child groups", () => {
    expect(validateDiagram({ ...nested, nodes: [{ ...nested.nodes[0], group: "layer" }], edges: [] }).ok).toBe(true)
  })
  it("draws the parent around its child groups and own nodes", () => {
    const result = validateDiagram(nested)
    if (!result.ok) throw new Error("invalid")
    const { groups } = computeLayout(result.value)
    const [outer, inner] = [groups.platform!, groups.layer!]
    expect(outer.x).toBeLessThan(inner.x)
    expect(outer.y).toBeLessThan(inner.y)
    expect(outer.x + outer.w).toBeGreaterThan(inner.x + inner.w)
  })
  it("rejects an unknown parent and a loop", () => {
    const unknown = validateDiagram({ ...nested, groups: [nested.groups[0], { ...nested.groups[1], parent: "platfrom" }] })
    expect(unknown.ok).toBe(false)
    const loop = validateDiagram({ ...nested, groups: [{ ...nested.groups[0], parent: "layer" }, nested.groups[1]] })
    expect(loop.ok).toBe(false)
  })
})

describe("node.docs", () => {
  it("accepts a page slug that documents a node", () => {
    const result = validateDiagram({ ...base, nodes: [{ ...base.nodes[0], docs: "vertex/docs/agent-studio" }, base.nodes[1]] })
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.value.nodes[0]?.docs).toBe("vertex/docs/agent-studio")
  })
})
