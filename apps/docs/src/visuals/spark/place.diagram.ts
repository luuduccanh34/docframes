import { defineDiagram } from "@docframes/diagram/validate"

/** Source: spark repo, docs/01-overview.md 1.2. */
export const sparkPlace = defineDiagram({
  schemaVersion: 1,
  id: "spark-place",
  title: { vi: "Spark đứng ở đâu trong hệ thống dữ liệu", en: "Where Spark sits in a data system" },
  layout: { mode: "grid" },
  nodes: [
    {
      id: "source",
      kind: "external",
      label: { vi: "Nguồn", en: "Sources" },
      sublabel: { vi: "App DB, log, API", en: "App DB, logs, APIs" },
      pos: { col: 0, row: 0 },
      explanation: {
        vi: "Nơi dữ liệu sinh ra: hóa đơn từ quầy thu ngân, log từ web. Spark chỉ đọc từ đây khi cần.",
        en: "Where data is born: receipts from the till, logs from the web. Spark only reads from here when needed.",
      },
    },
    {
      id: "ingestion",
      kind: "queue",
      label: { vi: "Thu thập", en: "Ingestion" },
      sublabel: "Kafka, CDC, Airbyte",
      pos: { col: 1, row: 0 },
      explanation: {
        vi: "Chuyển dữ liệu từ nguồn về kho. Spark có thể tham gia (Structured Streaming đọc Kafka) nhưng không thay message broker.",
        en: "Moves data from the sources into storage. Spark can take part (Structured Streaming reads Kafka) but does not replace a message broker.",
      },
    },
    {
      id: "storage",
      kind: "storage",
      label: { vi: "Kho dữ liệu", en: "Storage" },
      sublabel: "S3, HDFS, Parquet",
      pos: { col: 2, row: 0 },
      explanation: {
        vi: "Nơi dữ liệu nằm lâu dài. Spark là khách của kho: đọc ra, tính, ghi lại. Nó không có kho riêng.",
        en: "Where data lives for the long run. Spark is a guest here: it reads, computes and writes back. It has no storage of its own.",
      },
    },
    {
      id: "spark",
      kind: "compute",
      label: "Spark",
      sublabel: { vi: "Xử lý dữ liệu", en: "Transformation" },
      emphasis: true,
      pos: { col: 2, row: 1.15 },
      explanation: {
        vi: "Vai trò chính: làm sạch, join, tổng hợp dữ liệu quá lớn cho một máy.",
        en: "Its main job: clean, join and aggregate data that is too big for one machine.",
      },
    },
    {
      id: "serving",
      kind: "client",
      label: { vi: "Phục vụ", en: "Serving" },
      sublabel: { vi: "Báo cáo, API, ML", en: "Reports, APIs, ML" },
      pos: { col: 3, row: 0 },
      explanation: {
        vi: "Nơi con người dùng kết quả. Spark ghi bảng kết quả cho phần này, không trả lời trực tiếp từng người dùng.",
        en: "Where people use the results. Spark writes result tables for it; it does not answer individual users directly.",
      },
    },
  ],
  edges: [
    { from: "source", to: "ingestion", variant: "data" },
    { from: "ingestion", to: "storage", variant: "data" },
    { from: "storage", to: "spark", label: { vi: "đọc", en: "read" }, variant: "data", fromSide: "left", toSide: "left" },
    { from: "spark", to: "storage", label: { vi: "ghi", en: "write" }, variant: "data", fromSide: "right", toSide: "right" },
    { from: "storage", to: "serving", variant: "data" },
  ],
})
