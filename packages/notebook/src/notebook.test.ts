import { describe, expect, it } from "vitest"
import { sparkNotebook } from "../../../apps/docs/src/visuals/spark/spark.notebook"
import { notebookFile } from "../../cli/src/notebook"
import type { Block, Chapter, Figure, Notebook } from "./schema"
import { adviseNotebook, checkNotebook, defineNotebook, refsOf } from "./validate"

/** A copy of the Spark notebook with one thing changed. */
const changed = (change: (n: Notebook) => void) => {
  const copy = structuredClone(sparkNotebook)
  change(copy)
  return copy
}
const say = (issues: { path: string; message: string; hint?: string }[]) => issues.map((i) => `${i.path}: ${i.message} ${i.hint ?? ""}`).join("\n")
const broken = (change: (n: Notebook) => void) => say(checkNotebook(changed(change), { journeys: ["supermart"], changes: ["spark-versions"] }))
const advice = (change: (n: Notebook) => void) => say(adviseNotebook(changed(change)))
const chapter = (n: Notebook, id: string): Chapter => n.chapters.find((c) => c.id === id)!
const figure = (n: Notebook, id: string): Figure => (chapter(n, id).blocks.find((b) => typeof b === "object" && "figure" in b) as Extract<Block, { figure: Figure }>).figure
const drop = (n: Notebook, id: string, key: string) => (chapter(n, id).blocks = chapter(n, id).blocks.filter((b) => typeof b === "string" || !(key in b)))

describe("the Spark notebook", () => {
  it("validates, without advice", () => {
    expect(broken(() => {})).toBe("")
    expect(advice(() => {})).toBe("")
  })
  it("says which files it opens", () => expect(refsOf(sparkNotebook)).toEqual({ journeys: ["supermart"], changes: ["spark-versions"] }))
})

describe("the book", () => {
  it("needs intro, overview and architecture", () => expect(broken((n) => void (n.chapters = n.chapters.slice(1)))).toContain('Missing the "intro" chapter'))
  it("keeps the order of the parts", () => expect(broken((n) => void n.chapters.reverse())).toContain("The order is"))
  it("has at most ten chapters", () => expect(broken((n) => n.chapters.push(...Array.from({ length: 5 }, (_, i) => ({ ...chapter(n, "versions"), id: `extra-${i}`, part: "deeper" as const }))))).toContain("at most 10"))
  it("keeps the address of the contents free", () => expect(broken((n) => void (chapter(n, "example").id = "contents"))).toContain("address of the contents"))
  it("points back, not forward, with before", () => expect(broken((n) => void (chapter(n, "overview").before = "example"))).toContain("does not come before"))
  it("teaches how to read it", () => expect(broken((n) => drop(n, "intro", "claims"))).toContain("The intro has no { claims }"))
  it("knows its journeys", () => expect(broken((n) => void (chapter(n, "data-flow").journey = "supermrat"))).toContain('Did you mean "supermart"?'))
  it("shows data moving when there is no journey", () => {
    const without = (n: Notebook) => (delete chapter(n, "data-flow").journey, drop(n, "data-flow", "hero"))
    expect(broken(without)).toContain("shows no data moving")
    expect(broken((n) => (without(n), chapter(n, "data-flow").blocks.push({ figure: figure(n, "example") })))).toBe("")
  })
})

describe("the story", () => {
  const story = (n: Notebook) => chapter(n, "overview").story!
  it("has 8 to 15 pages", () => expect(broken((n) => void story(n).splice(0, 8))).toContain("5 page(s)"))
  it("gives real names at the end", () => expect(broken((n) => delete story(n).at(-1)!.rename)).toContain("real names"))
  it("says where the picture is wrong", () => expect(broken((n) => delete story(n).at(-1)!.breaks)).toContain("Add breaks"))
  it("keeps the terms for the last page, on boards too", () => {
    expect(broken((n) => void (story(n)[6]!.say = "Rồi Driver giao việc."))).toContain('story[6]: "driver" is used before')
    expect(broken((n) => void story(n)[3]!.scene.push({ is: "board", at: [0, 0], lines: ["Shuffle"] }))).toContain('"shuffle" is used before')
    expect(broken((n) => void (story(n)[6]!.say = "Drivers lái xe."))).toBe("")
  })
})

describe("figures", () => {
  it("only move things that exist", () => expect(broken((n) => void ((figure(n, "intro") as { states: { put: object }[] }).states[0]!.put = { "bix-1": { at: [0, 0] } }))).toContain('Did you mean "box-1"?'))
  it("have an answer among the options", () => expect(broken((n) => void ((figure(n, "architecture") as { answer: number }).answer = 3))).toContain("no option 3"))
})

describe("the drawing", () => {
  it("has 3 to 5 layers", () => expect(broken((n) => void n.drawings[1]!.layers.splice(0, 1))).toContain("2 layer(s)"))
  it("connects parts that exist", () => expect(broken((n) => void (n.drawings[0]!.links[0]!.to = "drive"))).toContain('Did you mean "driver"?'))
  it("goes two levels deep at most", () => {
    const deeper = broken((n) => {
      n.drawings.push({ ...structuredClone(n.drawings[1]!), id: "third" })
      n.drawings[1]!.layers[0]!.parts[0]!.inside = "third"
    })
    expect(deeper).toContain("third level")
  })
})

describe("advice", () => {
  it("asks for a source behind a measured number", () => expect(advice((n) => void (figure(n, "intro").claim = "measured"))).toContain('"measured" has no source'))
  it("counts the words before a figure", () => expect(advice((n) => void chapter(n, "example").blocks.unshift("từ ".repeat(90)))).toContain("words before this figure"))
  it("keeps summaries short", () => expect(advice((n) => void (chapter(n, "intro").summary = "Ngắn quá."))).toContain("2 words"))
})

it("scaffolds a file that validates", () => {
  const source = notebookFile("order-book").replace(/^import.*$/gm, "").replace("export const orderBookNotebook =", "return")
  expect((new Function("defineNotebook", source)(defineNotebook) as Notebook).id).toBe("order-book")
})
