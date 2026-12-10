import { defineDiagram } from "@docframes/diagram/validate"

/** Sample diagram. Replace with your own; keep one question per diagram. */
export const requestPath = defineDiagram({
  schemaVersion: 1,
  id: "request-path",
  title: { vi: "Một request web đi qua những đâu", en: "Where a web request goes" },
  layout: { mode: "auto", direction: "LR" },
  groups: [{ id: "backend", label: "Backend" }],
  nodes: [
    {
      id: "browser",
      kind: "client",
      label: { vi: "Trình duyệt", en: "Browser" },
      explanation: { vi: "Gửi request HTTP và hiển thị kết quả.", en: "Sends the HTTP request and renders the result." },
    },
    {
      id: "app",
      kind: "service",
      label: "App server",
      emphasis: true,
      group: "backend",
      explanation: {
        vi: "Chạy code xử lý: kiểm tra quyền, hỏi cache, nếu thiếu thì hỏi database.",
        en: "Runs the handler: checks access, asks the cache, falls back to the database.",
      },
    },
    {
      id: "cache",
      kind: "storage",
      label: "Cache",
      sublabel: "Redis",
      icon: "zap",
      group: "backend",
      explanation: { vi: "Bộ nhớ nhanh cho dữ liệu hay dùng.", en: "Fast memory for data that is read often." },
    },
    {
      id: "db",
      kind: "storage",
      label: "Database",
      sublabel: "Postgres",
      group: "backend",
      explanation: { vi: "Nơi lưu dữ liệu gốc. Chậm hơn cache nhưng luôn đúng.", en: "The source of truth. Slower than the cache but always right." },
    },
  ],
  edges: [
    { from: "browser", to: "app", label: "GET /orders", variant: "data" },
    { from: "app", to: "cache", label: { vi: "hỏi trước", en: "ask first" } },
    { from: "app", to: "db", label: { vi: "khi cache trống", en: "on miss" }, variant: "dashed" },
  ],
})
