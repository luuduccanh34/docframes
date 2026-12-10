import { describe, expect, it } from "vitest"
import { supermartJourney } from "../../../apps/docs/src/visuals/spark/supermart.journey"
import { orderPaidJourney } from "../../../apps/docs/src/visuals/kafka/order-paid.journey"
import { journeySchema, type Journey, type JourneyInput } from "./schema"
import { beltPath, compile, countAt, leadAt, placeOf, poseOf, span } from "./timeline"
import { checkJourney, defineJourney } from "./validate"

const when = (journey: Journey, station: string, t: number) => compile(journey).stops.find((s) => s.id === station)!.start + t
/** A copy of the Spark journey with one thing changed. */
const broken = (change: (j: Journey) => void) => {
  const copy = structuredClone(supermartJourney)
  change(copy)
  return checkJourney(copy).map((i) => `${i.path}: ${i.message} ${i.hint ?? ""}`).join("\n")
}
const acts = (j: Journey, id: string) => j.stations.find((s) => s.id === id)!.acts

describe("belts", () => {
  it("turns a corner without a jump", () => {
    const belt = beltPath("b", [[0, 0], [10, 0], [10, -10]])
    for (let d = 0.1; d < belt.length; d += 0.1) {
      const [a, b] = [belt.at(d - 0.1).p, belt.at(d).p]
      expect(Math.hypot(a[0] - b[0], a[2] - b[2])).toBeLessThan(0.11)
    }
    expect(belt.at(belt.length).p[2]).toBeCloseTo(-10)
    expect(belt.nearest(4, 0)).toBeCloseTo(4, 1)
  })
})

describe("the Spark journey", () => {
  const tl = compile(supermartJourney)
  it("validates", () => expect(checkJourney(supermartJourney)).toEqual([]))
  it("counts like the lab: 12 rows, 10 after the filter, 5 groups", () => {
    const rows = [...tl.tracks.values()].filter((t) => t.id.startsWith("don-"))
    expect(rows).toHaveLength(12)
    expect(rows.filter((t) => t.dropped !== null).map((t) => t.id).sort()).toEqual(["don-11", "don-3"])
    const s = when(supermartJourney, "tram-6", 12)
    expect([0, 1, 2, 3].map((i) => countAt(tl, `thung-${i}`, s))).toEqual([1, 1, 0, 3])
  })
  it("hands the hero over when its row is merged", () => {
    expect(leadAt(tl, 0).id).toBe("don-7")
    expect(leadAt(tl, tl.end)).toMatchObject({ id: "nam-banh", on: "bao-cao" })
  })
  it("gives the same picture whichever way the reader scrolls", () => {
    const pose = (s: number) => [...tl.tracks.values()].map((t) => poseOf(tl, t, s))
    const before = pose(90)
    pose(200)
    pose(3)
    expect(pose(90)).toEqual(before)
  })
  it("never lets a parcel jump", () => {
    for (const track of tl.tracks.values())
      for (let s = 0.05; s < tl.end; s += 0.05) {
        const [a, b] = [poseOf(tl, track, s - 0.05), poseOf(tl, track, s)]
        if (a.k < 0.01 || b.k < 0.01) continue
        expect(Math.hypot(...a.p.map((v, i) => v - b.p[i]!)), `${track.id} at ${s}`).toBeLessThan(1.5)
      }
  })
})

describe("the Kafka journey", () => {
  const tl = compile(orderPaidJourney)
  it("validates", () => expect(checkJourney(orderPaidJourney)).toEqual([]))
  it("keeps every event in the log after it is read", () => {
    const at = (id: string) => placeOf(tl.tracks.get(id)!, tl.end)
    expect(["b", "d", "d-1", "d-3"].map(at)).toEqual(["p1-2", "p1-2", "p1-1", "p1-3"])
    expect(countAt(tl, "giao-hang", tl.end)).toBe(2)
  })
  it("follows the copy on the new leader once the machine is dead", () => {
    expect(leadAt(tl, when(orderPaidJourney, "tram-5", 1)).on).toBe("p1-2")
    expect(leadAt(tl, when(orderPaidJourney, "tram-5", 14)).on).toBe("p1-3")
  })
})

describe("what the checks refuse", () => {
  it("crossing machines without a truck", () =>
    expect(broken((j) => void Object.assign(acts(j, "tram-5")[0]!, { do: "move", truck: undefined }))).toContain("without a truck"))
  it("a sum that does not add up", () => expect(broken((j) => void (j.parcels.find((p) => p.id === "nam-banh")!.amount = 21))).toContain("add up to 20"))
  it("too many parcels in a bin", () => expect(broken((j) => void (j.world.places.find((p) => p.id === "thung-3") as { grid: number[] }).grid.splice(0, 2, 2, 2))).toContain("Make its \"grid\" larger"))
  it("an act that outlives its station", () => expect(broken((j) => void (acts(j, "ket")[0]!.t = [10, 30]))).toContain("after the station"))
  it("a label nobody explains", () => expect(broken((j) => void delete j.world.places.find((p) => p.id === "driver")!.card)).toContain("no card explains it"))
  it("a station that leaves a fact out", () => expect(broken((j) => void j.stations[2]!.meter.pop())).toContain("Every station fills every field"))
  it("an incident told as a fact", () =>
    expect(broken((j) => void acts(j, "tram-6").push({ do: "fail", what: "e1", t: [1, 2] }))).toContain("hypothetical"))
  it("a typo, with the right name in the hint", () => expect(broken((j) => void (j.stations[1]!.labels = ["drivr"]))).toContain('Did you mean "driver"'))
  it("orange parcels", () => {
    const j = structuredClone(supermartJourney) as unknown as JourneyInput
    Object.assign(j.parcels[0]!, { color: "orange" })
    expect(() => defineJourney(j)).toThrow(/parcels/)
    expect(journeySchema.safeParse(j).success).toBe(false)
  })
})

it("span of an empty range is a step", () => expect([span(1, 2, 2), span(3, 2, 2)]).toEqual([0, 1]))
