import { camel } from "./names"

/** A small journey that already validates: one parcel goes from storage through a gate into a bin. */
export const journeyFile = (id: string) => `import { defineJourney } from "@docframes/journey/validate"

/** Frame "flow 1". Fill the sheet first (ai/recipes/journey.md), then this file. */
export const ${camel(id)}Journey = defineJourney({
  schemaVersion: 1,
  kind: "journey",
  id: "${id}",
  title: "TODO the question, or what we follow",
  brand: "TODO",
  summary: "TODO one sentence",
  mode: "batch",
  hero: { parcel: "row-1", card: "row" },

  // metres on the ground: +x runs to the lower right, -z to the upper right
  world: {
    floors: [{ id: "m1", name: "M1", rects: [[8, -3, 28, 3]], names: [[10, 2]], label: { text: "TODO machine" }, card: "worker" }],
    places: [
      { id: "source", shape: "bin", at: [0, 0], number: "0", keeps: true, label: { text: "TODO source" }, card: "row" },
      { id: "worker", shape: "gate", at: [13, 0], on: "m1", label: { text: "TODO worker" }, card: "worker" },
      { id: "result", shape: "bin", at: [25, 0], on: "m1", number: "0", tone: "done", label: { text: "TODO result", note: "{n}" }, card: "row" },
    ],
    belts: [{ id: "lane", points: [[2, 0], [22, 0]] }],
  },
  parcels: [
    { id: "row-1", home: "source", color: "blue", face: { tag: "TODO", value: "1" }, label: { text: "TODO hero" } },
    { id: "row-2", home: "source", color: "amber", face: { tag: "TODO", value: "2" } },
  ],
  meter: ["TODO field"],

  brief: [{ id: "situation", name: "TODO", title: "TODO who asks what, and why", when: { station: "opening", t: 0 }, camera: { see: ["source", "worker"] }, blocks: ["TODO"] }],
  tour: [
    { id: "row", name: "TODO", title: "TODO", when: { station: "opening", t: 0 }, camera: { see: ["source"] }, labels: ["hero"], what: "TODO", role: "TODO", why: "TODO" },
    { id: "worker", name: "TODO", title: "TODO", when: { station: "opening", t: 0 }, camera: { see: ["worker"] }, labels: ["worker", "m1"], what: "TODO", role: "TODO", why: "TODO" },
  ],

  stations: [
    { id: "opening", name: "TODO", title: "TODO the question", body: "TODO", length: 10, camera: { see: ["source", "worker", "result"] }, meter: ["TODO"] },
    {
      id: "work", name: "TODO", title: "TODO a conclusion, not a topic", body: "TODO", term: "TODO the one new term",
      side: "right", length: 26, enter: 8, camera: { see: ["worker", "result"] }, labels: ["worker", "result"],
      acts: [
        { do: "move", who: ["row-1", "row-2"], to: "lane/worker", t: [0, 8] },
        { do: "pass", who: ["row-1", "row-2"], through: "worker", to: "result", t: [9, 17], each: 3 },
      ],
      meter: ["TODO"],
      more: { title: "TODO", blocks: ["TODO the mechanism", { limit: "TODO where the metaphor is wrong" }] },
    },
    { id: "ending", name: "TODO", title: "TODO the answer", body: "TODO", length: 14, enter: 4, camera: { see: ["result"] }, meter: ["TODO"] },
  ],
  profile: { title: "TODO", blocks: [{ facts: [["TODO", "TODO"]] }] },
})
`
