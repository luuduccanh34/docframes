import { defineDiagram } from "@docframes/diagram/validate"

/** How Docframes's pieces fit together. Used on the docs home page. */
export const docframesSystem = defineDiagram({
  schemaVersion: 1,
  id: "docframes-system",
  title: { vi: "Docframes gồm những gì", en: "What Docframes is made of" },
  layout: { mode: "grid" },
  groups: [
    { id: "repo", label: { vi: "Repo học tập (vd. spark)", en: "Learning repo (e.g. spark)" } },
    { id: "docframes", label: "docframes" },
  ],
  nodes: [
    {
      id: "mdx",
      kind: "concept",
      label: { vi: "Bài viết MDX", en: "MDX articles" },
      sublabel: "content/vi · content/en",
      icon: "file-text",
      group: "repo",
      pos: { col: 0, row: 0 },
      explanation: {
        vi: "Phần chữ. Song ngữ, frontmatter sinh menu, bài liên quan và bài nên học trước.",
        en: "The prose. Bilingual; frontmatter drives the nav, related topics and prerequisites.",
      },
    },
    {
      id: "visuals",
      kind: "concept",
      label: { vi: "Diagram + flow", en: "Diagrams + flows" },
      sublabel: "*.diagram.ts · *.flow.ts",
      icon: "workflow",
      group: "repo",
      pos: { col: 0, row: 1 },
      explanation: {
        vi: "Dữ liệu, không phải code vẽ. AI viết file theo JSON Schema, `docframes validate` bắt lỗi kèm gợi ý sửa.",
        en: "Data, not drawing code. AI writes files against the JSON Schema; `docframes validate` catches mistakes with repair hints.",
      },
    },
    {
      id: "shell",
      kind: "client",
      label: "Site shell",
      sublabel: { vi: "copy từ registry", en: "copied from registry" },
      icon: "layers",
      group: "repo",
      pos: { col: 0, row: 2 },
      explanation: {
        vi: "Header, sidebar, mục lục, tìm kiếm. Cài bằng shadcn registry nên mỗi repo có thể chỉnh riêng.",
        en: "Header, sidebar, table of contents, search. Installed from the shadcn registry, so each repo can customize it.",
      },
    },
    {
      id: "packages",
      kind: "service",
      label: "@docframes/*",
      sublabel: "diagram · flow · learn · content",
      icon: "boxes",
      emphasis: true,
      group: "docframes",
      pos: { col: 1.4, row: 1 },
      explanation: {
        vi: "Phần dùng chung, cập nhật bằng cách nâng version: renderer diagram, StepPlayer, component học tập, pipeline MDX.",
        en: "The shared core, updated by bumping a version: diagram renderer, StepPlayer, learning components, MDX pipeline.",
      },
    },
    {
      id: "tokens",
      kind: "storage",
      label: "Tokens",
      sublabel: "color · type · motion",
      icon: "layers",
      group: "docframes",
      pos: { col: 2.6, row: 0.4 },
      explanation: {
        vi: "Mọi màu, cỡ chữ, khoảng cách, thời lượng chuyển động. Component không bao giờ viết màu cứng.",
        en: "Every color, type size, spacing and motion duration. Components never hardcode colors.",
      },
    },
    {
      id: "ai",
      kind: "actor",
      label: { vi: "Lớp AI", en: "AI layer" },
      sublabel: "AGENTS.md · SKILL.md · schema",
      icon: "book",
      group: "docframes",
      pos: { col: 2.6, row: 1.6 },
      explanation: {
        vi: "Quy tắc thiết kế, danh sách cấm, catalog icon và motion, JSON Schema. Đọc trước khi AI viết UI ở repo khác.",
        en: "Design rules, the ban list, icon and motion catalogs, JSON Schemas. Read before AI builds UI in another repo.",
      },
    },
  ],
  edges: [
    { from: "mdx", to: "packages", label: "renderMdx" },
    { from: "visuals", to: "packages", label: "defineVisuals" },
    { from: "shell", to: "packages" },
    { from: "packages", to: "tokens", variant: "control" },
    { from: "ai", to: "packages", label: { vi: "hướng dẫn dùng", en: "explains" }, variant: "dashed" },
  ],
})
