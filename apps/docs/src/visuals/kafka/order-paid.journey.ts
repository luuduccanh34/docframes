import type { JourneyInput } from "@docframes/journey/schema"
import { defineJourney } from "@docframes/journey/validate"

/**
 * Kafka, told with frame "flow 1". Sheet: ai/frames/flow-1/kafka.md.
 * The events and their partitions are made up for teaching; how Kafka behaves comes from its documentation.
 */

type Parcel = JourneyInput["parcels"][number]
const event = (id: string, order: number, what: string, color: Parcel["color"], home: string, extra: Partial<Parcel> = {}): Parcel => ({ id, home, color, face: { tag: `Đơn ${order}`, value: what }, ...extra })

const DESIGN = { label: "Kafka 4.4, Design", href: "https://kafka.apache.org/44/design/design/" }
const INTRO = { label: "Kafka 4.4, Introduction", href: "https://kafka.apache.org/44/getting-started/introduction/" }
const CONSUMER = { label: "Kafka 4.2, KafkaConsumer", href: "https://kafka.apache.org/42/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html" }
const DOCS = "background" as const

/** Broker n stands at z. Broker 2 leads p1 at the start. */
const Z = { 1: -13, 2: 0, 3: 13 } as const
const p1 = (broker: 1 | 2 | 3, note: string) => ({ id: `p1-${broker}`, shape: "shelf" as const, at: [38, Z[broker] - 3] as [number, number], on: `b${broker}`, grid: [3, 1] as [number, number], name: "p1", label: { text: `p1 ở broker ${broker}`, note }, card: broker === 2 ? "partition" : "ban-sao" })

export const orderPaidJourney = defineJourney({
  schemaVersion: 1,
  kind: "journey",
  id: "order-paid",
  title: "Đi theo tin “đơn 7 đã trả tiền”",
  brand: "Kafka",
  summary: "Một tin nhắn đi từ ứng dụng bán hàng tới bộ phận giao hàng, kể cả khi một máy chết giữa đường.",
  mode: "stream",
  hero: { parcel: "d", card: "su-kien" },

  world: {
    floors: [
      { id: "b1", name: "B1", rects: [[26, -18.2, 45.5, -9.6]], names: [[28, -10.8]], label: { text: "Broker 1" }, card: "broker" },
      { id: "b2", name: "B2", rects: [[26, -6, 45.5, 5]], names: [[28, 3.6]], label: { text: "Broker 2" }, card: "broker" },
      { id: "b3", name: "B3", rects: [[26, 8.6, 45.5, 17]], names: [[28, 15.8]], label: { text: "Broker 3" }, card: "broker" },
    ],
    places: [
      { id: "don-moi", shape: "bin", at: [-0.6, 0], grid: [3, 2], label: { text: "Tin chờ gửi" }, card: "su-kien" },
      { id: "producer", shape: "gate", at: [8, 0], label: { text: "Producer", note: "ứng dụng bán hàng" }, card: "producer" },
      { id: "p0", shape: "shelf", at: [31, -16], on: "b1", grid: [3, 1], name: "p0", label: { text: "p0 ở broker 1" }, card: "partition" },
      p1(1, "bản sao"),
      p1(2, "leader"),
      { id: "p2", shape: "shelf", at: [31, 10], on: "b3", grid: [3, 1], name: "p2", label: { text: "p2 ở broker 3" }, card: "partition" },
      p1(3, "bản sao"),
      ...([1, 2, 3] as const).map((n) => ({ id: `den-${n}`, shape: "lamp" as const, at: [26.8, Z[n] - (n === 2 ? 5 : 3.6)] as [number, number], on: `b${n}` })),
      { id: "controller", shape: "tower", at: [52, -8], label: { text: "Controller", note: "canh các broker" }, card: "controller" },
      { id: "so-cum", shape: "panel", at: [53, -1], title: "Sổ của cụm", rows: [["Leader của p1", "Broker 2"], ["Bản theo kịp", "3"]], label: { text: "Sổ của cụm" }, card: "controller" },
      { id: "consumer", shape: "gate", at: [56, 13], label: { text: "Consumer", note: "ứng dụng giao hàng" }, card: "consumer" },
      { id: "so-doc", shape: "panel", at: [58, 7], title: "Nhóm giao hàng", rows: [["p1 đọc tiếp từ", "0"]], label: { text: "Offset đã ghi" }, card: "consumer" },
      { id: "giao-hang", shape: "bin", at: [65, 13], grid: [2, 1], tone: "done", label: { text: "Việc giao hàng", note: "{n} tin" }, card: "consumer" },
    ],
    belts: [
      { id: "gui", points: [[1.9, 0], [21, 0]] },
      { id: "lan-0", points: [[23, -2], [23, -13], [31, -13]] },
      { id: "lan-1", points: [[23, 0], [38, 0]] },
      { id: "lan-2", points: [[23, 2], [23, 13], [31, 13]] },
      { id: "doc", points: [[48, 13], [62, 13]] },
    ],
    trucks: [
      { id: "xe-1", from: [43, -2.7], to: [43, -12.5], label: { text: "Qua mạng" }, card: "ban-sao" },
      { id: "xe-3", from: [43, 2.7], to: [43, 11.5], label: { text: "Qua mạng" }, card: "ban-sao" },
    ],
    scenery: {
      shop: { text: "Bán hàng", at: [-2, -9] },
      pads: [[-4, -3, 11, 3], [47, 10, 68, 16]],
      trees: [[-8, -3, 1.2], [-7, 3, 0.9], [4, 7, 1.1], [12, 8, 0.9], [14, -9, 1.2], [17, -14, 0.9], [20, -20, 1.1], [33, -23, 1], [47, -20, 1.2], [58, -12, 1], [61, -4, 1.1], [66, 4, 0.9], [20, 20, 1.1], [34, 21, 0.9], [50, 20, 1.2], [70, 8, 1]],
      houses: [[10, -20, 4.4, 5, 4], [26, -28, 4.2, 6, 4], [64, -14, 4.4, 4.4, 4]],
    },
  },

  parcels: [
    event("a", 5, "đã tạo", "blue", "don-moi"),
    event("c", 6, "đã tạo", "amber", "don-moi"),
    event("d", 7, "trả tiền", "teal", "don-moi", { label: { text: "Tin của ta", note: "đơn 7, trả tiền" } }),
    event("e", 5, "trả tiền", "blue", "don-moi"),
    event("f", 8, "đã tạo", "violet", "don-moi"),
    // sent a moment earlier, so it already has its three copies
    event("b", 7, "đã tạo", "teal", "p1-2/0", { face: { tag: "Đơn 7", side: "p1", value: "đã tạo" } }),
    event("b-1", 7, "đã tạo", "teal", "p1-1/0", { face: { tag: "Đơn 7", side: "p1", value: "đã tạo" }, counted: false }),
    event("b-3", 7, "đã tạo", "teal", "p1-3/0", { face: { tag: "Đơn 7", side: "p1", value: "đã tạo" }, counted: false }),
  ],

  meter: ["Tin đang ở", "Leader của p1", "Số bản của tin", "Đã xác nhận", "Giao hàng đọc tiếp từ"],

  brief: [
    {
      id: "tinh-huong", name: "Tình huống", title: "Khách vừa trả tiền đơn số 7",
      when: { station: "mo-dau", t: 0 }, camera: { at: [-1, 1.4, -5], w: 27 },
      blocks: ["Ứng dụng bán hàng cần báo cho bộ phận giao hàng. Nó gửi một tin nhắn:", { quote: "Đơn 7 đã trả tiền." }, "Giao hàng có thể đang bận, hoặc đang tắt. Tin phải có chỗ chờ."],
    },
    {
      id: "du-lieu", name: "Dữ liệu", title: "Sáu tin, và thứ tự quan trọng",
      when: { station: "mo-dau", t: 0 }, camera: { at: [0, 0.6, 0], w: 15 }, labels: ["don-moi"],
      blocks: [
        { table: { columns: ["Đơn", "Chuyện xảy ra", "Đang ở"], rows: [["7", "đã tạo", "Đã gửi từ trước"], ["5", "đã tạo", "Chờ gửi"], ["6", "đã tạo", "Chờ gửi"], ["7", "đã trả tiền", "Chờ gửi"], ["5", "đã trả tiền", "Chờ gửi"], ["8", "đã tạo", "Chờ gửi"]], hero: 3 } },
        "“Đã trả tiền” phải đứng **sau** “đã tạo” của cùng một đơn. Đọc ngược là giao hàng sai.",
      ],
    },
    {
      id: "cong-cu", name: "Công cụ", title: "Gửi thẳng thì sao không được?",
      when: { station: "mo-dau", t: 0 }, camera: { see: ["producer", "b1", "b2", "b3", "consumer"], w: 78 },
      blocks: ["Gửi thẳng thì khi bên nhận tắt, tin mất. Thêm bên nhận thứ hai lại phải sửa bên gửi.", "**Kafka** đứng ở giữa như một bưu điện: nhận tin, cất có thứ tự, và giữ lại cho ai cần thì tới đọc. Nó chạy trên nhiều máy."],
    },
    {
      id: "doan-thu", name: "Đoán thử", title: "Nếu một máy chết ngay sau đó?", guess: true,
      when: { station: "mo-dau", t: 0 }, camera: { see: ["b1", "b2", "b3"] },
      blocks: ["Kafka vừa báo đã nhận tin. Ngay lúc đó, máy đang giữ tin bị chết. Giao hàng còn nhận được tin không?"],
    },
  ],
  guess: {
    options: ["Có", "Không"], answer: 0,
    silent: "Tin không mất, vì đã có bản sao trước khi Kafka báo đã nhận.",
    replies: ["Bạn đoán có, và bạn đúng: tin đã có bản sao trước khi Kafka báo đã nhận.", "Bạn đoán không. Thật ra tin vẫn còn: nó đã có bản sao trước khi Kafka báo đã nhận."],
  },

  tour: [
    {
      id: "su-kien", name: "Tin", title: "Tin: một chuyện vừa xảy ra", when: { station: "mo-dau", t: 0 }, camera: { at: [0, 0.6, 0.4], w: 13 }, labels: ["hero"],
      what: "Một bản ghi gồm khóa và nội dung. Ở đây khóa là số đơn.", role: "Đi từ bên gửi, vào Kafka, rồi được bên nhận đọc.",
      why: "Ta theo tin “đơn 7 đã trả tiền” vì nó phải đứng đúng thứ tự và phải sống sót khi có máy chết.",
      facts: ["Khóa: đơn 7", "Màu theo số đơn"],
    },
    {
      id: "producer", name: "Producer", title: "Producer: bên gửi tin", when: { station: "tram-1", t: 10 }, camera: { at: [8, 1.2, 0], w: 18 }, ring: [8, 0, 3], labels: ["producer"],
      what: "Phần trong ứng dụng bán hàng lo việc gửi. Trong cảnh là cửa đầu tiên.", role: "Nhìn khóa để chọn partition, rồi gửi tin tới máy đang giữ partition đó.",
      why: "Chọn chỗ ngay từ bên gửi thì Kafka không cần một trạm phân loại ở giữa.", facts: ["Nằm ngoài cụm Kafka"],
    },
    {
      id: "partition", name: "Partition", title: "Partition: cuốn sổ chỉ ghi thêm", when: { station: "tram-2", t: 16 }, camera: { see: ["p0", "p1-2", "p2"] }, labels: ["p0", "p1-2", "p2"],
      what: "Một phần của topic `orders`. Trong cảnh là tủ có ô đánh số từ 0.", role: "Giữ tin theo đúng thứ tự tới. Số của ô gọi là **offset**.",
      why: "Chia ba phần thì ba máy cùng nhận được. Thứ tự chỉ được bảo đảm trong từng phần.", not: "Khác với partition của Spark: ở đây nó nằm lâu dài trên đĩa.",
      facts: ["Topic orders: 3 partition", "Tin cùng khóa ở cùng partition"],
    },
    {
      id: "broker", name: "Broker", title: "Broker: một máy của bưu điện", when: { station: "tram-2", t: 16 }, camera: { see: ["b1", "b2", "b3"] }, labels: ["b1", "b2", "b3"],
      what: "Một máy chủ Kafka. Trong cảnh là nền nhà B1, B2, B3.", role: "Nhận tin, ghi xuống đĩa và trả lời bên đọc. Khoảng trống giữa các nền là mạng.",
      why: "Nhiều máy thì chứa được nhiều hơn, và một máy chết vẫn còn máy khác.", facts: ["3 broker"],
    },
    {
      id: "ban-sao", name: "Bản sao", title: "Bản sao: cùng cuốn sổ, khác máy", when: { station: "tram-3", t: 20 }, camera: { see: ["p1-1", "p1-2", "p1-3"] }, labels: ["p1-1", "p1-2", "p1-3"],
      what: "Mỗi partition có 3 bản, nằm ở 3 broker. Một bản làm **leader**.", role: "Leader nhận tin mới. Các bản khác lấy tin từ leader để theo kịp.",
      why: "Máy giữ leader chết thì một bản theo kịp lên thay.", not: "Cảnh chỉ vẽ đủ 3 bản cho p1. p0 và p2 cũng có bản sao như vậy.", facts: ["Replication factor: 3"],
    },
    {
      id: "controller", name: "Controller", title: "Controller: người canh các máy", when: { station: "tram-5", t: 10 }, camera: { at: [52, 3.4, -5], w: 24 }, ring: [52, -8, 3.2], labels: ["controller", "so-cum"],
      what: "Vai trò điều phối của cụm. Trong cảnh là tháp điều khiển.", role: "Biết broker nào còn sống, và chọn leader mới khi cần.",
      why: "Các bản sao không tự quyết được ai lên thay.", not: "Tin nhắn không đi qua nó.", facts: ["Chọn leader từ các bản theo kịp"],
    },
    {
      id: "consumer", name: "Consumer", title: "Consumer: bên tới đọc", when: { station: "tram-7", t: 14 }, camera: { at: [58, 1.4, 10.6], w: 26 }, labels: ["consumer", "so-doc", "giao-hang"],
      what: "Phần trong ứng dụng giao hàng lo việc đọc tin.", role: "Tự tới lấy tin, xử lý, rồi ghi lại mình sẽ đọc tiếp từ ô nào.",
      why: "Mỗi bên đọc theo sức của mình. Bận hay tắt một lúc thì lát nữa đọc tiếp.", facts: ["Đọc không làm mất tin", "Mỗi nhóm có chỗ đọc riêng"],
    },
  ],

  stations: [
    {
      id: "mo-dau", name: "Mở đầu", title: "Máy chết thì tin có mất không?", length: 10, camera: { see: ["don-moi", "b1", "b2", "b3", "consumer"], w: 84 },
      body: "Khách vừa trả tiền **đơn 7**. Tin này phải tới được bộ phận giao hàng, kể cả khi một máy hỏng giữa đường.",
      meter: ["Ứng dụng bán hàng", "Broker 2", "Chưa có", "Chưa", "Offset 0"],
    },
    {
      id: "tram-1", name: "Chọn chỗ", title: "Cùng đơn thì vào cùng một chỗ", length: 30, enter: 12, follow: false,
      body: "Bên gửi nhìn vào số đơn để chọn nơi cất. Mọi tin của đơn 7 đều vào p1, nên “đã trả tiền” luôn đứng sau “đã tạo”.",
      term: "Nơi cất gọi là **partition**, số đơn là **khóa**.",
      camera: [{ t: 4, shot: { at: [6, 1, 0], w: 26 } }, { t: 13, shot: { at: [17, 0.8, 0], w: 36 } }],
      labels: ["don-moi", "producer"],
      acts: [
        { do: "move", who: ["a", "c", "d", "e", "f"], to: "gui/producer", t: [0, 8] },
        { do: "pass", who: ["a", "c", "d", "e", "f"], through: "producer", to: "gui/end", stamp: { a: { side: "p0" }, c: { side: "p2" }, d: { side: "p1" }, e: { side: "p0" }, f: { side: "p2" } }, t: [8.5, 13], each: 1.6 },
        { do: "move", who: ["a", "c", "d", "e", "f"], to: { a: "lan-0/end", c: "lan-2/end", d: "lan-1/end", e: "lan-0/end", f: "lan-2/end" }, t: [13.2, 20], each: 1.6 },
      ],
      meter: ["Trên đường tới p1", "Broker 2", "Chưa có", "Chưa", "Offset 0"],
      more: {
        title: "Khóa và partition", claim: DOCS, sources: [INTRO],
        blocks: [
          "Tin có cùng khóa thì vào cùng partition. Kafka chỉ bảo đảm thứ tự **trong một partition**, không bảo đảm giữa các partition.",
          { table: { caption: "Tin nào vào đâu (ví dụ minh họa)", columns: ["Partition", "Tin"], rows: [["p0", "đơn 5 đã tạo, đơn 5 trả tiền"], ["p1", "đơn 7 đã tạo, đơn 7 trả tiền"], ["p2", "đơn 6 đã tạo, đơn 8 đã tạo"]], hero: 1 } },
          { limit: "**Chỗ ví dụ rút gọn:** số partition ở đây được gán sẵn để dễ theo dõi, không phải kết quả hash thật. Bên gửi cũng thường gom nhiều tin thành lô; cảnh vẽ từng tin một." },
        ],
      },
    },
    {
      id: "tram-2", name: "Ghi sổ", title: "Tin mới luôn xếp vào cuối", side: "right", length: 22, enter: 8, follow: false,
      body: "Máy giữ p1 ghi tin xuống đĩa, ngay sau tin cuối cùng. Ô 0 đã có “đơn 7 đã tạo”, nên tin của ta nằm ở ô 1.",
      term: "Số của ô gọi là **offset**. Ghi rồi thì không sửa.",
      camera: [{ t: 6, shot: { at: [37, 1, -1.4], w: 25 } }],
      labels: ["p1-2"],
      acts: [{ do: "move", who: ["d", "a", "c", "e", "f"], to: { d: "p1-2/1", a: "p0/0", c: "p2/0", e: "p0/1", f: "p2/1" }, t: [0, 6], each: 1 }],
      meter: ["Đĩa của broker 2, ô 1", "Broker 2", "1", "Chưa", "Offset 0"],
      more: {
        title: "Sổ chỉ ghi thêm", claim: DOCS, sources: [INTRO, DESIGN],
        blocks: ["Partition là một cuốn sổ chỉ ghi thêm vào cuối. Mỗi tin có một số thứ tự tăng dần, gọi là offset.\n\nTin nằm lại theo thời hạn cấu hình cho topic. Đã đọc hay chưa đọc không ảnh hưởng tới việc giữ hay xóa."],
      },
    },
    {
      id: "tram-3", name: "Nhân bản", title: "Chép sang hai máy khác", length: 24, enter: 5, follow: false,
      body: "Chỉ có một bản thì máy hỏng là mất tin. Vì vậy broker 1 và broker 3 cũng giữ một cuốn p1, và lấy tin mới về chép vào.",
      term: "Mỗi bản là một **replica**. Bản ở broker 2 là **leader**.",
      camera: [{ t: 4, shot: { at: [40.5, 1, -1.6], w: 46 } }],
      labels: ["p1-1", "p1-2", "p1-3", "xe-1", "xe-3"],
      acts: [{ do: "copy", who: "d", to: { "d-1": "p1-1/1", "d-3": "p1-3/1" }, via: { "d-1": "xe-1", "d-3": "xe-3" }, t: [4, 18] }],
      meter: ["Đĩa của 3 broker", "Broker 2", "1 → 3", "Chưa", "Offset 0"],
      more: {
        title: "Bản sao theo kịp", claim: DOCS, sources: [DESIGN],
        blocks: [
          "Những bản sao theo kịp leader được gọi là **ISR**. Leader giữ danh sách này. Bản nào tụt lại quá lâu thì bị đưa ra khỏi danh sách.",
          { limit: "**Chỗ ví dụ không đúng:** hình vẽ như có xe chở tin tới từng máy. Thật ra các bản sao tự hỏi leader để lấy tin về." },
        ],
      },
    },
    {
      id: "tram-4", name: "Xác nhận", title: "Đủ bản sao mới báo đã nhận", side: "right", length: 22, enter: 5, follow: false,
      body: "Hai máy kia chép xong thì leader mới báo về bên gửi. Từ lúc này bên đọc mới nhìn thấy tin.",
      term: "Tin như vậy gọi là **committed**. Bên gửi yêu cầu điều này bằng `acks=all`.",
      camera: [{ t: 4, shot: { at: [29, 1, -3], w: 66 } }],
      labels: ["p1-1", "p1-2", "p1-3", "producer"],
      acts: [
        { do: "signal", from: "p1-1", to: ["p1-2"], t: [1, 9] },
        { do: "signal", from: "p1-3", to: ["p1-2"], t: [1, 9] },
        { do: "stamp", who: ["d", "d-1", "d-3"], face: { side: "p1 ✓" }, t: [9, 10] },
        { do: "signal", from: "p1-2", to: ["producer"], t: [10, 21] },
      ],
      meter: ["Đĩa của 3 broker", "Broker 2", "3", "Rồi", "Offset 0"],
      more: {
        title: "Lời hứa của acks=all", claim: DOCS, sources: [DESIGN],
        blocks: [
          "Tin được coi là committed khi mọi bản trong ISR đã ghi nó. Bên đọc chỉ thấy tin committed. Tin committed còn đó chừng nào còn ít nhất một bản trong ISR sống.",
          "Cấu hình giả định của ví dụ: 3 bản, `acks=all`, `min.insync.replicas=2`.",
          { limit: "**Dễ hiểu nhầm:** `acks=all` chờ các bản **đang theo kịp**, không phải luôn đủ 3 bản. `min.insync.replicas=2` đặt mức tối thiểu: ít hơn 2 bản thì bên gửi nhận lỗi." },
        ],
      },
    },
    {
      id: "tram-5", name: "Sự cố", title: "Nếu máy chính chết, máy khác thay", length: 26, enter: 6, follow: false,
      body: "Giả sử broker 2 chết. Controller thấy nó im lặng, nên chọn một bản theo kịp làm leader mới: broker 3. Tin của ta đã có sẵn ở đó.",
      term: "Việc này gọi là **bầu leader**.",
      camera: [{ t: 4, shot: { at: [42, 1.6, 1.6], w: 48 } }],
      labels: ["b2", "p1-1", "p1-3", "controller"].map((x) => (x === "b2" ? { id: x, note: "đã chết" } : x === "p1-3" ? { id: x, note: "leader mới" } : x)),
      acts: [
        { do: "fail", what: "b2", t: [2, 4] },
        { do: "note", panel: "so-cum", row: 1, value: "2", t: [6, 7] },
        { do: "lead", who: "d-3", t: [8, 11] },
        { do: "signal", from: "controller", to: ["p1-3"], t: [7, 22] },
        { do: "note", panel: "so-cum", row: 0, value: "Broker 3", t: [12, 13] },
      ],
      meter: ["Đĩa của broker 1 và 3", "Broker 2 → Broker 3", "3 → 2", "Rồi", "Offset 0"],
      more: {
        title: "Ai được lên thay", claim: DOCS, sources: [DESIGN],
        blocks: ["Controller biết broker chết khi mất phiên kết nối của nó, rồi đưa broker đó ra khỏi ISR.\n\nChỉ bản trong ISR mới được chọn làm leader, vì chỉ những bản đó chắc chắn có đủ tin committed. Còn 2 bản theo kịp nên `min.insync.replicas=2` vẫn thỏa, bên gửi vẫn ghi tiếp được."],
      },
    },
    {
      id: "tram-6", name: "Đọc", title: "Người nhận tự đến lấy", side: "right", length: 28, enter: 10, follow: false,
      body: "Ứng dụng giao hàng hỏi leader mới: “có tin nào chưa?”. Nó nhận bản của hai tin đơn 7, đúng thứ tự. Tin trong Kafka vẫn còn nguyên.",
      term: "Bên đọc là **consumer**.",
      camera: [{ t: 6, shot: { at: [52, 1, 12], w: 38 } }],
      labels: [{ id: "p1-3", note: "leader" }, "consumer", "giao-hang"],
      acts: [
        { do: "signal", from: "consumer", to: ["p1-3"], t: [0, 7] },
        { do: "copy", who: "b-3", to: { "b-doc": "doc/5" }, t: [7, 13] },
        { do: "copy", who: "d-3", to: { "d-doc": "doc/3" }, lead: "d-doc", t: [8, 14] },
        { do: "pass", who: ["b-doc", "d-doc"], through: "consumer", to: "giao-hang", t: [14.5, 20], each: 2 },
      ],
      meter: ["Broker 1 và 3, và ứng dụng giao hàng", "Broker 3", "2", "Rồi", "Offset 0"],
      more: {
        title: "Đọc là lấy bản sao", claim: DOCS, sources: [INTRO, DESIGN],
        blocks: [
          "Consumer chủ động hỏi broker, nên mỗi ứng dụng đọc theo tốc độ của mình. Nó hỏi liên tục; cảnh chỉ vẽ một lần.",
          { limit: "**Chỗ ví dụ không đúng:** nhận thư ở bưu điện thì thư rời đi. Ở Kafka thư vẫn nằm lại, và ứng dụng khác vẫn đọc được." },
        ],
      },
    },
    {
      id: "tram-7", name: "Đánh dấu", title: "Ghi nhớ sẽ đọc tiếp từ đâu", length: 20, enter: 5, follow: false,
      body: "Xử lý xong ô 0 và ô 1, giao hàng ghi lại số 2: ô kế tiếp cần đọc. Tắt rồi bật lại, nó bắt đầu từ đó.",
      term: "Số này gọi là **committed offset**.",
      camera: [{ t: 5, shot: { at: [58.5, 1.6, 10.4], w: 27 } }],
      labels: ["consumer", "so-doc", "giao-hang"],
      acts: [
        { do: "signal", from: "consumer", to: ["so-doc"], t: [1, 10] },
        { do: "note", panel: "so-doc", row: 0, value: "2", t: [8, 9] },
      ],
      meter: ["Broker 1 và 3, và ứng dụng giao hàng", "Broker 3", "2", "Rồi", "Offset 0 → 2"],
      more: {
        title: "Nếu giao hàng chết giữa chừng?", claim: DOCS, sources: [CONSUMER],
        blocks: [
          "Committed offset là vị trí consumer quay lại khi khởi động lại. Nó là ô **kế tiếp** sẽ đọc, không phải ô vừa đọc xong.",
          "Nếu ứng dụng xử lý xong rồi chết **trước khi** ghi lại offset, lần sau nó đọc lại tin cũ. Cách làm này gọi là at-least-once: không sót tin, nhưng có thể xử lý hai lần. Vì vậy việc giao hàng nên chịu được tin lặp.",
          { muted: "Bảng “Nhóm giao hàng” được vẽ cạnh ứng dụng cho dễ thấy. Offset được ghi vào Kafka, không nằm trong ứng dụng." },
        ],
      },
    },
    {
      id: "ket", name: "Kết", title: "Giao hàng đã nhận được tin", length: 18, enter: 5, follow: false,
      body: "Một máy đã chết mà tin đơn 7 vẫn tới, đúng thứ tự.",
      term: "Điều này đúng với cấu hình 3 bản, `acks=all` và `min.insync.replicas=2`.",
      camera: [{ t: 6, shot: { at: [48, 1, 6], w: 52 } }],
      labels: [{ id: "b2", note: "đã chết" }, "giao-hang"],
      meter: ["Broker 1 và 3, và ứng dụng giao hàng", "Broker 3", "2", "Rồi", "Offset 2"],
    },
  ],

  profile: {
    title: "Hồ sơ flow", claim: "illustration", sources: [DESIGN, INTRO, CONSUMER],
    blocks: [
      {
        facts: [
          ["Câu hỏi", "Máy giữ tin chết ngay sau khi báo đã nhận, giao hàng còn nhận được tin không?"],
          ["Dữ liệu vào", "6 tin về 4 đơn hàng, khóa là số đơn"],
          ["Kết quả", "Giao hàng đọc được cả hai tin của đơn 7, đúng thứ tự"],
          ["Công nghệ", "Kafka, theo tài liệu bản 4.x"],
          ["Kiểu chạy", "Stream: chạy liên tục, ta chỉ theo một tin"],
          ["Cụm máy", "3 broker, topic `orders` có 3 partition, mỗi partition 3 bản"],
          ["Cấu hình", "`acks=all`, `min.insync.replicas=2`"],
        ],
      },
      { limit: "**Chưa chạy thử trên Kafka thật.** Các tin và số partition là ví dụ. Cách Kafka hoạt động lấy từ tài liệu chính thức." },
    ],
  },
})
