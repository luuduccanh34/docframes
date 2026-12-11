import type { NotebookInput } from "@docframes/notebook/schema"
import { defineNotebook } from "@docframes/notebook/validate"

/**
 * Spark, told with frame 2. Sheet: ai/frames/docs-2/spark.md.
 * Facts: spark repo, docs/01-overview.md, 02-architecture.md, 03-core-flow.md.
 */

type Chapter = NotebookInput["chapters"][number]
type Prop = NonNullable<Chapter["story"]>[number]["scene"][number]
type At = [number, number]
type Figure = Extract<Chapter["blocks"][number], { figure: unknown }>["figure"]
type Thing = Extract<Figure, { how: "steps" }>["picture"]["things"][number]
type Put = NonNullable<Extract<Figure, { how: "steps" }>["states"][number]["put"]>

// ---- story. Everyday words only until the last page, which gives things their real names.
const heap = (cols: number[], x: number, z: number, step = 0.82): Prop[] => cols.map((high, i) => ({ is: "crate", at: [x + (i % 4) * step, z + Math.floor(i / 4) * 0.8] as At, high }))
const shops = Array.from({ length: 12 }, (_, i): Prop => ({ is: "shop", at: [-4.3 + (i % 4) * 1.05, -2.3 + Math.floor(i / 4) * 1.35], size: 0.33 }))
/** Four desks, two on each page. The same room from page 7 to the end. */
const DESKS: At[] = [[-3.5, 0.3], [-1.5, 0.3], [1.5, 0.3], [3.5, 0.3]]
const room = (skip = -1, sheets = 0): Prop[] => [
  ...DESKS.filter((_, i) => i !== skip).map(([x, z]): Prop => ({ is: "person", at: [x, z - 0.75], role: "worker" })),
  ...DESKS.map((at): Prop => ({ is: "desk", at, sheets })),
]
const each = (z: number): Prop[] => DESKS.map(([x], i) => ({ is: "crate", at: [x, z], hero: i === 1 }))

const story: Chapter["story"] = [
  { say: "Cuối ngày, cửa hàng SuperMart gửi hóa đơn về văn phòng.", alt: "Một cửa hàng và một tờ hóa đơn số 7", scene: [{ is: "shop", at: [-2.4, -0.6], size: 1.25, name: "SuperMart" }, { is: "sheet", at: [2.4, 0.2], hero: true, size: 2 }] },
  { say: "Lúc còn ít cửa hàng, một người ngồi cộng là xong.", alt: "Một người ngồi bàn, cạnh một thùng hóa đơn", size: 2, scene: [{ is: "person", at: [-2.4, -1], role: "worker" }, { is: "desk", at: [-2.4, 0.2], sheets: 2 }, { is: "crate", at: [2.4, 0.3], hero: true }] },
  { say: "Rồi SuperMart có 1.000 cửa hàng. Một năm có 3 tỷ hóa đơn.", alt: "Rất nhiều cửa hàng và một núi thùng hóa đơn", scene: [...shops, ...heap([2, 3, 3, 2, 2, 3, 2, 1], 1.2, -1.2, 0.95)] },
  { say: "Giám đốc hỏi: “Quý này mỗi khu vực thu bao nhiêu, món nào bán chạy nhất?”", alt: "Giám đốc cầm tờ câu hỏi, đứng trước người làm và thùng hóa đơn", size: 1.6, scene: [{ is: "board", at: [-2.5, -1.7], lines: ["Mỗi khu vực thu bao nhiêu?", "Món nào bán chạy nhất?"], wide: 2.6 }, { is: "person", at: [-1.2, 0.6], role: "boss", hold: "sheet" }, { is: "person", at: [1.9, -0.7], role: "worker" }, { is: "desk", at: [1.9, 0.25], sheets: 2 }, { is: "crate", at: [3.9, 0], high: 2 }] },
  { say: "Một người lật từng tờ sẽ mất hàng chục năm.", alt: "Một người ngồi giữa núi thùng hóa đơn", scene: [...heap([3, 2, 3, 2, 2, 3, 2, 1], -4.4, -1.8, 0.95), { is: "person", at: [0.6, 0.2], role: "worker" }, { is: "desk", at: [0.6, 1], sheets: 4 }, ...heap([2, 3, 3, 1, 3, 2], 1.9, -1.8, 0.95)] },
  { say: "Thay người giỏi hơn, bàn rộng hơn cũng không kịp.", alt: "Vẫn núi thùng đó, người làm có bàn to hơn", scene: [...heap([3, 2, 3, 2, 2, 3, 2, 1], -4.4, -1.8, 0.95), { is: "person", at: [0.2, 0], role: "worker" }, { is: "desk", at: [0.2, 1.1], sheets: 8, size: 1.8 }, ...heap([2, 3, 3, 1], 1.9, -1.8, 0.95)] },
  { say: "Vậy thì chia thùng cho nhiều người, ai cũng làm cùng lúc. Có thêm một người lo cấp bàn.", alt: "Bốn người ngồi bốn bàn, mỗi bàn một thùng. Một người khác đứng phía sau lo cấp bàn", scene: [...room(-1, 1), ...each(1.6), { is: "person", at: [0.75, -2.2], role: "helper", hold: "board" }] },
  { say: "Trưởng phòng viết kế hoạch trước, rồi phát phiếu việc. Mỗi phiếu ghi đủ việc phải làm với một thùng của quý này.", alt: "Trưởng phòng đứng cạnh bảng kế hoạch, nhân viên ngồi chờ", scene: [{ is: "board", at: [-2.3, -2.3], lines: ["1. Chỉ mở thùng quý này", "2. Cộng tạm", "3. Gom theo khu vực"], wide: 3 }, { is: "person", at: [0, -1.9], role: "chief", hold: "board" }, ...room(), ...each(1.6)] },
  { say: "Ai cầm phiếu nào thì cộng tạm thùng đó, xong thì nộp.", alt: "Mỗi bàn có một mẩu giấy cộng tạm", scene: [...room(-1, 3), ...each(1.6), { is: "sheet", at: [-1.5, 2.5], hero: true, size: 0.62 }, { is: "sheet", at: [-3.5, 2.5], size: 0.62 }, { is: "sheet", at: [1.5, 2.5], size: 0.62 }, { is: "sheet", at: [3.5, 2.5], size: 0.62 }] },
  { say: "Rồi gom giấy cùng khu vực về một chỗ. Chuyển giấy qua lại là việc tốn công nhất.", alt: "Các mẩu giấy bay từ bàn này sang những hộp dán nhãn Bắc, Trung, Nam", scene: [...room(), { is: "bin", at: [-2.9, 2.2], name: "Bắc" }, { is: "bin", at: [0.6, 2.2], name: "Trung" }, { is: "bin", at: [3.2, 2.2], name: "Nam" }, { is: "fly", from: [-3.5, 0.3], to: [0.6, 2.2] }, { is: "fly", from: [-1.5, 0.3], to: [3.2, 2.2], hero: true }, { is: "fly", from: [1.5, 0.3], to: [-2.9, 2.2] }, { is: "fly", from: [3.5, 0.3], to: [0.6, 2.2] }] },
  { say: "Có người nghỉ giữa chừng? Đưa đúng phiếu đó cho người khác. Ai làm cũng ra cùng kết quả.", alt: "Một bàn trống, thùng của bàn đó chuyển sang bàn bên cạnh", scene: [...room(1), { is: "crate", at: [-3.5, 1.6] }, { is: "crate", at: [1.1, 1.6] }, { is: "crate", at: [1.95, 1.6], hero: true }, { is: "crate", at: [3.5, 1.6] }, { is: "person", at: [0, -1.9], role: "chief", hold: "board" }] },
  { say: "Giám đốc có câu trả lời.", alt: "Bảng kết quả đứng trước mặt giám đốc", size: 1.6, scene: [{ is: "board", at: [-2.4, -0.6], lines: ["Bán chạy nhất", "Bắc: Sữa", "Nam: Bánh"], wide: 2.3 }, { is: "person", at: [1.6, 0.4], role: "boss", hold: "sheet" }, { is: "person", at: [3.3, -0.4], role: "chief" }] },
  {
    say: "Giờ gọi mọi thứ bằng tên thật.", alt: "Trưởng phòng, người cấp bàn, nhân viên, thùng và giấy chuyển bàn, mỗi thứ có tên thật phía trước",
    scene: [{ is: "person", at: [-3.9, -1.6], role: "chief", hold: "board", name: "driver" }, { is: "person", at: [-1.5, -1.6], role: "helper", hold: "board", name: "cluster manager" }, { is: "person", at: [1.6, -2], role: "worker" }, { is: "desk", at: [1.6, -1.2], sheets: 2 }, { is: "person", at: [3.7, -2], role: "worker" }, { is: "sheet", at: [-0.7, 1.2], size: 0.9 }, { is: "label", at: [-0.7, 2.2], name: "task" }, { is: "label", at: [2.65, -0.3], name: "executor" }, { is: "label", at: [2.6, 2.4], name: "shuffle" }, { is: "desk", at: [3.7, -1.2], sheets: 2 }, { is: "crate", at: [-2.7, 1.2], hero: true, name: "partition" }, { is: "bin", at: [1.2, 1.4], name: "Bắc" }, { is: "bin", at: [3.9, 1.4], name: "Nam" }, { is: "fly", from: [1.2, 1.4], to: [3.9, 1.4], hero: true }],
    rename: [{ old: "Trưởng phòng", real: "driver" }, { old: "Nhân viên", real: "executor" }, { old: "Người cấp bàn", real: "cluster manager" }, { old: "Thùng hóa đơn", real: "partition" }, { old: "Phiếu việc", real: "task" }, { old: "Gom giấy", real: "shuffle" }],
  },
]


// ---- architecture
const drawings: NotebookInput["drawings"] = [
  {
    id: "spark", title: "Spark, tách từng lớp", start: "driver",
    layers: [
      { name: "Nơi viết code", parts: [{ id: "client", name: "Client", look: "screen", at: [0, 0], side: "right", what: "Chương trình của bạn: script, notebook hoặc spark-submit.", does: "Gửi code DataFrame hoặc SQL.", not: "Chạy phép tính trên dữ liệu lớn. Ở chế độ Classic, client nằm chung tiến trình với driver; bản vẽ này vẽ tách rời như Spark Connect." }] },
      { name: "Nơi lập kế hoạch", parts: [{ id: "driver", name: "Driver", look: "planner", at: [0, 0], side: "right", what: "Bộ não của một ứng dụng Spark.", does: "Biến code thành plan, cắt thành stage, giao task cho executor.", not: "Đọc dữ liệu đầu vào.", inside: "driver" }] },
      { name: "Nơi cấp máy", parts: [{ id: "cm", name: "Cluster manager", look: "tower", at: [92, -20], side: "right", what: "Người quản lý máy: Kubernetes, YARN hoặc Standalone.", does: "Khởi động executor khi driver xin.", not: "Biết gì về truy vấn." }] },
      { name: "Nơi làm việc", parts: [
        { id: "e1", name: "Executor 1", look: "machine", at: [-80, 18], side: "left", what: "Một tiến trình chạy trên một máy, có nhiều chỗ để chạy task cùng lúc.", does: "Chạy task, giữ cache, ghi shuffle file.", not: "Quyết định thứ tự việc." },
        { id: "e2", name: "Executor 2", look: "machine", at: [80, 18], side: "right", what: "Giống hệt Executor 1, chạy trên máy khác.", does: "Chạy task, giữ cache, ghi shuffle file. Lấy phần dữ liệu mình cần từ Executor 1.", not: "Quyết định thứ tự việc." },
      ] },
      { name: "Nơi chứa dữ liệu", parts: [{ id: "storage", name: "Storage", look: "drums", at: [0, 10], side: "right", what: "Kho dữ liệu: S3, HDFS, với file Parquet, Delta hoặc Iceberg. Không thuộc về Spark.", does: "Giữ dữ liệu đầu vào và kết quả.", not: "Tính toán." }] },
    ],
    links: [
      { from: "client", to: "driver", text: "code" },
      { from: "driver", to: "cm", text: "xin executor" },
      { from: "driver", to: "e1", text: "task" },
      { from: "storage", to: "e1", text: "đọc thẳng" },
      { from: "e1", to: "e2", text: "shuffle" },
    ],
  },
  {
    id: "driver", title: "Bên trong driver", start: "catalyst",
    layers: [
      { name: "Nhận và lập plan", parts: [
        { id: "session", name: "SparkSession", look: "screen", at: [-80, 10], side: "left", what: "Cửa vào của ứng dụng.", does: "Nhận code DataFrame hoặc SQL.", not: "Tối ưu hay chạy việc gì." },
        { id: "catalyst", name: "Catalyst", look: "planner", at: [80, 10], side: "right", what: "Bộ tối ưu truy vấn.", does: "Đẩy filter xuống, cắt cột thừa, chọn cách join rồi ra physical plan.", not: "Biết dữ liệu thật to bao nhiêu trước khi chạy. Nó chỉ ước lượng." },
      ] },
      { name: "Cắt và giao việc", parts: [
        { id: "dag", name: "DAGScheduler", look: "plain", at: [-80, 10], side: "left", what: "Người cắt plan.", does: "Cắt plan thành stage tại mỗi chỗ cần shuffle. Stage sau chờ stage trước xong.", not: "Chọn task chạy ở máy nào." },
        { id: "task", name: "TaskScheduler", look: "machine", at: [80, 10], side: "right", what: "Người giao việc.", does: "Biến mỗi partition thành một task, giao cho chỗ trống trên executor, ưu tiên nơi gần dữ liệu.", not: "Cắt stage." },
      ] },
      { name: "Theo dõi và điều chỉnh", parts: [
        { id: "mot", name: "MapOutputTracker", look: "drums", at: [-80, 10], side: "left", what: "Cuốn sổ ghi chỗ để shuffle file.", does: "Nhớ file nào nằm ở executor nào, mỗi đoạn bao nhiêu byte.", not: "Giữ dữ liệu shuffle. Dữ liệu nằm trên đĩa của executor." },
        { id: "aqe", name: "AQE", look: "planner", at: [80, 10], side: "right", what: "Phần sửa plan trong lúc chạy.", does: "Sau mỗi stage, dùng số liệu thật để gộp partition nhỏ, đổi cách join, tách phần quá lớn.", not: "Sửa stage đã chạy xong." },
      ] },
    ],
    links: [
      { from: "session", to: "catalyst", text: "code" },
      { from: "catalyst", to: "dag", text: "physical plan" },
      { from: "dag", to: "task", text: "stage" },
      { from: "mot", to: "aqe", text: "kích thước thật" },
    ],
  },
]

// ---- figures

/** kéo: three boxes, one to four people. Who does which box, in which turn. */
const turns = (people: number, boxes: [who: number, turn: number][]): Put => ({
  ...Object.fromEntries([0, 1, 2].map((t) => [`turn-${t + 1}`, { faded: t > Math.max(...boxes.map((b) => b[1])) }])),
  ...Object.fromEntries([0, 1, 2, 3].map((i) => [`person-${i + 1}`, { show: i < people }])),
  ...Object.fromEntries(boxes.map(([who, turn], i) => [`box-${i + 1}`, { at: [209 + turn * 130, 96 + who * 70] as At }])),
  wait: { show: people > 3 },
})
const share: Figure = {
  how: "drag", asks: "Thêm người thứ tư có nhanh hơn không?", axis: "Số người làm", claim: "illustration",
  picture: {
    high: 330,
    things: [
      ...[0, 1, 2].map((t): Thing => ({ id: `turn-${t + 1}`, is: "zone", at: [150 + t * 130, 34], wide: 118, high: 286, title: `Lượt ${t + 1}` })),
      ...[0, 1, 2, 3].map((i): Thing => ({ id: `person-${i + 1}`, is: "person", at: [76, 100 + i * 70], faded: i === 3 })),
      { id: "wait", is: "text", at: [209, 290], text: "ngồi chờ", quiet: true },
      ...[0, 1, 2].map((i): Thing => ({ id: `box-${i + 1}`, is: "crate", at: [209, 96 + i * 70], size: 1.2, hero: i === 1 })),
    ],
  },
  states: [
    { name: "1", says: "Một người làm lần lượt. Ba thùng mất ba lượt.", put: turns(1, [[0, 0], [0, 1], [0, 2]]) },
    { name: "2", says: "Hai người làm cùng lúc. Còn lại một thùng nên vẫn cần lượt thứ hai.", put: turns(2, [[0, 0], [1, 0], [0, 1]]) },
    { name: "3", says: "Mỗi người một thùng. Xong trong một lượt.", put: turns(3, [[0, 0], [1, 0], [2, 0]]) },
    { name: "4", says: "Vẫn một lượt. Chỉ có ba thùng nên người thứ tư ngồi chờ.", put: turns(4, [[0, 0], [1, 0], [2, 0]]) },
  ],
}

/** bật/tắt: a heap of 24 boxes, for one person or for eight. */
const deskAt = (i: number): At => [70 + (i % 4) * 140, 128 + Math.floor(i / 4) * 142]
const ROWS = [7, 6, 5, 4, 2]
const heapAt = (i: number): At => {
  let [row, left] = [0, i]
  while (left >= ROWS[row]!) left -= ROWS[row++]!
  return [196 + left * 52 + row * 26, 292 - row * 40]
}
const many: Figure = {
  how: "toggle", asks: "Vì sao một máy mạnh hơn không đủ?", axis: "Ai làm?", claim: "illustration",
  picture: {
    high: 310, note: "Hình vẽ ít người và ít thùng hơn số thật.",
    things: [
      ...Array.from({ length: 8 }, (_, i): Thing => ({ id: `person-${i}`, is: "person", at: [deskAt(i)[0], deskAt(i)[1] - 34], show: false })),
      { id: "alone", is: "person", at: [78, 282] },
      { id: "table", is: "table", at: [82, 282], wide: 96 },
      ...Array.from({ length: 24 }, (_, i): Thing => ({ id: `box-${i}`, is: "crate", at: heapAt(i), hero: i === 23 })),
    ],
  },
  states: [
    { name: "Một người", says: "3 tỷ tờ, một người. Mỗi tờ vài giây thì cũng hàng chục năm. Người giỏi hơn vẫn chỉ mở được một thùng mỗi lúc." },
    {
      name: "Nhiều người", says: "1.000 người, mỗi người 3 triệu tờ, làm cùng lúc. Thùng nào cũng có người mở.",
      put: {
        alone: { show: false }, table: { show: false },
        ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`person-${i}`, { show: true, after: i * 35 }])),
        ...Object.fromEntries(Array.from({ length: 24 }, (_, i) => [`box-${i}`, { at: [deskAt(i % 8)[0] - 34 + Math.floor(i / 8) * 34, deskAt(i % 8)[1]] as At, size: 0.72 }])),
      },
    },
  ],
}

/** bước: the accounting office. Nine slips: three desks, three regions each. */
const REGIONS = [["Bắc", "blue"], ["Trung", "amber"], ["Nam", "pink"]] as const
const slips = (put: (desk: number, region: number, i: number) => Put[string]): Put => Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`slip-${i}`, put(Math.floor(i / 3), i % 3, i)]))
const only = (id: string, show: boolean): Put => Object.fromEntries([0, 1, 2].map((d) => [`${id}-${d}`, { show }]))
const gathered: Put = { plan: { show: false }, ...only("box", false), ...only("tray", true), ...only("region", true) }
const office: Figure = {
  how: "steps", asks: "Bước nào khiến mọi người phải đi lại?", claim: "illustration",
  picture: {
    high: 330,
    things: [
      { is: "person", role: "chief", at: [280, 78] },
      { id: "plan", is: "sign", at: [318, 12], wide: 178, lines: ["Thùng của quý này", "Ba cột là đủ"] },
      ...[0, 1, 2].flatMap((d): Thing[] => [
        { is: "person", at: [110 + d * 170, 168] },
        { is: "table", at: [110 + d * 170, 168] },
        { id: `tray-${d}`, is: "zone", at: [48 + d * 170, 232], wide: 124, high: 66, show: false },
        { id: `region-${d}`, is: "text", at: [110 + d * 170, 318], text: REGIONS[d]![0], show: false },
        { id: `box-${d}`, is: "crate", at: [110 + d * 170, 276], size: 1.15, hero: d === 1 },
      ]),
      ...Array.from({ length: 9 }, (_, i): Thing => ({ id: `slip-${i}`, is: "slip", at: [110 + Math.floor(i / 3) * 170, 270], color: REGIONS[i % 3]![1], text: REGIONS[i % 3]![0][0]!, show: false })),
    ],
  },
  states: [
    { name: "Lập kế hoạch", real: "Catalyst", says: "Trưởng phòng đọc hết câu hỏi rồi mới giao việc: mở thùng nào, chép cột nào. Chưa ai đụng vào giấy." },
    { name: "Cộng tạm", real: "partial aggregation", says: "Mỗi người mở thùng của mình, ghi mỗi khu vực một mẩu giấy. Không ai phải hỏi ai.", put: { plan: { show: false }, ...slips((d, r) => ({ show: true, at: [72 + d * 170 + r * 38, 206] })) } },
    { name: "Gom theo khu vực", real: "shuffle", says: "Mẩu giấy cùng khu vực về cùng một bàn. Mọi người phải đi lại, nên đây là bước tốn công nhất.", put: { ...gathered, ...slips((d, r, i) => ({ show: true, at: [72 + r * 170 + d * 38, 265], after: i * 55 })) } },
    { name: "Cộng lần cuối", real: "final aggregation", says: "Mỗi bàn cộng ba mẩu giấy thành một con số. Trưởng phòng ghép lại là có báo cáo.", put: { ...gathered, ...slips((d, r) => ({ show: d === 0, at: [110 + r * 170, 265], size: 1.35 })) } },
  ],
}

const doc = (file: string, section: string) => [{ label: `spark/docs/${file}, ${section}` }]

export const sparkNotebook = defineNotebook({
  schemaVersion: 1,
  kind: "notebook",
  id: "spark",
  title: "Spark",
  cover: { question: "Làm sao để nhiều máy cùng trả lời một câu hỏi trên 3 tỷ hóa đơn?", object: "crate", color: "green" },
  hero: { mark: "7", name: "hóa đơn số 7", ticket: { tag: "Bánh", side: "đơn 7", value: "9", note: "cửa hàng S4" } },
  drawings,
  chapters: [
    {
      id: "intro", part: "intro", title: "Giới thiệu", asks: "Đọc cuốn sổ này thế nào?", minutes: 1,
      summary: "Cuốn sổ đi theo một tờ hóa đơn từ đầu đến cuối. Bạn sẽ thử lật trang, kéo hình và chọn lối đọc hợp với mình.",
      blocks: [
        { lead: "Cuốn sổ này dành cho người biết SQL cơ bản. Chưa cần biết gì về hệ phân tán. Nó không chỉ để đọc: hình nào cũng thử được. Kéo thanh dưới đây xem." },
        { figure: share },
        "Bạn vừa thấy một luật của Spark: có ba thùng thì nhiều nhất ba người làm cùng lúc. Các trang sau đều theo nhịp này, vài câu dẫn rồi tới một hình để thử.",
        { h: "Đọc xong bạn trả lời được" },
        { answers: ["Spark làm gì và không làm gì?", "Driver, executor và cluster manager khác nhau ra sao?", "Vì sao shuffle tốn kém?", "12 hóa đơn thành bảng báo cáo như thế nào?"] },
        { h: "Đi theo hóa đơn số 7" },
        "Cả cuốn dùng một ví dụ: chuỗi siêu thị SuperMart với 12 hóa đơn. Nhân vật chính là hóa đơn số 7, luôn có **màu cam**. Thấy màu đó ở đâu là thấy nó ở đó.",
        { h: "Nhãn cho biết tin được tới đâu" },
        { claims: true },
        { h: "Chọn lối đi" },
        { ways: [{ title: "Đọc từ đầu", text: "Khoảng 30 phút, lần lượt từng trang.", to: "overview" }, { title: "Chỉ có 10 phút", text: "Xem truyện ở Tổng quan, rồi Kiến trúc.", to: "overview/story" }] },
        { more: { title: "Cuốn sổ này không nói gì?", blocks: ["Cách cài đặt, tinh chỉnh cấu hình và streaming. Những phần đó nằm trong thư mục `docs/` của repo Spark."] } },
      ],
      close: "Cứ thử trước, đọc sau. Không có nút nào làm hỏng cuốn sổ.",
    },
    {
      id: "overview", part: "overview", title: "Tổng quan", asks: "Spark là gì, vì sao cần nó?", minutes: 5,
      summary: "Một người không thể lật hết 3 tỷ hóa đơn. Spark chia việc cho nhiều máy rồi gom kết quả lại. Có thể đọc bằng chữ hoặc xem dạng truyện.",
      story,
      blocks: [
        { lead: "SuperMart có 1.000 cửa hàng. Một năm có 3 tỷ hóa đơn. Giám đốc muốn biết mỗi khu vực thu bao nhiêu trong quý này, và món nào bán chạy nhất." },
        { figure: many },
        "Có hai cái khó cùng lúc: một người không đọc hết, và một bàn cũng không chứa hết. Mua máy mạnh hơn chỉ đẩy lùi cái khó, còn chia việc thì giải quyết được cả hai.",
        { h: "Spark là người tổ chức việc chia đó" },
        "**Apache Spark** nhận câu hỏi của bạn, lập kế hoạch, chia dữ liệu cho nhiều máy cùng làm rồi gom kết quả. Bạn viết SQL hoặc Python như với một bảng bình thường.",
        { columns: [{ title: "Hợp với", items: ["Dữ liệu quá lớn cho một máy", "Join và tổng hợp nặng", "SQL, Python và ML ở cùng một chỗ"] }, { title: "Không hợp với", items: ["Dữ liệu vừa trong một máy", "Giao dịch từng dòng như app bán hàng", "Câu hỏi cần trả lời tức thì"] }] },
        { more: { title: "Spark có phải là nơi chứa dữ liệu không?", blocks: ["Không. Dữ liệu nằm ở S3, HDFS hoặc kho khác, dưới dạng file Parquet, Delta hay Iceberg. Spark đến đọc, tính xong thì ghi trả lại."] } },
      ],
      close: "Dữ liệu lớn thì chia việc. Spark lo phần chia và phần gom.",
    },
    {
      id: "architecture", part: "architecture", title: "Kiến trúc", asks: "Spark gồm những gì?", minutes: 5, before: "overview",
      summary: "Tách Spark thành từng lớp: nơi bạn viết code, nơi lập kế hoạch, nơi cấp máy, nơi làm việc và kho dữ liệu. Xem mỗi phần làm gì và không làm gì.",
      blocks: [
        { lead: "Nhấc Spark ra thành từng lớp, lớp gần bạn nhất ở trên cùng. Bấm vào một phần để xem nó làm gì, và không làm gì." },
        { drawing: "spark" },
        "Chỉ ba vai là của Spark: **driver** nghĩ, **executor** làm, **cluster manager** cấp máy. Kho dữ liệu ở dưới cùng là của bạn, Spark chỉ đến đọc và ghi.",
        { figure: { how: "guess", asks: "Dữ liệu đầu vào 300 GB có đi qua driver không?", claim: "background", options: ["Có, driver đọc rồi chia cho executor", "Không, executor đọc thẳng từ kho", "Chỉ khi dùng YARN"], answer: 1, why: "Driver chỉ gửi đi task, tức là chỉ dẫn đọc phần nào. Nếu dữ liệu phải qua driver thì một máy lại thành điểm nghẽn, đúng thứ Spark sinh ra để tránh." } },
        { more: { title: "Ai làm trước, ai làm sau?", blocks: [{ ordered: true, list: ["Client gửi code. Chưa có gì chạy.", "Gặp lệnh cần kết quả như `show()`, driver tối ưu plan rồi cắt thành stage.", "Driver xin executor, cluster manager cấp máy rồi đứng ngoài việc tính.", "Mỗi task xử lý một partition. Giữa hai stage, các executor trao đổi dữ liệu với nhau.", "Kết quả nhỏ về driver. Kết quả lớn được executor ghi thẳng ra kho."] }] } },
      ],
      close: "Mỗi phần một việc. Driver không chạm vào dữ liệu, executor không quyết định thứ tự.",
    },
    {
      id: "data-flow", part: "data-flow", title: "Data flow", asks: "Hóa đơn số 7 đi đâu?", minutes: 8, before: "architecture", journey: "supermart",
      summary: "Đi theo hóa đơn số 7 trong cảnh 3D, qua lọc, gắn khu vực, chuyển máy, cộng và xếp hạng, tới khi nó nằm trong bảng báo cáo.",
      blocks: [
        { lead: "Trang trước cho biết Spark gồm những gì. Trang này đi cùng dữ liệu: một tờ hóa đơn rời kho, đổi máy, đổi dạng, rồi nằm trong bảng báo cáo." },
        { hero: "Hóa đơn số 7, món Bánh, số tiền 9, ở cửa hàng S4. Bạn sẽ cuộn để đi theo nó." },
        "Trên đường đi, để ý ba chỗ: lúc nó **ở trong RAM**, lúc nó **nằm trên đĩa**, và lúc nó **sang máy khác**. Chỗ thứ ba là shuffle, đoạn tốn kém nhất.",
        { muted: "Các con số trong hành trình được chạy thử bằng lab của repo Spark.", claim: "measured", sources: doc("03-core-flow.md", "1.10") },
      ],
      close: "Dữ liệu đổi chỗ và đổi dạng. Phần tốn kém là lúc đổi chỗ.",
    },
    {
      id: "example", part: "example", title: "Ví dụ", asks: "Ngoài đời nó giống cái gì?", minutes: 5, before: "data-flow",
      summary: "Kể lại đúng các bước đó bằng một văn phòng kế toán, rồi tăng lên 3 tỷ hóa đơn để thấy chỗ nào bắt đầu nghẽn.",
      blocks: [
        { lead: "Cùng những bước của hóa đơn số 7, nhưng máy được thay bằng người, và mạng được thay bằng lối đi giữa các bàn." },
        { figure: office },
        "Chỉ một bước bắt mọi người đứng dậy: gom theo khu vực. Với Spark cũng vậy, vì **shuffle** phải đi qua đĩa và mạng. Cộng tạm trước giúp số giấy phải chuyển ít đi nhiều.",
        { h: "Khi có 3 tỷ hóa đơn" },
        { table: { columns: ["12 hóa đơn", "3 tỷ hóa đơn"], rows: [["Số thùng", "3", "khoảng 2.400"], ["Dòng phải chuyển bàn", "10", "tối đa 12 triệu"], ["Chỗ nghẽn", "không có", "mở thùng, tức đọc file"]], claims: ["measured", "illustration"], sources: doc("03-core-flow.md", "1.11") } },
        "Các bước không đổi. Cái đổi là số người, và chỗ phải chờ.",
        { more: { title: "Con số 3 tỷ tính từ đâu?", blocks: ["Từ 300 GB Parquet, mỗi partition 128 MB và 5.000 khóa (5 khu vực, 1.000 sản phẩm). Đây là phép tính, chưa phải số đo."] } },
      ],
      close: "Quy mô đổi, các bước thì không.",
    },
    {
      id: "versions", part: "versions", title: "Phiên bản", asks: "Spark đã thay đổi gì?", minutes: 5, before: "data-flow",
      summary: "Từ 3.0 đến 4.3, mỗi bản sửa vấn đề gì và nằm ở bước nào trong đường đi của dữ liệu. Chọn một bản để thấy bước đó sáng lên.",
      blocks: [{ lead: "Mỗi phiên bản sửa vài chỗ trên đường đi của dữ liệu. Chọn một bản, những bước bị đổi sẽ sáng lên." }, { versions: "spark-versions" }],
      close: "Đa số thay đổi nhắm vào hai chỗ: plan biết tự sửa, và shuffle bớt tốn kém.",
    },
  ],
})
