import { camel } from "./names"

/** A whole notebook that already validates: five chapters, one drawing, one figure of each simple kind. */
export const notebookFile = (id: string) => `import { defineNotebook } from "@docframes/notebook/validate"

/** Frame 2. Fill the sheet first (ai/recipes/notebook.md), then this file. */
export const ${camel(id)}Notebook = defineNotebook({
  schemaVersion: 1,
  kind: "notebook",
  id: "${id}",
  title: "TODO",
  cover: { question: "TODO the one big question this book answers", object: "box", color: "blue" },
  // the thing the reader follows; always orange
  hero: { mark: "1", name: "TODO hero", ticket: { tag: "TODO", value: "1" } },

  drawings: [
    {
      id: "system", title: "TODO",
      layers: [
        { name: "TODO nearest to the user", parts: [{ id: "client", name: "TODO", look: "screen", what: "TODO", does: "TODO", not: "TODO" }] },
        { name: "TODO", parts: [{ id: "engine", name: "TODO", look: "machine", what: "TODO", does: "TODO", not: "TODO" }] },
        { name: "TODO", parts: [{ id: "store", name: "TODO", look: "drums", what: "TODO", does: "TODO", not: "TODO" }] },
      ],
      links: [{ from: "client", to: "engine", text: "TODO" }],
    },
  ],

  chapters: [
    {
      id: "intro", part: "intro", title: "TODO", asks: "TODO how to read this book?", minutes: 1, summary: "TODO 25 to 45 words",
      blocks: [
        { lead: "TODO who it is for, what they need to know first" },
        {
          figure: {
            how: "toggle", asks: "TODO one question", axis: "TODO", claim: "illustration",
            picture: { high: 200, things: [{ is: "person", at: [140, 150] }, { id: "box", is: "crate", at: [280, 150], size: 1.5, hero: true }] },
            states: [{ name: "TODO", says: "TODO" }, { name: "TODO 2", says: "TODO", put: { box: { at: [420, 150] } } }],
          },
        },
        { answers: ["TODO?", "TODO?", "TODO?"] },
        { claims: true },
        { ways: [{ title: "TODO from the start", text: "TODO", to: "overview" }, { title: "TODO ten minutes", text: "TODO", to: "architecture" }] },
      ],
      close: "TODO",
    },
    {
      id: "overview", part: "overview", title: "TODO", asks: "TODO what is it, why does it exist?", minutes: 5, summary: "TODO 25 to 45 words",
      // story: [...] 8 to 15 pages, when the everyday world can be told from start to end
      blocks: [{ lead: "TODO" }, { figure: { how: "guess", asks: "TODO?", claim: "background", options: ["TODO a", "TODO b"], answer: 0, why: "TODO" } }],
      close: "TODO",
    },
    {
      id: "architecture", part: "architecture", title: "TODO", asks: "TODO what is it made of?", minutes: 5, summary: "TODO 25 to 45 words", before: "overview",
      blocks: [{ lead: "TODO" }, { drawing: "system" }],
      close: "TODO",
    },
    {
      id: "data-flow", part: "data-flow", title: "TODO", asks: "TODO where does the hero go?", minutes: 5, summary: "TODO 25 to 45 words", before: "architecture",
      // with a 3D journey: journey: "<id>", and { hero: "TODO" } instead of the figure
      blocks: [
        { lead: "TODO" },
        {
          figure: {
            how: "steps", asks: "TODO?", claim: "illustration",
            picture: { high: 200, things: [{ id: "row", is: "slip", at: [80, 100], size: 1.6, hero: true }] },
            states: [{ name: "TODO", says: "TODO" }, { name: "TODO 2", says: "TODO", put: { row: { at: [480, 100] } } }],
          },
        },
      ],
      close: "TODO",
    },
  ],
})
`
