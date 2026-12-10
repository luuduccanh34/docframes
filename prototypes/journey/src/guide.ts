import type { Product } from "./story"

/** The two chapters before the data flow, and the flow's metadata. Content: ai/frames/flow-1/spark.md, questions 17-20. */
export type Shot = { at: [number, number, number]; w: number; x: number }
export type Step = {
  id: string
  name: string
  title: string
  /** Story time the scene plays at, so the thing being explained is at work. */
  s: number
  shot: Shot
  /** Ring on the ground around the thing being explained: x, z, radius. */
  ring?: [number, number, number]
  labels?: string[]
  /** Trusted markup written in this file. */
  html: string
}

const card = (rows: [string, string][], facts: string[]) =>
  `<dl class="about">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl><ul class="facts">${facts.map((f) => `<li>${f}</li>`).join("")}</ul>`

export const BRIEF: Step[] = [
  {
    id: "tinh-huong", name: "Tình huống", title: "Bạn phụ trách dữ liệu của SuperMart", s: 0,
    shot: { at: [-3, 1.4, -8], w: 27, x: 0.2 },
    html: `<p>Chuỗi có 4 cửa hàng, chia làm hai khu vực Bắc và Nam. Sáng nay giám đốc nhắn cho bạn:</p>
      <blockquote>Quý 4 vừa rồi, hai món bán chạy nhất ở mỗi khu vực là gì?</blockquote>
      <p>Bán chạy ở đây tính theo doanh thu.</p>`,
  },
  {
    id: "du-lieu", name: "Dữ liệu", title: "Trong tay bạn có 12 hóa đơn", s: 12,
    shot: { at: [0.2, 0.6, 0], w: 20, x: 0.19 }, labels: ["file-0", "file-1", "file-2"],
    html: `<p>Chúng nằm trong 3 file. Đây là vài dòng:</p>
      <table class="mini"><thead><tr><th>Đơn</th><th>Cửa hàng</th><th>Món</th><th>Tiền</th><th>Ngày</th></tr></thead><tbody>
      <tr data-hero><td>7</td><td>S4</td><td>Bánh</td><td>9</td><td>08/10</td></tr>
      <tr><td>12</td><td>S3</td><td>Bánh</td><td>11</td><td>12/10</td></tr>
      <tr><td>1</td><td>S1</td><td>Sữa</td><td>10</td><td>02/10</td></tr>
      <tr><td>3</td><td>S1</td><td>Sữa</td><td>20</td><td>15/09</td></tr></tbody></table>
      <p>Có hai chỗ vướng: hóa đơn <b>không ghi khu vực</b>, và có đơn <b>nằm ngoài quý 4</b>.</p>`,
  },
  {
    id: "cong-cu", name: "Công cụ", title: "12 đơn thì tính tay. 3 tỷ đơn thì sao?", s: 42,
    shot: { at: [28, 0, -13], w: 88, x: 0.17 },
    html: `<p>Một máy sẽ làm rất lâu, hoặc không đủ bộ nhớ. <b>Spark</b> chia việc cho nhiều máy cùng làm rồi gom kết quả lại.</p>
      <table class="mini"><thead><tr><th></th><th>Bài này</th><th>Quy mô lớn</th></tr></thead><tbody>
      <tr><td>Hóa đơn</td><td>12</td><td>3 tỷ</td></tr>
      <tr><td>Phần dữ liệu</td><td>3</td><td>khoảng 2.400</td></tr></tbody></table>
      <p class="term">Cột bên phải là ước lượng. Bài này dùng 12 đơn để thấy rõ từng bước; cách Spark làm vẫn như vậy.</p>`,
  },
  {
    id: "doan-thu", name: "Đoán thử", title: "Đoán thử trước khi xem", s: 12,
    shot: { at: [0.2, 0.6, 1], w: 16, x: 0.19 },
    html: `<p>Ở khu vực <b>Nam</b>, món nào có doanh thu quý 4 cao nhất?</p>
      <div class="guess" role="group" aria-label="Chọn một món"><button type="button" data-guess="Sữa">Sữa</button><button type="button" data-guess="Bánh">Bánh</button><button type="button" data-guess="Nước">Nước</button></div>
      <p class="term" data-guess-note>Không chắc cũng không sao. Cuối hành trình ta sẽ kiểm tra.</p>`,
  },
]

export const TOUR: Step[] = [
  {
    id: "hoa-don", name: "Hóa đơn", title: "Hóa đơn: thứ ta đi theo", s: 12, labels: ["hero"],
    shot: { at: [-0.2, 0.7, 2.4], w: 12, x: 0.2 },
    html: card([
      ["Là gì", "Một dòng trong bảng <code>orders</code>: cửa hàng nào, món gì, bao nhiêu tiền, ngày nào."],
      ["Vai trò", "Được lọc, đóng dấu, chia thùng rồi cộng lại. Mọi thứ khác trong cảnh đều làm việc trên nó."],
      ["Vì sao theo đơn 7", "Nó đi hết chặng đường và gặp một đơn đến từ máy khác."],
    ], ["12 dòng", "Màu trên mặt là món hàng"]),
  },
  {
    id: "partition", name: "Partition", title: "Partition: một phần của dữ liệu", s: 12, labels: ["file-0", "file-1", "file-2"],
    shot: { at: [0.4, 0.6, 0], w: 20, x: 0.19 }, ring: [-0.2, 0, 6],
    html: card([
      ["Là gì", "Một phần của bảng, giao cho đúng một người xử lý. Trong cảnh là chiếc thùng có số."],
      ["Vai trò", "Ở đây mỗi file thành một partition, nên có 3 thùng."],
      ["Vì sao cần", "Dữ liệu có chia phần thì nhiều người mới làm cùng lúc được."],
    ], ["3 partition lúc đọc", "4 partition sau khi chia lại"]),
  },
  {
    id: "driver", name: "Driver", title: "Driver: người lập kế hoạch", s: 21, labels: ["driver"],
    shot: { at: [11.6, 4.6, -13], w: 25, x: 0.19 }, ring: [11, -14.5, 3.2],
    html: card([
      ["Là gì", "Chương trình điều phối cả công việc. Trong cảnh là tháp điều khiển."],
      ["Vai trò", "Đọc câu hỏi, chia thành việc nhỏ, giao việc và nhớ dữ liệu đang nằm ở máy nào."],
      ["Vì sao cần", "Các máy không tự biết phải làm gì và ai làm phần nào."],
      ["Không làm", "Không xử lý hóa đơn. Hóa đơn không đi qua nó."],
    ], ["1 driver", "Giao 3 task ở Stage 1"]),
  },
  {
    id: "executor", name: "Executor", title: "Executor: nơi việc được làm", s: 54, labels: ["exec-0", "exec-1"],
    shot: { at: [16, 0.8, -0.6], w: 33, x: 0.19 },
    html: card([
      ["Là gì", "Một tiến trình chạy trên máy trong cụm, có CPU và bộ nhớ riêng. Trong cảnh là nền nhà E0, E1."],
      ["Vai trò", "Cho task chỗ chạy, và giữ kết quả tạm trên đĩa của mình. Khoảng trống giữa hai nền là mạng."],
      ["Vì sao cần", "Thêm executor thì làm được nhiều việc cùng lúc hơn."],
    ], ["2 executor, mỗi cái 2 core", "E0 nhận thùng 1", "E1 nhận thùng 0 và 2"]),
  },
  {
    id: "task", name: "Task", title: "Task: một người, một thùng", s: 54, labels: ["task-0", "task-1", "task-2"],
    shot: { at: [14.4, 1.2, -1], w: 22, x: 0.2 }, ring: [14, -1, 7],
    html: card([
      ["Là gì", "Việc nhỏ nhất trong Spark: xử lý đúng một partition. Trong cảnh là cửa kiểm tra."],
      ["Vai trò", "Lọc đơn sai quý, gắn khu vực, rồi chia ngăn. Ba việc này làm liền một mạch."],
      ["Vì sao cần", "Việc nhỏ thì chia đều được, và hỏng thì chỉ làm lại đúng phần đó."],
    ], ["Stage 1: 3 task", "Stage 2: 4 task", "Stage 3: 4 task"]),
  },
  {
    id: "ram-dia", name: "RAM và đĩa", title: "RAM và đĩa: nơi dữ liệu dừng lại", s: 113, labels: ["ram-0", "ram-1", "disk-0", "disk-1", "disk-2"],
    shot: { at: [31, 1.2, -6.5], w: 39, x: 0.19 },
    html: card([
      ["Là gì", "Hai chỗ để của mỗi executor. RAM là khay trên cao, đĩa là tủ có 4 ngăn."],
      ["Vai trò", "RAM giữ bản sao bảng cửa hàng để tra nhanh. Đĩa giữ hàng đã chia ngăn, chờ task sau tới lấy."],
      ["Vì sao cần", "RAM nhanh nhưng ít. Đĩa chậm hơn nhưng chứa được nhiều, và file còn đó sau khi task xong."],
      ["Lưu ý", "Đĩa này thuộc về từng máy. Máy chết thì mất."],
    ], ["2 bản sao trong RAM", "3 file shuffle trên đĩa"]),
  },
  {
    id: "shuffle", name: "Shuffle", title: "Shuffle: chia lại để gặp nhau", s: 127, labels: ["truck-0", "truck-1", "bin-0", "bin-1", "bin-2", "bin-3"],
    shot: { at: [31.5, 0.8, -19], w: 34, x: 0.19 },
    html: card([
      ["Là gì", "Bước chia lại dữ liệu theo khóa. Ở đây khóa là khu vực và món."],
      ["Vai trò", "Đưa các đơn cùng khu vực, cùng món về chung một thùng."],
      ["Vì sao cần", "Không nằm chung chỗ thì không cộng được."],
      ["Cái giá", "Ghi ra đĩa, rồi hàng khác máy phải đi xe tải qua mạng."],
    ], ["648 B được chuyển", "358 B đi qua mạng"]),
  },
]

/** Clicking a name in the data flow opens the matching card. */
export const CARD_OF: Record<string, number> = { hero: 0, file: 1, driver: 2, exec: 3, task: 4, ram: 5, disk: 5, stores: 5, truck: 6, bin: 6 }

export const METER_FIELDS = ["Giai đoạn", "Nơi chạy", "Số dòng", "Partition", "Shuffle", "Dữ liệu nằm ở"] as const
/** One row per stop of the data flow. Source: spark/docs/03-core-flow.md 1.7 and the per-executor lab. */
export const METERS: Record<string, readonly [string, string, string, string, string, string]> = {
  "mo-dau": ["Chưa chạy", "Chưa có", "12", "3", "Chưa có", "Storage"],
  "tram-1": ["Stage 1", "3 task, 2 executor", "12", "3", "Chưa có", "Storage"],
  "tram-2": ["Stage 1", "E0: 1 task, E1: 2 task", "12 → 10", "3", "Chưa có", "RAM của task"],
  "tram-3": ["Stage 1", "E0: 1 task, E1: 2 task", "10 → 10", "3", "Chưa có", "RAM của task"],
  "tram-4": ["Cuối Stage 1", "E0: 1 task, E1: 2 task", "10 → 10", "3 → 4", "Ghi 648 B", "Đĩa executor"],
  "tram-5": ["Đầu Stage 2", "E0: 2 task, E1: 2 task", "10", "4", "Đọc 648 B, 358 B qua mạng", "Đĩa → RAM"],
  "tram-6": ["Stage 2", "E0: 2 task, E1: 2 task", "10 → 5", "4", "Đã đọc xong", "RAM của task"],
  "tram-7": ["Stage 3", "Task 3.2 ở E1", "5 → 4", "4, trống 3", "Đọc 285 B, 86 B qua mạng", "RAM của task"],
  ket: ["Xong", "Driver nhận kết quả", "4", "Không còn", "Đã xong", "Driver"],
}

export const ANSWER: Product = "Bánh"
export const verdict = (guess: Product | null) =>
  guess === null ? "Bánh đứng đầu khu vực Nam với 20, chỉ hơn Sữa 1." :
  guess === ANSWER ? "Bạn đoán Bánh, và bạn đúng. Bánh được 20, chỉ hơn Sữa 1." :
  `Bạn đoán ${guess}. Đáp án là Bánh với 20, ${guess === "Sữa" ? "chỉ hơn Sữa 1" : "còn Nước được 4"}.`
