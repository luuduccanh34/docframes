---
name: docframes-visuals
description: Build learning visuals with the Docframes framework - architecture diagrams, step-by-step flows, analogies and comparison pages - for knowledge-hub repos (spark, ai-platform, ...). Use when asked to visualize how a system works, add a diagram or flow, teach a whole technology as a topic, show how data changes step by step, explain what each version changed, turn a docs section into an interactive lesson, or build UI for a Docframes-based site.
---

# Docframes visuals

Turn a section of technical documentation into a diagram, a step-by-step flow and supporting MDX, using Docframes's data formats. Read `AGENTS.md` (in the folder that `pnpm docframes guide` prints) first for design rules.

## Which job is this?

- A whole technology ("make a site about Kafka") → follow `recipes/topic.md`; it uses the workflow below for each visual.
- The opening of a doc set ("introduce X", "make a notebook for X") → `recipes/notebook.md`: the 3D notebook.
- A data flow ("follow the data through X") → `recipes/journey.md`: the 3D scroll journey, the standard for data flows.
- One section or one question → the workflow below.
- What changed between versions → "Version history" below.

## Inputs you need

- The source text (e.g. `docs/03-core-flow.md` section 1.7). Grep for the section; don't read giant files whole.
- The site's `src/visuals/index.ts` (existing diagrams/flows and their ids).
- Schemas: `json-schema/diagram.schema.json`, `json-schema/flow.schema.json`, `json-schema/changes.schema.json`.
- Catalogs: `catalog/icons.json`, `catalog/motions.json`, `catalog/components.json`.

## Workflow

1. **Decide the question.** One diagram answers one question ("who does what", "where does the data go in a shuffle"). Write it as the diagram title.
2. **Reuse before creating.** If a diagram with these nodes exists, write a new flow over it instead of a new diagram.
3. **Write the diagram** (`<id>.diagram.ts`, `defineDiagram` from `@docframes/diagram/validate`):
   - kebab-case ids; `kind` from the 8 kinds; `explanation` (1-4 sentences, vi + en) on every node a learner may wonder about.
   - `layout.mode: "auto"` unless positions carry meaning; for pipelines use `mode: "grid"` + `direction: "TB"`, one row per stage.
   - `emphasis` on the 1-2 central nodes. Groups for machines/clusters (`region`) or phases (`stage`).
   - A standalone diagram moves by default: packets run on every edge that is not `control` or `dashed`. To narrow it, put `packet: true` on the 1-4 edges that carry the main data (only those move then), or `packet: false` on the ones to keep still.
   - >12 nodes → split, connect with `drilldown`.
4. **Write the flow** (`<id>.flow.ts`, `defineFlow` from `@docframes/flow/validate`):
   - Arc: `problem` → `concept` → `mechanics` (1-4) → `result` → `optimize` (optional) → `recap`.
   - Each step: `label` (what happens, not "Step 3"), `body` (2-5 short sentences, `code` and **bold** only), `state` (what lights up), optional `lines`, `facts`, `analogy`, `claim`.
   - `state.dim: "rest"` + `lit`/`packets` to focus; `found` for results; `say` for one short callout; `hide` to reveal nodes progressively.
   - `packets` use edge ids `"from->to"`. Set them on every step where something travels, and on the recap for the whole path; leave them out only when truly nothing moves.
   - Numbers come from the source. Mark them `claim: "measured"` (lab), `"release-notes"`, `"illustration"` or `"background"`.
   - Add `sources: [{ label, href? }]` next to every `measured` or `release-notes` claim. `href` only for a page you have seen.
   - `data` on every step where rows change (see "Data in a step").
   - Analogies: everyday objects (`catalog/icons.json` → `life`). One per mechanics step at most.
5. **Register** everything in `src/visuals/index.ts` (`defineVisuals`).
6. **Validate**: `pnpm docframes validate src/visuals`, and `pnpm docframes check` when pages changed. Each issue has `path`, `message`, `hint`. Fix exactly what the hint says. Re-run. If it still fails after **two** repair rounds, stop and show the remaining issues to the user.
7. **Embed** in MDX: `<Diagram id="…" />` (add `interaction="inspect"` or `"none"` for less interaction), `<StepPlayer id="…" />`, plus `<Analogy>`, `<Compare>`, `<Expandable>`, `<Quiz>` where they help. Write vi first; add en.
8. **Check in the browser**: both themes, 375px width, step through with arrow keys, no console errors.
9. **Video, only if asked** (needs the optional `@docframes/video`): `pnpm docframes render <flow-id>` (MP4/WebM/GIF), `pnpm docframes still <flow-id> --step <n>` (PNG). See `recipes/flow-to-video.md`.

## Data in a step

```ts
data: {
  op: { vi: "Cộng theo sản phẩm", en: "Sum by product" },
  at: "reduce",                                  // node or group that does it
  // input: omit it. It is the previous data step's output. The flow's first table is the source.
  output: {
    columns: ["product", { vi: "doanh thu", en: "revenue" }],
    rows: [{ id: "milk", cells: ["Milk", 33], from: ["1", "10", "5"] }],   // made from these input rows
  },
}
```

- Give every row an `id`. A row that passes through keeps its id and needs no `from`.
- Never write which rows were dropped, merged or changed: Docframes works it out from ids and `from`. If the result looks wrong, the rows are wrong.
- Keep the same column label when the meaning is the same, so unchanged cells stay quiet.
- 4-15 rows, up to 6 columns. For big data show a sample and say so in `output.note`.
- `<DataTrace id="flow-id" />` shows all tables of a flow in one place.

## Everyday view

`flow.everyday = { labels, icons?, breaks? }` renames nodes and groups; `step.everyday = { label?, body }` retells the step. The reader gets a Technical / Everyday switch; `<StepPlayer id view="everyday" />` opens in that view. The technical name stays visible under each everyday name. Write it for every step, or not at all.

## Version history

`<id>.changes.ts` with `defineChanges` from `@docframes/flow/validate`, shown with `<Versions id="…" />`:

- `releases`: oldest first, `date` only when a source gives it.
- `changes`: `problem` (what hurt at this step), `solution` (what changed and why it helps), `milestones` (`{ version, type?, note? }`: arrived, became the default, was removed), `affects` (node, group or edge ids of the diagram), `claim`, `sources`.
- Use a coarse diagram of the whole path (8-10 nodes), so every change has a place.

## Output checklist

- [ ] Diagram title is a question/answer, not a noun soup.
- [ ] Every node has a kind-appropriate icon (default or explicit) and, where useful, an explanation.
- [ ] Flow starts with `problem` or `concept` and ends with `recap`.
- [ ] Every number traces to the source, has a claim level, and `sources` when measured or from release notes.
- [ ] Steps where rows change have `data`.
- [ ] Both languages present (or vi only, deliberately, with en falling back).
- [ ] `docframes validate` and `docframes check` clean, no warnings.
- [ ] Nothing from the AGENTS.md "Never" list.
