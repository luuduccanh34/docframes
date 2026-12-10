import type { At, Chapter, Drawing, Prop, StoryPage } from "../types"

/** Sheet: ai/frames/docs-2/spark.md. Facts: spark repo, docs/01-overview.md, 02-architecture.md, 03-core-flow.md. */

export const cover = { title: "Spark", question: "Làm sao để nhiều máy cùng trả lời một câu hỏi trên 3 tỷ hóa đơn?" }

export const chapters: Chapter[] = [
  { id: "gioi-thieu", title: "Giới thiệu", asks: "Đọc cuốn sổ này thế nào?", minutes: 1, color: "#f0a388", summary: "Cuốn sổ đi theo một tờ hóa đơn từ đầu đến cuối. Bạn sẽ thử lật trang, kéo hình và chọn lối đọc hợp với mình." },
  { id: "tong-quan", title: "Tổng quan", asks: "Spark là gì, vì sao cần nó?", minutes: 5, color: "#f2d08a", summary: "Một người không thể lật hết 3 tỷ hóa đơn. Spark chia việc cho nhiều máy rồi gom kết quả lại. Có thể đọc bằng chữ hoặc xem dạng truyện." },
  { id: "kien-truc", title: "Kiến trúc", asks: "Spark gồm những gì?", minutes: 5, color: "#a9c4ea", before: "Tổng quan", summary: "Tách Spark thành từng lớp: nơi bạn viết code, nơi lập kế hoạch, nơi cấp máy, nơi làm việc và kho dữ liệu. Xem mỗi phần làm gì và không làm gì." },
  { id: "data-flow", title: "Data flow", asks: "Hóa đơn số 7 đi đâu?", minutes: 8, color: "#9fd3bb", before: "Kiến trúc", summary: "Đi theo hóa đơn số 7 trong cảnh 3D, qua lọc, gắn khu vực, chuyển máy, cộng và xếp hạng, tới khi nó nằm trong bảng báo cáo." },
  { id: "vi-du", title: "Ví dụ", asks: "Ngoài đời nó giống cái gì?", minutes: 5, color: "#e3b5cf", before: "Data flow", summary: "Kể lại đúng các bước đó bằng một văn phòng kế toán, rồi tăng lên 3 tỷ hóa đơn để thấy chỗ nào bắt đầu nghẽn." },
  { id: "phien-ban", title: "Phiên bản", asks: "Spark đã thay đổi gì?", minutes: 5, color: "#c9c2ea", before: "Data flow", summary: "Từ 3.0 đến 4.3, mỗi bản sửa vấn đề gì và nằm ở bước nào trong đường đi của dữ liệu. Chọn một bản để thấy bước đó sáng lên." },
]

// ---- story. Everyday words only until the last page, which gives things their real names.
const heap = (cols: number[], x: number, z: number, step = 0.82): Prop[] => cols.map((high, i) => ({ is: "crate", at: [x + (i % 4) * step, z + Math.floor(i / 4) * 0.8] as At, high }))
const shops = Array.from({ length: 12 }, (_, i): Prop => ({ is: "shop", at: [-4.3 + (i % 4) * 1.05, -2.3 + Math.floor(i / 4) * 1.35], size: 0.33 }))
/** Four desks, two on each page. The same room from page 7 to the end. */
const DESKS: At[] = [[-3.5, 0.3], [-1.5, 0.3], [1.5, 0.3], [3.5, 0.3]]
const room = (skip = -1, sheets = 0): Prop[] => DESKS.flatMap((at, i): Prop[] => [
  { is: "person", at: [at[0], at[1] - 0.75], role: "worker", gone: i === skip },
  { is: "desk", at, sheets },
])
const each = (z: number): Prop[] => DESKS.map(([x], i) => ({ is: "crate", at: [x, z], hero: i === 1 }))

export const story: StoryPage[] = [
  { say: "Cuối ngày, cửa hàng SuperMart gửi hóa đơn về văn phòng.", alt: "Một cửa hàng và một tờ hóa đơn số 7", scene: [{ is: "shop", at: [-2.4, -0.6], size: 1.25, name: "SuperMart" }, { is: "sheet", at: [2.4, 0.2], hero: true, size: 2 }] },
  { say: "Lúc còn ít cửa hàng, một người ngồi cộng là xong.", alt: "Một người ngồi bàn, cạnh một thùng hóa đơn", size: 2, scene: [{ is: "person", at: [-2.4, -1], role: "worker" }, { is: "desk", at: [-2.4, 0.2], sheets: 2 }, { is: "crate", at: [2.4, 0.3], hero: true }] },
  { say: "Rồi SuperMart có 1.000 cửa hàng. Một năm có 3 tỷ hóa đơn.", alt: "Rất nhiều cửa hàng và một núi thùng hóa đơn", scene: [...shops, ...heap([2, 3, 3, 2, 2, 3, 2, 1], 1.2, -1.2, 0.95)] },
  { say: "Giám đốc hỏi: “Quý này mỗi khu vực thu bao nhiêu, món nào bán chạy nhất?”", alt: "Giám đốc cầm tờ câu hỏi, đứng trước người làm và thùng hóa đơn", size: 1.6, scene: [{ is: "board", at: [-2.5, -1.7], lines: ["Mỗi khu vực thu bao nhiêu?", "Món nào bán chạy nhất?"], wide: 2.6 }, { is: "person", at: [-1.2, 0.6], role: "boss", hold: "sheet" }, { is: "person", at: [1.9, -0.7], role: "worker" }, { is: "desk", at: [1.9, 0.25], sheets: 2 }, { is: "crate", at: [3.9, 0], high: 2 }] },
  { say: "Một người lật từng tờ sẽ mất hàng chục năm.", alt: "Một người ngồi giữa núi thùng hóa đơn", scene: [...heap([3, 2, 3, 2, 2, 3, 2, 1], -4.4, -1.8, 0.95), { is: "person", at: [0.6, 0.2], role: "worker" }, { is: "desk", at: [0.6, 1], sheets: 4 }, ...heap([2, 3, 3, 1, 3, 2], 1.9, -1.8, 0.95)] },
  { say: "Thay người giỏi hơn, bàn rộng hơn cũng không kịp.", alt: "Vẫn núi thùng đó, người làm có bàn to hơn", scene: [...heap([3, 2, 3, 2, 2, 3, 2, 1], -4.4, -1.8, 0.95), { is: "person", at: [0.2, 0], role: "worker" }, { is: "desk", at: [0.2, 1.1], sheets: 8, size: 1.8 }, ...heap([2, 3, 3, 1], 1.9, -1.8, 0.95)] },
  { say: "Vậy thì chia thùng cho nhiều người, ai cũng làm cùng lúc. Có thêm một người lo cấp bàn.", alt: "Bốn người ngồi bốn bàn, mỗi bàn một thùng. Một người khác đứng phía sau lo cấp bàn", scene: [...room(-1, 1), ...each(1.6), { is: "person", at: [0.75, -2.2], role: "desks", hold: "board" }] },
  { say: "Trưởng phòng viết kế hoạch trước: chỉ mở thùng của quý này.", alt: "Trưởng phòng đứng cạnh bảng kế hoạch, nhân viên ngồi chờ", scene: [{ is: "board", at: [-2.3, -2.3], lines: ["1. Chỉ mở thùng quý này", "2. Cộng tạm", "3. Gom theo khu vực"], wide: 3 }, { is: "person", at: [0, -1.9], role: "chief", hold: "board" }, ...room(), ...each(1.6)] },
  { say: "Mỗi người cộng tạm phần của mình trước.", alt: "Mỗi bàn có một mẩu giấy cộng tạm", scene: [...room(-1, 3), ...each(1.6), { is: "sheet", at: [-1.5, 2.5], hero: true, size: 0.62 }, { is: "sheet", at: [-3.5, 2.5], size: 0.62 }, { is: "sheet", at: [1.5, 2.5], size: 0.62 }, { is: "sheet", at: [3.5, 2.5], size: 0.62 }] },
  { say: "Rồi gom giấy cùng khu vực về một chỗ. Chuyển giấy qua lại là việc tốn công nhất.", alt: "Các mẩu giấy bay từ bàn này sang những hộp dán nhãn Bắc, Trung, Nam", scene: [...room(), { is: "bin", at: [-2.9, 2.2], name: "Bắc" }, { is: "bin", at: [0.6, 2.2], name: "Trung" }, { is: "bin", at: [3.2, 2.2], name: "Nam" }, { is: "fly", from: [-3.5, 0.3], to: [0.6, 2.2] }, { is: "fly", from: [-1.5, 0.3], to: [3.2, 2.2], hero: true }, { is: "fly", from: [1.5, 0.3], to: [-2.9, 2.2] }, { is: "fly", from: [3.5, 0.3], to: [0.6, 2.2] }] },
  { say: "Có người nghỉ giữa chừng? Giao lại đúng thùng đó cho người khác.", alt: "Một bàn trống, thùng của bàn đó chuyển sang bàn bên cạnh", scene: [...room(1), { is: "crate", at: [-3.5, 1.6] }, { is: "crate", at: [1.1, 1.6] }, { is: "crate", at: [1.95, 1.6], hero: true }, { is: "crate", at: [3.5, 1.6] }, { is: "person", at: [0, -1.9], role: "chief", hold: "board" }] },
  { say: "Giám đốc có câu trả lời.", alt: "Bảng kết quả đứng trước mặt giám đốc", size: 1.6, scene: [{ is: "board", at: [-2.4, -0.6], lines: ["Bán chạy nhất", "Bắc: Sữa", "Nam: Bánh"], wide: 2.3 }, { is: "person", at: [1.6, 0.4], role: "boss", hold: "sheet" }, { is: "person", at: [3.3, -0.4], role: "chief" }] },
  {
    say: "Giờ gọi mọi thứ bằng tên thật.", alt: "Trưởng phòng, người cấp bàn, nhân viên, thùng và giấy chuyển bàn, mỗi thứ có tên thật phía trước",
    scene: [{ is: "person", at: [-3.9, -1.6], role: "chief", hold: "board", name: "driver" }, { is: "person", at: [-1.5, -1.6], role: "desks", hold: "board", name: "cluster manager" }, { is: "person", at: [1.6, -2], role: "worker" }, { is: "desk", at: [1.6, -1.2], sheets: 2 }, { is: "person", at: [3.7, -2], role: "worker" }, { is: "label", at: [2.65, -0.3], name: "executor" }, { is: "label", at: [2.6, 2.4], name: "shuffle" }, { is: "desk", at: [3.7, -1.2], sheets: 2 }, { is: "crate", at: [-2.7, 1.2], hero: true, name: "partition" }, { is: "bin", at: [1.2, 1.4], name: "Bắc" }, { is: "bin", at: [3.9, 1.4], name: "Nam" }, { is: "fly", from: [1.2, 1.4], to: [3.9, 1.4], hero: true }],
    rename: [{ old: "Trưởng phòng", real: "driver" }, { old: "Nhân viên", real: "executor" }, { old: "Người cấp bàn", real: "cluster manager" }, { old: "Thùng hóa đơn", real: "partition" }, { old: "Gom giấy", real: "shuffle" }],
    breaks: "Nhân viên thật nhớ việc mình làm. Task của Spark chạy xong là hết, máy nào cũng làm lại được.",
  },
]

// ---- architecture
export const drawings: Record<string, Drawing> = {
  spark: {
    id: "spark", title: "Spark, tách từng lớp",
    layers: [
      { name: "Nơi viết code", parts: [{ id: "client", name: "Client", u: 0, v: 0, look: "screen", side: "right", what: "Chương trình của bạn: script, notebook hoặc spark-submit.", role: "Gửi code DataFrame hoặc SQL.", not: "Chạy phép tính trên dữ liệu lớn. Ở chế độ Classic, client nằm chung tiến trình với driver; bản vẽ này vẽ tách rời như Spark Connect." }] },
      { name: "Nơi lập kế hoạch", parts: [{ id: "driver", name: "Driver", u: 0, v: 0, look: "planner", side: "right", what: "Bộ não của một ứng dụng Spark.", role: "Biến code thành plan, cắt thành stage, giao task cho executor.", not: "Đọc dữ liệu đầu vào.", inside: "driver" }] },
      { name: "Nơi cấp máy", parts: [{ id: "cm", name: "Cluster manager", u: 92, v: -20, look: "tower", side: "right", what: "Người quản lý máy: Kubernetes, YARN hoặc Standalone.", role: "Khởi động executor khi driver xin.", not: "Biết gì về truy vấn." }] },
      { name: "Nơi làm việc", parts: [
        { id: "e1", name: "Executor 1", u: -80, v: 18, look: "machine", side: "left", what: "Một tiến trình chạy trên một máy, có nhiều chỗ để chạy task cùng lúc.", role: "Chạy task, giữ cache, ghi shuffle file.", not: "Quyết định thứ tự việc." },
        { id: "e2", name: "Executor 2", u: 80, v: 18, look: "machine", side: "right", what: "Giống hệt Executor 1, chạy trên máy khác.", role: "Chạy task, giữ cache, ghi shuffle file. Lấy phần dữ liệu mình cần từ Executor 1.", not: "Quyết định thứ tự việc." },
      ] },
      { name: "Nơi chứa dữ liệu", parts: [{ id: "storage", name: "Storage", u: 0, v: 10, look: "drums", side: "right", what: "Kho dữ liệu: S3, HDFS, với file Parquet, Delta hoặc Iceberg. Không thuộc về Spark.", role: "Giữ dữ liệu đầu vào và kết quả.", not: "Tính toán." }] },
    ],
    links: [
      { from: "client", to: "driver", text: "code" },
      { from: "driver", to: "cm", text: "xin executor" },
      { from: "driver", to: "e1", text: "task" },
      { from: "storage", to: "e1", text: "đọc thẳng" },
      { from: "e1", to: "e2", text: "shuffle", both: true },
    ],
  },
  driver: {
    id: "driver", title: "Bên trong driver",
    layers: [
      { name: "Nhận và lập plan", parts: [
        { id: "session", name: "SparkSession", u: -80, v: 10, look: "screen", side: "left", what: "Cửa vào của ứng dụng.", role: "Nhận code DataFrame hoặc SQL.", not: "Tối ưu hay chạy việc gì." },
        { id: "catalyst", name: "Catalyst", u: 80, v: 10, look: "planner", side: "right", what: "Bộ tối ưu truy vấn.", role: "Đẩy filter xuống, cắt cột thừa, chọn cách join rồi ra physical plan.", not: "Biết dữ liệu thật to bao nhiêu trước khi chạy. Nó chỉ ước lượng." },
      ] },
      { name: "Cắt và giao việc", parts: [
        { id: "dag", name: "DAGScheduler", u: -80, v: 10, look: "plain", side: "left", what: "Người cắt plan.", role: "Cắt plan thành stage tại mỗi chỗ cần shuffle. Stage sau chờ stage trước xong.", not: "Chọn task chạy ở máy nào." },
        { id: "task", name: "TaskScheduler", u: 80, v: 10, look: "machine", side: "right", what: "Người giao việc.", role: "Biến mỗi partition thành một task, giao cho chỗ trống trên executor, ưu tiên nơi gần dữ liệu.", not: "Cắt stage." },
      ] },
      { name: "Theo dõi và điều chỉnh", parts: [
        { id: "mot", name: "MapOutputTracker", u: -80, v: 10, look: "drums", side: "left", what: "Cuốn sổ ghi chỗ để shuffle file.", role: "Nhớ file nào nằm ở executor nào, mỗi đoạn bao nhiêu byte.", not: "Giữ dữ liệu shuffle. Dữ liệu nằm trên đĩa của executor." },
        { id: "aqe", name: "AQE", u: 80, v: 10, look: "planner", side: "right", what: "Phần sửa plan trong lúc chạy.", role: "Sau mỗi stage, dùng số liệu thật để gộp partition nhỏ, đổi cách join, tách phần quá lớn.", not: "Sửa stage đã chạy xong." },
      ] },
    ],
    links: [
      { from: "session", to: "catalyst", text: "code" },
      { from: "catalyst", to: "dag", text: "physical plan" },
      { from: "dag", to: "task", text: "stage" },
      { from: "mot", to: "aqe", text: "kích thước thật" },
    ],
  },
}
