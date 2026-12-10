import { useId, useState, type KeyboardEvent, type ReactNode } from "react"
import type { Claim } from "./types"
import { Crate, Person } from "./iso"

export const CLAIMS: Record<Claim, { name: string; means: string }> = {
  measured: { name: "Đã đo", means: "Đã chạy thử trong lab của repo, có số thật." },
  "release-notes": { name: "Theo release notes", means: "Dự án Spark công bố, cuốn sổ này chưa tự chạy lại." },
  illustration: { name: "Minh họa", means: "Số hoặc chuyện đặt ra để dễ hiểu, không phải kết quả đo." },
  background: { name: "Kiến thức nền", means: "Điều được biết rộng rãi, không gắn với một lần đo." },
}
export function ClaimTag({ level }: { level: Claim }) {
  return <span className={`claim claim-${level}`}>{CLAIMS[level].name}</span>
}

/** Every figure answers one question. */
export function Figure({ asks, says, claim, controls, children }: { asks: string; says?: ReactNode; claim?: Claim; controls?: ReactNode; children: ReactNode }) {
  return (
    <figure className="figure">
      <figcaption>{asks}</figcaption>
      <div className="stage">{children}</div>
      {controls ? <div className="controls">{controls}</div> : null}
      {says ? <p className="says" aria-live="polite">{says} {claim ? <ClaimTag level={claim} /> : null}</p> : null}
    </figure>
  )
}

/** Two or more named states, one at a time. Arrow keys work because they are radio buttons. */
export function Switch({ label, options, value, onChange }: { label: string; options: string[]; value: number; onChange(i: number): void }) {
  const name = useId()
  return (
    <fieldset className="switch">
      <legend className="sr">{label}</legend>
      {options.map((text, i) => (
        <label key={text}><input type="radio" name={name} checked={i === value} onChange={() => onChange(i)} /><span>{text}</span></label>
      ))}
    </fieldset>
  )
}

// ---- kéo: one number changes the result. Every stop is written down, nothing is computed.
const SPLITS = [
  { at: [[0, 0], [0, 1], [0, 2]], says: "Một người làm lần lượt. Ba thùng mất ba lượt." },
  { at: [[0, 0], [1, 0], [0, 1]], says: "Hai người làm cùng lúc. Còn lại một thùng nên vẫn cần lượt thứ hai." },
  { at: [[0, 0], [1, 0], [2, 0]], says: "Mỗi người một thùng. Xong trong một lượt." },
  { at: [[0, 0], [1, 0], [2, 0]], says: "Vẫn một lượt. Chỉ có ba thùng nên người thứ tư ngồi chờ." },
] as const
export function ShareFigure() {
  const [n, setN] = useState(1)
  const stop = SPLITS[n - 1]!
  const turns = Math.max(...stop.at.map(([, turn]) => turn)) + 1
  return (
    <Figure
      asks="Thêm người thứ tư có nhanh hơn không?"
      claim="illustration"
      says={stop.says}
      controls={<label className="slider"><span>Số người làm</span><input type="range" min={1} max={4} step={1} value={n} aria-valuetext={`${n} người`} onChange={(e) => setN(+e.target.value)} /><output>{n}</output></label>}
    >
      <svg viewBox="0 0 560 330" role="img" aria-label={`${n} người làm ba thùng hóa đơn trong ${turns} lượt`}>
        {[0, 1, 2].map((t) => (
          <g key={t} className="turn" data-on={t < turns || undefined}>
            <rect x={150 + t * 130} y={34} width={118} height={286} rx={12} />
            <text x={209 + t * 130} y={22}>Lượt {t + 1}</text>
          </g>
        ))}
        {[0, 1, 2, 3].map((i) => (
          <g key={i} className="row" data-on={i < n || undefined}>
            <Person x={76} y={100 + i * 70} idle={i === 3} />
            {i === 3 ? <text className="wait" x={209} y={290}>ngồi chờ</text> : null}
          </g>
        ))}
        {stop.at.map(([who, turn], i) => <Crate key={i} x={209 + turn * 130} y={96 + who * 70} hero={i === 1} scale={1.2} />)}
      </svg>
    </Figure>
  )
}

// ---- bật/tắt: with and without sharing the work
export function ManyFigure() {
  const [many, setMany] = useState(0)
  const desk = (i: number): [number, number] => [70 + (i % 4) * 140, 128 + Math.floor(i / 4) * 142]
  return (
    <Figure
      asks="Vì sao một máy mạnh hơn không đủ?"
      claim="illustration"
      says={many ? "1.000 người, mỗi người 3 triệu tờ, làm cùng lúc. Thùng nào cũng có người mở." : "3 tỷ tờ, một người. Mỗi tờ vài giây thì cũng hàng chục năm. Người giỏi hơn vẫn chỉ mở được một thùng mỗi lúc."}
      controls={<Switch label="Ai làm?" options={["Một người", "Nhiều người"]} value={many} onChange={setMany} />}
    >
      <svg viewBox="0 0 560 310" role="img" aria-label={many ? "Tám người, mỗi người ba thùng" : "Một người trước một đống 24 thùng"} data-many={many || undefined}>
        {Array.from({ length: 8 }, (_, i) => {
          const [x, y] = desk(i)
          return <g key={i} className="pop" data-on={Boolean(many) || undefined} style={{ transitionDelay: `${many ? i * 35 : 0}ms` }}><Person x={x} y={y - 34} /></g>
        })}
        <g className="pop" data-on={!many || undefined}><Person x={78} y={282} /><rect className="table" x={34} y={282} width={96} height={8} rx={4} /></g>
        {Array.from({ length: 24 }, (_, i) => {
          const [x, y] = desk(i % 8)
          const slot = Math.floor(i / 8)
          const row = i < 7 ? 0 : i < 13 ? 1 : i < 18 ? 2 : i < 22 ? 3 : 4
          const before = [0, 7, 13, 18, 22][row]!
          const on = many ? [x - 34 + slot * 34, y, 0.72] : [196 + (i - before) * 52 + row * 26, 292 - row * 40, 1]
          return <Crate key={i} x={on[0]!} y={on[1]!} scale={on[2]!} hero={i === 23} />
        })}
      </svg>
      <p className="scale-note">Hình vẽ ít người và ít thùng hơn số thật.</p>
    </Figure>
  )
}

// ---- đoán
export function GuessFigure({ asks, options, answer, why }: { asks: string; options: string[]; answer: number; why: string }) {
  const [pick, setPick] = useState<number | null>(null)
  return (
    <Figure asks={asks} says={pick === null ? "Chọn một đáp án, sai cũng không sao." : `${pick === answer ? "Đúng." : `Chưa đúng. Đáp án: ${options[answer]!.toLowerCase()}.`} ${why}`} claim={pick === null ? undefined : "background"}>
      <div className="guess">
        {options.map((text, i) => (
          <button key={text} type="button" aria-pressed={pick === i} data-state={pick === null ? undefined : i === answer ? "right" : pick === i ? "wrong" : "off"} onClick={() => setPick(i)}>
            <i aria-hidden>{pick === null ? "" : i === answer ? "✓" : pick === i ? "✕" : ""}</i>{text}
          </button>
        ))}
      </div>
    </Figure>
  )
}

// ---- bước
const REGIONS = ["Bắc", "Trung", "Nam"]
const OFFICE = [
  { name: "Lập kế hoạch", real: "Catalyst", says: "Trưởng phòng đọc hết câu hỏi rồi mới giao việc: mở thùng nào, chép cột nào. Chưa ai đụng vào giấy." },
  { name: "Cộng tạm", real: "partial aggregation", says: "Mỗi người mở thùng của mình, ghi mỗi khu vực một mẩu giấy. Không ai phải hỏi ai." },
  { name: "Gom theo khu vực", real: "shuffle", says: "Mẩu giấy cùng khu vực về cùng một bàn. Mọi người phải đi lại, nên đây là bước tốn công nhất." },
  { name: "Cộng lần cuối", real: "final aggregation", says: "Mỗi bàn cộng ba mẩu giấy thành một con số. Trưởng phòng ghép lại là có báo cáo." },
]
export function OfficeFigure() {
  const [step, setStep] = useState(0)
  const now = OFFICE[step]!
  const key = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
    if (d) (e.preventDefault(), setStep((s) => Math.min(3, Math.max(0, s + d))))
  }
  return (
    <Figure
      asks="Bước nào khiến mọi người phải đi lại?"
      says={<><strong>{step + 1}. {now.name}</strong> <span className="real">({now.real})</span>. {now.says}</>}
      controls={
        <div className="steps" onKeyDown={key}>
          <button type="button" disabled={step === 0} onClick={() => setStep(step - 1)}>Lùi</button>
          <ol aria-hidden>{OFFICE.map((x, i) => <li key={x.name} data-on={i <= step || undefined} />)}</ol>
          <button type="button" className="main" disabled={step === 3} onClick={() => setStep(step + 1)}>{step < 3 ? `Tiếp: ${OFFICE[step + 1]!.name.toLowerCase()}` : "Hết"}</button>
        </div>
      }
    >
      <svg viewBox="0 0 560 330" role="img" aria-label={now.says}>
        <Person x={280} y={78} tone="chief" />
        <g className="pop" data-on={step === 0 || undefined}>
          <rect className="plan" x={318} y={12} width={178} height={66} rx={8} />
          {["Thùng của quý này", "Ba cột là đủ"].map((x, i) => <text key={x} className="plan-text" x={332} y={38 + i * 24}>{x}</text>)}
        </g>
        {[0, 1, 2].map((d) => (
          <g key={d}>
            <Person x={110 + d * 170} y={168} />
            <rect className="table" x={48 + d * 170} y={168} width={124} height={9} rx={4} />
            <text className="spot" data-on={step >= 2 || undefined} x={110 + d * 170} y={318}>{REGIONS[d]}</text>
            <rect className="tray" data-on={step >= 2 || undefined} x={48 + d * 170} y={232} width={124} height={66} rx={10} />
            <g className="pop" data-on={step <= 1 || undefined}><Crate x={110 + d * 170} y={276} hero={d === 1} scale={1.15} /></g>
          </g>
        ))}
        {Array.from({ length: 9 }, (_, i) => {
          const [d, r] = [Math.floor(i / 3), i % 3]
          const home = [110 + d * 170, 270]
          const out = [72 + d * 170 + r * 38, 206]
          const gathered = [72 + r * 170 + d * 38, 265]
          const sum = [110 + r * 170, 265]
          const at = [home, out, gathered, sum][step]!
          return (
            <g key={i} className="mini" data-r={r} data-hide={step === 0 || (step === 3 && d > 0) || undefined} style={{ transform: `translate(${at[0]}px, ${at[1]}px) scale(${step === 3 ? 1.35 : 1})`, transitionDelay: `${step === 2 ? i * 55 : 0}ms` }}>
              <rect x={-15} y={-17} width={30} height={34} rx={4} /><text y={6}>{REGIONS[r]![0]}</text>
            </g>
          )
        })}
      </svg>
    </Figure>
  )
}
