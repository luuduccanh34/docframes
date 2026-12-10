/** Data of the SuperMart job (spark/docs/03-core-flow.md 0.1, 1.7, 1.8). Story time `s` runs 0..END and is driven by scroll. */
export type Product = "Sữa" | "Bánh" | "Nước"
export type Order = {
  id: number
  lane: 0 | 1 | 2
  slot: 0 | 1 | 2 | 3
  store: string
  region: "Bắc" | "Nam"
  product: Product
  amount: number
  date: string
  /** Shuffle partition it ends in; null when the filter drops it. */
  bin: 0 | 1 | 2 | 3 | null
}

const order = (
  id: number, lane: Order["lane"], slot: Order["slot"], store: string, region: Order["region"],
  product: Product, amount: number, date: string, bin: Order["bin"],
): Order => ({ id, lane, slot, store, region, product, amount, date, bin })

export const ORDERS: Order[] = [
  order(1, 0, 0, "S1", "Bắc", "Sữa", 10, "02/10", 3),
  order(2, 0, 1, "S2", "Bắc", "Bánh", 5, "03/10", 1),
  order(3, 0, 2, "S1", "Bắc", "Sữa", 20, "15/09", null),
  order(4, 0, 3, "S3", "Nam", "Sữa", 7, "05/10", 3),
  order(9, 1, 0, "S4", "Nam", "Sữa", 12, "10/10", 3),
  order(10, 1, 1, "S1", "Bắc", "Sữa", 15, "11/10", 3),
  order(11, 1, 2, "S2", "Bắc", "Nước", 3, "01/08", null),
  order(12, 1, 3, "S3", "Nam", "Bánh", 11, "12/10", 0),
  order(5, 2, 0, "S2", "Bắc", "Sữa", 8, "06/10", 3),
  order(6, 2, 1, "S1", "Bắc", "Bánh", 6, "07/10", 1),
  order(7, 2, 2, "S4", "Nam", "Bánh", 9, "08/10", 0),
  order(8, 2, 3, "S3", "Nam", "Nước", 4, "09/10", 3),
]
export const HERO = 7

export const PRODUCT_COLOR: Record<Product, string> = { Sữa: "#3f7df6", Bánh: "#ffb42b", Nước: "#ee6a9b" }

/** One group (region, product) after the final sum, and its rank inside the region (S2.a, S3). */
export type Sum = { region: "Bắc" | "Nam"; product: Product; amount: number; bin: 0 | 1 | 3; rank: 1 | 2 | 3; /** Place on arrival, before ranking. */ arrives: 0 | 1 | 2 }
export const SUMS: Sum[] = [
  { region: "Nam", product: "Bánh", amount: 20, bin: 0, rank: 1, arrives: 2 },
  { region: "Bắc", product: "Bánh", amount: 11, bin: 1, rank: 2, arrives: 0 },
  { region: "Bắc", product: "Sữa", amount: 33, bin: 3, rank: 1, arrives: 1 },
  { region: "Nam", product: "Sữa", amount: 19, bin: 3, rank: 2, arrives: 0 },
  { region: "Nam", product: "Nước", amount: 4, bin: 3, rank: 3, arrives: 1 },
]
export const sumOf = (o: Order) => SUMS.findIndex((x) => x.region === o.region && x.product === o.product)

/** Which machine does what, as measured with two executors. */
export const execOfLane = (lane: number) => (lane === 1 ? 0 : 1)
export const execOfBin = (bin: number) => (bin === 1 || bin === 2 ? 0 : 1)
export const overNetwork = (o: Order) => o.bin !== null && execOfLane(o.lane) !== execOfBin(o.bin)

export const END = 200
/** When each stop holds still, in story time. `at` is where jumping to the stop lands. */
export const STOPS = [
  { id: "mo-dau", name: "Mở đầu", at: 0, from: 0, to: 8 },
  { id: "tram-1", name: "Giao việc", at: 21, from: 13, to: 26 },
  { id: "tram-2", name: "Lọc", at: 60, from: 45, to: 62 },
  { id: "tram-3", name: "Gắn khu vực", at: 85, from: 68, to: 87 },
  { id: "tram-4", name: "Ghi đĩa", at: 111, from: 97, to: 113 },
  { id: "tram-5", name: "Qua mạng", at: 134, from: 119, to: 136 },
  { id: "tram-6", name: "Cộng", at: 150, from: 142, to: 152 },
  { id: "tram-7", name: "Xếp hạng", at: 176, from: 161, to: 178 },
  { id: "ket", name: "Báo cáo", at: END, from: 188, to: END },
] as const

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
export const ease = (v: number) => { const t = clamp01(v); return t * t * t * (t * (t * 6 - 15) + 10) }
export const span = (s: number, a: number, b: number) => clamp01((s - a) / (b - a))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** Story time of each event, shared by the scene and the on-page counters. */
export const gateAt = (o: Order) => 47 + o.slot * 3
export const stampAt = (o: Order) => 78 + o.slot * 1.8
export const fileAt = (o: Order) => 99 + o.slot * 2.6 + o.lane * 0.5
export const FILE = 2.6
/** A row leaves the disk copy, and lands in its new bin. */
export const fetchAt = (o: Order) => (overNetwork(o) ? 119.5 : 121 + o.slot * 0.9)
export const landAt = (o: Order) => (overNetwork(o) ? 133 : fetchAt(o) + 5)
export const DRIVE = [123, 129] as const
export const mergeAt = (i: number) => 142.5 + i * 0.7
export const MERGE = 3.6
export const DRIVE_2 = [156, 160] as const
export const RANK_AT = 164
export const CUT_AT = 170.5
export const REPORT_AT = 181
