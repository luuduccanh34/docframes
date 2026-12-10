import { defineDiagram } from "@docframes/diagram/validate"

/** Small moving diagram without a flow. Used on the "Diagram IR" page to show interaction levels. */
export const cacheAside = defineDiagram({
  schemaVersion: 1,
  id: "cache-aside",
  title: { vi: "Một request đọc dữ liệu đi qua đâu", en: "Where a read request goes" },
  layout: { mode: "grid" },
  nodes: [
    {
      id: "browser",
      kind: "client",
      label: { vi: "Trình duyệt", en: "Browser" },
      pos: { col: 0, row: 0.5 },
      explanation: { vi: "Gửi request và chờ một câu trả lời.", en: "Sends a request and waits for one answer." },
    },
    {
      id: "api",
      kind: "service",
      label: "API",
      emphasis: true,
      pos: { col: 1.3, row: 0.5 },
      explanation: {
        vi: "Hỏi cache trước. Chỉ khi cache không có mới đọc database, rồi ghi lại vào cache.",
        en: "Asks the cache first. Only on a miss does it read the database, then it writes the result to the cache.",
      },
    },
    {
      id: "cache",
      kind: "storage",
      label: "Cache",
      sublabel: "in-memory",
      pos: { col: 2.6, row: 0 },
      explanation: { vi: "Giữ các kết quả vừa dùng trong bộ nhớ nên trả lời nhanh.", en: "Keeps recent results in memory, so it answers fast." },
    },
    {
      id: "db",
      kind: "storage",
      label: "Database",
      pos: { col: 2.6, row: 1 },
      explanation: { vi: "Nguồn dữ liệu gốc. Chậm hơn cache nhưng luôn đầy đủ.", en: "The source of truth. Slower than the cache, but complete." },
    },
  ],
  edges: [
    { from: "browser", to: "api", label: "request", packet: true },
    { from: "api", to: "cache", label: { vi: "hỏi trước", en: "ask first" }, packet: true },
    { from: "api", to: "db", label: { vi: "khi cache không có", en: "on a miss" }, variant: "dashed" },
  ],
})
