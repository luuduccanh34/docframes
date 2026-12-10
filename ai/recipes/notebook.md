# Recipe: open a doc set with a 3D notebook (khung số 2)

The standard **first thing a reader sees** in a doc set: a book with a cover, a contents page, an introduction, readable chapters with figures to operate, an optional pop-up story and an exploded drawing. One data file, no 3D code and no CSS.

Do not use it for API references, changelogs, or a set with a single page.

```text
Use Docframes (run `pnpm docframes guide` in the site: it prints the guide folder. Read AGENTS.md there first).
Topic: <technology>. Source: <docs folder or lab>.

1. Read ai/frames/docs-2/SPEC.md sections 3-8. Answer the 16 questions of section 8 in
   notes/<topic>-notebook.md of this repo (example: ai/frames/docs-2/spark.md). No source for an answer? Ask me. Don't guess.
2. Show me the sheet. Wait for my OK.
3. pnpm docframes new notebook <id> src/visuals/<topic>, then fill it from the sheet.
4. Register it in src/visuals/notebooks.ts. Run pnpm docframes check --strict. Fix what the hints say (max two rounds).
5. Look at every page, every state of every figure and every story page in the browser: 1440px and 375px, light and dark.
6. Embed it: <Notebook id="<id>" /> on the first page of the topic.
```

Complete example: `apps/docs/src/visuals/spark/spark.notebook.ts`. Schema: `ai/json-schema/notebook.schema.json`.

## From the sheet to the file

| Sheet | File |
|---|---|
| 1, 5 big question, everyday world | `title`, `cover.question`, `cover.object` (crate, box, ticket), `cover.color` (green, blue, plum) |
| 4 running example, main character | `hero`: `mark` (1-2 characters), `name`, `ticket` |
| 2, 3, 16 reader, questions, what is left out | chapter `intro`: `lead`, `answers`, `more` |
| 6, 7 chapters | `chapters[]`: `part`, `title`, `asks`, `minutes`, `summary`, `before` |
| 8-10 story, renaming, where the picture breaks | `story[]` of the overview; last page has `rename` and `breaks` |
| 11, 12 layers and parts | `drawings[]`: `layers[].parts[]` with `what`, `does`, `not`; `inside` for a second level |
| 13 data flow | `journey: "<id>"` + `{ hero }`, or a `steps` / `run` figure |
| 14 rhythm of a page | `blocks[]`: one to three sentences, a figure, one to three sentences |
| 15 figures | `{ figure: { how, asks, claim, sources, ... } }` |

Chapter order is fixed: `intro, overview, architecture, data-flow, example, versions`, then any number of `deeper` (ten chapters at most). `id` is the address, keep it short and in English; `contents` is taken.

## Figures

| `how` | Reader | States |
|---|---|---|
| `drag` | drags a slider | 3-9, `axis` names it |
| `toggle` | switches sides | 2-4, `axis` names it |
| `steps` | goes step by step | 2-8 |
| `run` | plays, stops, scrubs | 3-12, `ms` per state |
| `touch` | clicks a thing | 2-8, each has `on: "<thing id>"` |
| `guess` | picks an answer | none: `options`, `answer` (from 0), `why` |

- The picture is 560 wide and `high` tall. Things: `person`, `crate`, `table`, `zone`, `slip`, `sign`, `text`. People, crates and tables stand on their point; slips and texts are centred on it; zones and signs start there (top left).
- Draw everything once in `picture.things`; give an `id` to what changes. A state's `put` says what differs **from the picture**, never from the state before.
- Something that appears later: `show: false` in the picture, `put: { x: { show: true } }` in its states.
- Write every stop down with its sentence. The frame never computes a number.
- Orange belongs to the hero. Nothing else can be orange.

## Story scene

Two open pages: x from -5 to 5 (spine at 0), z from -3.2 to 3.2 (reader at +z). Props: `shop, person, desk, crate, bin, sheet, board, label, fly`. Keep names off the spine, people behind desks (smaller z), and at most about ten props. Real terms are refused before the last page, also in `alt`, labels and boards.

## What the machine does not see

- Does each figure answer its `asks` without the text?
- Do things overlap or cover a name in any state?
- Is the story understandable to someone who has never heard of the technology?
- Is the drawing about what contains what, and not about the order of events? Order belongs to the data flow.
