import { describe, expect, it } from "vitest"
import { defineFlow } from "@docframes/flow/validate"
import { defineDiagram } from "@docframes/diagram/validate"
import { computeLayout } from "@docframes/diagram/layout"
import { cameraFor } from "./camera"
import { buildSrt, buildTimeline, FPS, sceneAt, stillFrame } from "./timeline"

const flow = defineFlow({
  schemaVersion: 1,
  id: "demo",
  title: { vi: "Tiêu đề", en: "Title" },
  diagram: "demo",
  steps: [
    { kind: "problem", label: "Short" },
    { kind: "mechanics", label: "Long", body: `${"word ".repeat(200)}\n\n**Bold** and \`code\`.` },
    { kind: "recap", label: "Fixed", seconds: 7 },
  ],
})

describe("buildTimeline", () => {
  const timeline = buildTimeline(flow, "en")

  it("puts the title card first and leaves no gaps", () => {
    expect(timeline.scenes.map((s) => s.step)).toEqual([-1, 0, 1, 2])
    let from = 0
    for (const scene of timeline.scenes) {
      expect(scene.from).toBe(from)
      from += scene.duration
    }
    expect(timeline.durationInFrames).toBe(from)
  })

  it("clamps the estimate and honors an explicit length", () => {
    expect(timeline.scenes.slice(1).map((s) => s.duration / FPS)).toEqual([4, 20, 7])
  })

  it("finds the scene at its edges", () => {
    const second = timeline.scenes[2]!
    expect(sceneAt(timeline, second.from).step).toBe(1)
    expect(sceneAt(timeline, second.from - 1).step).toBe(0)
    expect(sceneAt(timeline, timeline.durationInFrames).step).toBe(2)
  })

  it("rejects a still of a step that does not exist", () => {
    expect(sceneAt(timeline, stillFrame(timeline, 3)).step).toBe(2)
    expect(() => stillFrame(timeline, 4)).toThrow(/steps 1-3/)
  })
})

describe("buildSrt", () => {
  it("writes numbered cues without markup", () => {
    const srt = buildSrt(flow, "vi")
    expect(srt.startsWith("1\n00:00:00,000 --> 00:00:03,000\nTiêu đề\n")).toBe(true)
    expect(srt).toContain("Bold and code.")
  })
})

describe("cameraFor", () => {
  const diagram = defineDiagram({
    schemaVersion: 1,
    id: "demo",
    title: "Demo",
    layout: { mode: "grid" },
    nodes: [0, 1, 2, 3, 4].map((col) => ({ id: `n${col}`, kind: "service", label: `N${col}`, pos: { col, row: 0 } })),
    edges: [],
  })
  const layout = computeLayout(diagram)
  const view = { w: 800, h: 500 }

  it("shows everything when nothing is lit", () => {
    expect(cameraFor(diagram, layout, undefined, view)).toEqual(cameraFor(diagram, layout, { dim: "rest" }, view))
  })

  it("zooms toward lit nodes, by at most 1.6x", () => {
    const overview = cameraFor(diagram, layout, undefined, view)
    const focused = cameraFor(diagram, layout, { lit: ["n0"] }, view)
    expect(focused.k / overview.k).toBeCloseTo(1.6)
    expect(focused.x).toBeLessThan(overview.x)
  })
})
