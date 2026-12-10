import { camel } from "./names"

/** Files for `docframes new topic <id>`. Every gap is marked TODO, and `docframes check` fails until they are gone. */
export function topicFiles(id: string, title: string): Record<string, string> {
  const page = (order: number, part: string, heading: string, description: string, body: string) =>
    `---\ntitle: ${JSON.stringify(heading)}\ndescription: ${JSON.stringify(description)}\nsection: ${id}\norder: ${order}\ntopic: ${id}\npart: ${part}\n---\n\n${body.trim()}\n`

  return {
    [`content/vi/${id}/what.mdx`]: page(1, "what", `${title} là gì?`, "TODO một câu: nó giúp được gì", `
<Glance
  is="TODO nó là loại công cụ gì"
  does="TODO nhận gì, trả ra gì"
  where="TODO đứng sau cái gì, trước cái gì"
  notFor="TODO khi nào nên dùng thứ khác"
/>

## Vị trí trong hệ thống

TODO nhìn từ toàn bộ bài toán: ai đưa dữ liệu vào, ai dùng kết quả.

<Diagram id="${id}-system" interaction="none" />
`),
    [`content/vi/${id}/problem.mdx`]: page(2, "problem", "Vì sao nó ra đời?", "TODO bài toán thật, nói trong một câu", `
## Bài toán thật

TODO một tình huống cụ thể: bao nhiêu dữ liệu, cần trả lời câu gì, cách cũ hỏng ở đâu.

## Cùng bài toán ngoài đời

<Analogy icon="receipt" title="TODO" breaks="TODO chỗ ví dụ này không còn đúng">
TODO cùng bài toán, với người và đồ vật. Ví dụ này sẽ được dùng lại ở các phần sau.
</Analogy>

## Từ đó suy ra thiết kế

TODO mỗi khó khăn ở trên dẫn tới quyết định thiết kế nào.
`),
    [`content/vi/${id}/system-flow.mdx`]: page(3, "system-flow", "Các thành phần phối hợp ra sao?", "TODO", `
## Toàn cảnh

<Diagram id="${id}-system" />

## Từng thành phần

TODO mỗi thành phần: là gì, vai trò, nói chuyện với ai.
`),
    [`content/vi/${id}/data-flow.mdx`]: page(4, "data-flow", "Dữ liệu biến đổi ra sao?", "TODO", `
Một ví dụ nhỏ, đi từ đầu vào tới kết quả. Mỗi bước cho thấy dòng nào đi vào, dòng nào đi ra.

<StepPlayer id="${id}-flow" />

## Cả hành trình

<DataTrace id="${id}-flow" />
`),
    [`content/vi/${id}/example.mdx`]: page(5, "example", "Kể lại bằng chuyện đời thường", "TODO", `
Cùng flow ở phần trước, nhưng mỗi thành phần là một người hoặc một đồ vật quen thuộc.

<StepPlayer id="${id}-flow" view="everyday" />

## Ở quy mô thật

TODO cùng các bước đó khi dữ liệu lớn: điều gì thay đổi, có số thì phải có nguồn.
`),
    [`content/vi/${id}/versions.mdx`]: page(6, "versions", "Đã thay đổi gì qua các phiên bản?", "TODO", `
Chọn một phiên bản để xem nó sửa vấn đề gì và ở bước nào.

<Versions id="${id}-versions" />

## So với công cụ tương tự

<Compare
  columns={["${title}", "TODO"]}
  rows={[{ label: "Hợp nhất khi", values: ["TODO", "TODO"] }]}
/>
`),
    [`src/visuals/${id}/system.diagram.ts`]: `import { defineDiagram } from "@docframes/diagram/validate"

export const ${camel(id)}System = defineDiagram({
  schemaVersion: 1,
  id: "${id}-system",
  title: { vi: "TODO ${title}: toàn cảnh", en: "TODO ${title}: overview" },
  layout: { mode: "auto", direction: "LR" },
  nodes: [
    { id: "source", kind: "storage", label: { vi: "Nguồn dữ liệu", en: "Source" }, explanation: { vi: "TODO", en: "TODO" } },
    { id: "core", kind: "compute", label: "${title}", emphasis: true, explanation: { vi: "TODO", en: "TODO" } },
    { id: "target", kind: "storage", label: { vi: "Nơi nhận", en: "Target" }, explanation: { vi: "TODO", en: "TODO" } },
  ],
  edges: [
    { from: "source", to: "core", label: "TODO", variant: "data" },
    { from: "core", to: "target", label: "TODO", variant: "data" },
  ],
})
`,
    [`src/visuals/${id}/main.flow.ts`]: `import { defineFlow } from "@docframes/flow/validate"

/** TODO source of the example and its numbers. */
export const ${camel(id)}Flow = defineFlow({
  schemaVersion: 1,
  id: "${id}-flow",
  title: { vi: "TODO", en: "TODO" },
  diagram: "${id}-system",
  everyday: {
    labels: { source: "TODO", core: "TODO", target: "TODO" },
    breaks: { vi: "TODO", en: "TODO" },
  },
  steps: [
    {
      kind: "problem",
      label: { vi: "Dữ liệu và câu hỏi", en: "The data and the question" },
      body: { vi: "TODO", en: "TODO" },
      everyday: { body: { vi: "TODO", en: "TODO" } },
      state: { lit: ["source"], dim: "rest" },
      data: {
        op: { vi: "Dữ liệu gốc", en: "Source rows" },
        at: "source",
        output: {
          columns: ["id", "key", "value"],
          rows: [
            { id: "1", cells: [1, "a", 10] },
            { id: "2", cells: [2, "a", 5] },
            { id: "3", cells: [3, "b", 7] },
          ],
        },
      },
      claim: "illustration",
    },
    {
      kind: "mechanics",
      label: { vi: "TODO thao tác đầu tiên", en: "TODO first operation" },
      body: { vi: "TODO", en: "TODO" },
      everyday: { body: { vi: "TODO", en: "TODO" } },
      state: { lit: ["core"], packets: ["source->core"], dim: "rest" },
      // Input is the previous step's output. "from" says which input rows made each output row.
      data: {
        op: { vi: "Cộng theo key", en: "Sum by key" },
        at: "core",
        output: {
          columns: ["key", "value"],
          rows: [
            { id: "a", cells: ["a", 15], from: ["1", "2"] },
            { id: "b", cells: ["b", 7], from: ["3"] },
          ],
        },
      },
      claim: "illustration",
    },
    {
      kind: "recap",
      label: { vi: "Tóm tắt", en: "Recap" },
      body: { vi: "TODO", en: "TODO" },
      everyday: { body: { vi: "TODO", en: "TODO" } },
      state: { lit: ["target"], packets: ["core->target"] },
    },
  ],
})
`,
    [`src/visuals/${id}/versions.changes.ts`]: `import { defineChanges } from "@docframes/flow/validate"

/** TODO release notes used. */
export const ${camel(id)}Versions = defineChanges({
  schemaVersion: 1,
  id: "${id}-versions",
  title: { vi: "${title} qua các phiên bản", en: "${title} across versions" },
  diagram: "${id}-system",
  // Oldest first. Leave the date out when you don't have a source for it.
  releases: [{ version: "1.0", summary: "TODO" }],
  changes: [
    {
      id: "first-change",
      title: "TODO",
      type: "new",
      problem: { vi: "TODO điều gì gây khó ở bước này", en: "TODO what hurt at this step" },
      solution: { vi: "TODO thay đổi gì, vì sao giúp được", en: "TODO what changed and why it helps" },
      milestones: [{ version: "1.0" }],
      affects: ["core"],
      claim: "background",
    },
  ],
})
`,
  }
}
