import { useState, type ReactNode } from "react"
import { sparkPipeline } from "../../../apps/docs/src/visuals/spark/pipeline.diagram"
import { sparkVersions } from "../../../apps/docs/src/visuals/spark/versions.changes"
import { t, type Localized } from "@docframes/i18n"
import { story } from "./content/spark"
import { ArchitectureDrawing } from "./drawing"
import { CLAIMS, ClaimTag, Figure, GuessFigure, ManyFigure, OfficeFigure, ShareFigure } from "./figures"
import { Box, Crate, Person } from "./iso"
import type { Claim } from "./types"

export type Go = (path: string) => void
const vi = (v: Localized) => t(v, "vi")
/** `code` and **strong** inside data strings. */
const rich = (text: string) => text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((x, i) => (x.startsWith("`") ? <code key={i}>{x.slice(1, -1)}</code> : x.startsWith("**") ? <strong key={i}>{x.slice(2, -2)}</strong> : x))
const More = ({ title, children }: { title: string; children: ReactNode }) => <details className="more"><summary>{title}</summary><div>{children}</div></details>

function Intro({ go }: { go: Go }) {
  return (
    <>
      <p className="lead">Cuốn sổ này dành cho người biết SQL cơ bản. Chưa cần biết gì về hệ phân tán. Nó không chỉ để đọc: hình nào cũng thử được. Kéo thanh dưới đây xem.</p>
      <ShareFigure />
      <p>Bạn vừa thấy một luật của Spark: có ba thùng thì nhiều nhất ba người làm cùng lúc. Các trang sau đều theo nhịp này, vài câu dẫn rồi tới một hình để thử.</p>
      <h2>Đọc xong bạn trả lời được</h2>
      <ul className="answers">
        <li>Spark làm gì và không làm gì?</li>
        <li>Driver, executor và cluster manager khác nhau ra sao?</li>
        <li>Vì sao shuffle tốn kém?</li>
        <li>12 hóa đơn thành bảng báo cáo như thế nào?</li>
      </ul>
      <h2>Đi theo hóa đơn số 7</h2>
      <p>Cả cuốn dùng một ví dụ: chuỗi siêu thị SuperMart với 12 hóa đơn. Nhân vật chính là hóa đơn số 7, luôn có <span className="hero-word">màu cam</span>. Thấy màu đó ở đâu là thấy nó ở đó.</p>
      <h2>Nhãn cho biết tin được tới đâu</h2>
      <dl className="labels">{(Object.keys(CLAIMS) as Claim[]).map((k) => <div key={k}><dt><ClaimTag level={k} /></dt><dd>{CLAIMS[k].means}</dd></div>)}</dl>
      <h2>Chọn lối đi</h2>
      <div className="ways">
        <button type="button" onClick={() => go("/tong-quan")}><strong>Đọc từ đầu</strong><span>Khoảng 30 phút, lần lượt từng trang.</span></button>
        <button type="button" onClick={() => go("/tong-quan/truyen")}><strong>Chỉ có 10 phút</strong><span>Xem truyện ở Tổng quan, rồi Kiến trúc.</span></button>
      </div>
      <More title="Cuốn sổ này không nói gì?"><p>Cách cài đặt, tinh chỉnh cấu hình và streaming. Những phần đó nằm trong thư mục <code>docs/</code> của repo Spark.</p></More>
    </>
  )
}

function Overview({ go }: { go: Go }) {
  return (
    <>
      <button type="button" className="story-link" onClick={() => go("/tong-quan/truyen")}>
        <svg viewBox="0 0 150 84" aria-hidden><Person x={40} y={76} tone="chief" /><Crate x={96} y={76} hero scale={1.15} /></svg>
        <span><strong>Đọc dạng truyện</strong>{story.length} trang lật, cùng nội dung với trang này</span>
      </button>
      <p className="lead">SuperMart có 1.000 cửa hàng. Một năm có 3 tỷ hóa đơn. Giám đốc muốn biết mỗi khu vực thu bao nhiêu trong quý này, và món nào bán chạy nhất.</p>
      <ManyFigure />
      <p>Có hai cái khó cùng lúc: một người không đọc hết, và một bàn cũng không chứa hết. Mua máy mạnh hơn chỉ đẩy lùi cái khó, còn chia việc thì giải quyết được cả hai.</p>
      <h2>Spark là người tổ chức việc chia đó</h2>
      <p><strong>Apache Spark</strong> nhận câu hỏi của bạn, lập kế hoạch, chia dữ liệu cho nhiều máy cùng làm rồi gom kết quả. Bạn viết SQL hoặc Python như với một bảng bình thường.</p>
      <div className="two">
        <div><h3>Hợp với</h3><ul><li>Dữ liệu quá lớn cho một máy</li><li>Join và tổng hợp nặng</li><li>SQL, Python và ML ở cùng một chỗ</li></ul></div>
        <div><h3>Không hợp với</h3><ul><li>Dữ liệu vừa trong một máy</li><li>Giao dịch từng dòng như app bán hàng</li><li>Câu hỏi cần trả lời tức thì</li></ul></div>
      </div>
      <More title="Spark có phải là nơi chứa dữ liệu không?"><p>Không. Dữ liệu nằm ở S3, HDFS hoặc kho khác, dưới dạng file Parquet, Delta hay Iceberg. Spark đến đọc, tính xong thì ghi trả lại.</p></More>
    </>
  )
}

const Architecture = () => (
  <>
    <p className="lead">Nhấc Spark ra thành từng lớp, lớp gần bạn nhất ở trên cùng. Bấm vào một phần để xem nó làm gì, và không làm gì.</p>
    <ArchitectureDrawing start="spark" />
    <p>Chỉ ba vai là của Spark: <strong>driver</strong> nghĩ, <strong>executor</strong> làm, <strong>cluster manager</strong> cấp máy. Kho dữ liệu ở dưới cùng là của bạn, Spark chỉ đến đọc và ghi.</p>
    <GuessFigure asks="Dữ liệu đầu vào 300 GB có đi qua driver không?" options={["Có, driver đọc rồi chia cho executor", "Không, executor đọc thẳng từ kho", "Chỉ khi dùng YARN"]} answer={1} why="Driver chỉ gửi đi task, tức là chỉ dẫn đọc phần nào. Nếu dữ liệu phải qua driver thì một máy lại thành điểm nghẽn, đúng thứ Spark sinh ra để tránh." />
    <More title="Ai làm trước, ai làm sau?">
      <ol><li>Client gửi code. Chưa có gì chạy.</li><li>Gặp lệnh cần kết quả như <code>show()</code>, driver tối ưu plan rồi cắt thành stage.</li><li>Driver xin executor, cluster manager cấp máy rồi đứng ngoài việc tính.</li><li>Mỗi task xử lý một partition. Giữa hai stage, các executor trao đổi dữ liệu với nhau.</li><li>Kết quả nhỏ về driver. Kết quả lớn được executor ghi thẳng ra kho.</li></ol>
    </More>
  </>
)

const DataFlow = ({ go }: { go: Go }) => (
  <>
    <p className="lead">Trang trước cho biết Spark gồm những gì. Trang này đi cùng dữ liệu: một tờ hóa đơn rời kho, đổi máy, đổi dạng, rồi nằm trong bảng báo cáo.</p>
    <div className="ticket-row">
      <div className="ticket"><header><span>Bánh</span><span>đơn 7</span></header><strong>9</strong><small>cửa hàng S4</small></div>
      <div>
        <h2>Nhân vật chính</h2>
        <p>Hóa đơn số 7, món Bánh, bán 9 cái ở cửa hàng S4. Bạn sẽ cuộn để đi theo nó.</p>
        <button type="button" className="main big" onClick={() => go("/data-flow/hanh-trinh")}>Đi theo hóa đơn số 7</button>
      </div>
    </div>
    <p>Trên đường đi, để ý ba chỗ: lúc nó <strong>ở trong RAM</strong>, lúc nó <strong>nằm trên đĩa</strong>, và lúc nó <strong>sang máy khác</strong>. Chỗ thứ ba là shuffle, đoạn tốn kém nhất.</p>
    <p className="quiet">Các con số trong hành trình <ClaimTag level="measured" /> bằng lab của repo Spark.</p>
  </>
)

const Example = () => (
  <>
    <p className="lead">Cùng những bước của hóa đơn số 7, nhưng máy được thay bằng người, và mạng được thay bằng lối đi giữa các bàn.</p>
    <OfficeFigure />
    <p>Chỉ một bước bắt mọi người đứng dậy: gom theo khu vực. Với Spark cũng vậy, vì <strong>shuffle</strong> phải đi qua đĩa và mạng. Cộng tạm trước giúp số giấy phải chuyển ít đi nhiều.</p>
    <h2>Khi có 3 tỷ hóa đơn</h2>
    <table>
      <thead><tr><th /><th>12 hóa đơn</th><th>3 tỷ hóa đơn</th></tr></thead>
      <tbody>
        <tr><th>Số thùng</th><td>3</td><td>khoảng 2.400</td></tr>
        <tr><th>Dòng phải chuyển bàn</th><td>10</td><td>tối đa 12 triệu</td></tr>
        <tr><th>Chỗ nghẽn</th><td>không có</td><td>mở thùng, tức đọc file</td></tr>
      </tbody>
      <tfoot><tr><td /><td><ClaimTag level="measured" /></td><td><ClaimTag level="illustration" /></td></tr></tfoot>
    </table>
    <p>Các bước không đổi. Cái đổi là số người, và chỗ phải chờ.</p>
    <More title="Con số 3 tỷ tính từ đâu?"><p>Từ 300 GB Parquet, mỗi partition 128 MB và 5.000 khóa (5 khu vực, 1.000 sản phẩm). Đây là phép tính, chưa phải số đo.</p></More>
  </>
)

function Versions() {
  const [v, setV] = useState("3.0")
  const changes = sparkVersions.changes.filter((c) => c.milestones.some((m) => m.version === v))
  const lit = new Set(changes.flatMap((c) => c.affects))
  const release = sparkVersions.releases.find((r) => r.version === v)!
  return (
    <>
      <p className="lead">Mỗi phiên bản sửa vài chỗ trên đường đi của dữ liệu. Chọn một bản, những bước bị đổi sẽ sáng lên.</p>
      <Figure asks="Bản này thay đổi bước nào?" says={<>Spark {v}, {release.date?.split("-").reverse().join("/")}{release.summary ? `: ${vi(release.summary)}` : ""}.</>}
        controls={<div className="chips" role="group" aria-label="Phiên bản">{sparkVersions.releases.map((r) => <button type="button" key={r.version} aria-pressed={r.version === v} onClick={() => setV(r.version)}>{r.version}</button>)}</div>}>
        <ol className="path">{sparkPipeline.nodes.map((n) => <li key={n.id} data-on={lit.has(n.id) || undefined}>{vi(n.label)}{lit.has(n.id) ? <span className="sr"> (thay đổi)</span> : null}</li>)}</ol>
      </Figure>
      {changes.map((c) => (
        <details className="more change" key={c.id}>
          <summary>{vi(c.title)}</summary>
          <div><p><strong>Trước đó.</strong> {rich(vi(c.problem))}</p><p><strong>Cách sửa.</strong> {rich(vi(c.solution))}</p><ClaimTag level={c.claim as Claim} /></div>
        </details>
      ))}
    </>
  )
}

export const PAGES: Record<string, { body(go: Go): ReactNode; wide?: boolean; close: string }> = {
  "gioi-thieu": { body: (go) => <Intro go={go} />, close: "Cứ thử trước, đọc sau. Không có nút nào làm hỏng cuốn sổ." },
  "tong-quan": { body: (go) => <Overview go={go} />, close: "Dữ liệu lớn thì chia việc. Spark lo phần chia và phần gom." },
  "kien-truc": { body: () => <Architecture />, close: "Mỗi phần một việc. Driver không chạm vào dữ liệu, executor không quyết định thứ tự." },
  "data-flow": { body: (go) => <DataFlow go={go} />, close: "Dữ liệu đổi chỗ và đổi dạng. Phần tốn kém là lúc đổi chỗ." },
  "vi-du": { body: () => <Example />, close: "Quy mô đổi, các bước thì không." },
  "phien-ban": { body: () => <Versions />, close: "Đa số thay đổi nhắm vào hai chỗ: plan biết tự sửa, và shuffle bớt tốn kém." },
}

/** One small picture per chapter, for the contents page. */
export function Thumb({ id }: { id: string }) {
  const art: Record<string, ReactNode> = {
    "gioi-thieu": <><path className="leaf-page" d="M120 34 C98 22 62 22 40 32 V112 C62 102 98 102 120 114 Z" /><path className="leaf-page" d="M120 34 C142 22 178 22 200 32 V112 C178 102 142 102 120 114 Z" /><rect className="seven" x="146" y="44" width="30" height="40" rx="3" /><text className="seven-n" x="161" y="71" fontSize="22">7</text>{[48, 62, 76].map((y) => <line key={y} className="rule" x1="58" x2="104" y1={y} y2={y + 2} />)}</>,
    "tong-quan": <>{[46, 96, 146, 196].map((x, i) => <g key={x}><g transform={`translate(${x} 74) scale(.92)`}><Person x={0} y={0} tone={i ? "worker" : "chief"} /></g><Crate x={x} y={120} hero={i === 2} scale={0.8} /></g>)}</>,
    "kien-truc": <g transform="translate(120 34) scale(.46)">{[2, 1, 0].map((i) => <g key={i} transform={`translate(0 ${i * 78})`}><Box a={230} b={150} h={8} className="plate" /><Box a={54} b={44} h={34} u={i === 1 ? 40 : 0} z={8} className={i === 0 ? "pick" : ""} /></g>)}</g>,
    "data-flow": <><path className="belt" d="M18 106 H120 C150 106 150 62 180 62 H226" /><g transform="translate(112 72)"><rect className="seven" x="-20" y="-24" width="40" height="46" rx="5" /><text className="seven-n" x="0" y="8" fontSize="26">7</text></g></>,
    "vi-du": <>{[0, 1, 2].map((d) => <g key={d}><rect className="tray" data-on="" x={22 + d * 68} y={38} width={60} height={70} rx={8} />{[0, 1, 2].map((i) => <g className="mini" data-r={d} key={i} transform={`translate(${52 + d * 68 + (i - 1) * 9} ${72 + (i - 1) * 7})`}><rect x={-13} y={-15} width={26} height={30} rx={3} />{i === 2 ? <text y={6}>{"BTN"[d]}</text> : null}</g>)}</g>)}</>,
    "phien-ban": <><line className="rule" x1="26" x2="214" y1="74" y2="74" />{[0, 1, 2, 3, 4].map((i) => <circle key={i} className={i === 3 ? "dot on" : "dot"} cx={32 + i * 44} cy={74} r={i === 3 ? 15 : 9} />)}<text className="dot-n" x={164} y={118}>4.0</text></>,
  }
  return <svg className="thumb" viewBox="0 0 240 140" aria-hidden>{art[id]}</svg>
}
