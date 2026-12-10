import { useMemo, useState } from "react"
import { drawings } from "./content/spark"
import { Box, Drum, P, pts } from "./iso"
import type { Part } from "./types"

const PLATE = { a: 300, b: 190, h: 7 }
const HEIGHT: Record<Part["look"], number> = { screen: 52, planner: 44, tower: 66, machine: 34, drums: 44, plain: 40 }
const mix = (a: number, b: number, t: number) => a + (b - a) * t

function Shape({ look, u, v }: { look: Part["look"]; u: number; v: number }) {
  const z = PLATE.h
  switch (look) {
    case "screen": {
      const s = (a: number, h: number) => P(u + a, v - 14, z + h)
      return <><Box u={u} v={v} z={z} a={84} b={50} h={7} /><g className="iso"><polygon className="l" points={pts(s(-38, 9), s(38, 9), s(38, 56), s(-38, 56))} /></g><g className="ink">{[[46, 30], [36, 48], [26, 22]].map(([h, w]) => <line key={h} x1={s(-30, h!)[0]} y1={s(-30, h!)[1]} x2={s(-30 + w!, h!)[0]} y2={s(-30 + w!, h!)[1]} />)}</g></>
    }
    case "planner":
      return <><Box u={u} v={v} z={z} a={88} b={60} h={36} /><g className="ink">{[-16, 0, 16].map((d, i) => { const [p, q] = [P(u - 30, v + d, z + 36), P(u + [26, 8, 18][i]!, v + d, z + 36)]; return <line key={d} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} /> })}</g></>
    case "tower":
      return <><Box u={u} v={v} z={z} a={52} b={46} h={30} /><Box u={u} v={v} z={z + 30} a={36} b={32} h={22} /><Box u={u} v={v} z={z + 52} a={20} b={18} h={12} /></>
    case "machine":
      return <><Box u={u} v={v} z={z} a={92} b={70} h={20} />{[[-22, -16], [22, -16], [-22, 16], [22, 16]].map(([a, b], i) => <Box key={i} u={u + a!} v={v + b!} z={z + 20} a={32} b={22} h={9} className="slot" />)}</>
    case "drums":
      return <>{[[0, -34], [-34, 12], [34, 12]].map(([a, b], i) => <Drum key={i} u={u + a!} v={v + b!} z={z} r={22} h={34} />)}</>
    case "plain":
      return <Box u={u} v={v} z={z} a={84} b={60} h={32} />
  }
}

/** The system lifted apart, layer by layer. It shows what there is, not how data moves. */
export function ArchitectureDrawing({ start }: { start: string }) {
  const [id, setId] = useState(start)
  const [apart, setApart] = useState(100)
  const drawing = drawings[id]!
  const parts = drawing.layers.flatMap((l) => l.parts)
  const [picked, setPicked] = useState("driver")
  const part = parts.find((p) => p.id === picked) ?? parts[0]!
  const t = apart / 100
  const gap = mix(62, drawing.layers.length > 3 ? 136 : 158, t)
  const TOP = 118
  const height = TOP + gap * (drawing.layers.length - 1) + 118
  const full = TOP + (drawing.layers.length > 3 ? 136 : 158) * (drawing.layers.length - 1) + 118
  const y = (layer: number) => TOP + (full - height) / 2 + gap * layer
  const spot = useMemo(() => new Map(drawing.layers.flatMap((l, i) => l.parts.map((p) => [p.id, { p, i }] as const))), [drawing])
  const mid = (pid: string, side: "top" | "base") => {
    const { p, i } = spot.get(pid)!
    const [px, py] = P(p.u, p.v, PLATE.h + (side === "top" ? HEIGHT[p.look] : 0))
    return [px, py + y(i)] as const
  }
  const open = (next: string) => {
    setId(next)
    setPicked(next === "driver" ? "catalyst" : "driver")
    setApart(100)
  }
  const corners = [P(-PLATE.a / 2, PLATE.b / 2), P(PLATE.a / 2, PLATE.b / 2), P(PLATE.a / 2, -PLATE.b / 2)]
  const fade = Math.max(0, (t - 0.55) / 0.45)
  const mine = (l: { from: string; to: string }) => l.from === part.id || l.to === part.id

  return (
    <section className="drawing" aria-label={drawing.title}>
      <div className="sheet">
        <div className="drawing-head">
          {id === start ? <h2>{drawing.title}</h2> : <><button type="button" className="plain" onClick={() => open(start)}>← Toàn cảnh</button><h2>{drawing.title}</h2></>}
        </div>
        <svg viewBox={`-380 0 760 ${full}`} role="group" aria-label="Bản vẽ, bấm vào một phần để đọc">
          <g className="guides">{corners.map(([x, py], i) => <line key={i} x1={x} x2={x} y1={py + y(0)} y2={py + y(drawing.layers.length - 1)} />)}</g>
          {[...drawing.layers.keys()].reverse().map((i) => {
            const layer = drawing.layers[i]!
            return (
              <g key={i}>
                <g transform={`translate(0 ${y(i)})`}>
                  <Box a={PLATE.a} b={PLATE.b} h={PLATE.h} className="plate" />
                </g>
                {/* lines that end on this layer, under its own parts */}
                <g className="links" style={{ opacity: fade }}>
                  {drawing.links.filter((l) => Math.max(spot.get(l.from)!.i, spot.get(l.to)!.i) === i && spot.get(l.from)!.i === spot.get(l.to)!.i).map((l) => {
                    const [a, b] = [mid(l.from, "base"), mid(l.to, "base")]
                    return <line key={l.text} data-on={mine(l) || undefined} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
                  })}
                </g>
                {layer.parts.map((p) => (
                  <g key={p.id} transform={`translate(0 ${y(i)})`} className="part" data-on={p.id === part.id || undefined} onClick={() => setPicked(p.id)}><Shape {...p} /></g>
                ))}
                <g className="links" style={{ opacity: fade }}>
                  {drawing.links.filter((l) => Math.max(spot.get(l.from)!.i, spot.get(l.to)!.i) === i + 1 || (Math.min(spot.get(l.from)!.i, spot.get(l.to)!.i) <= i && Math.max(spot.get(l.from)!.i, spot.get(l.to)!.i) > i + 1)).map((l) => {
                    const up = spot.get(l.from)!.i < spot.get(l.to)!.i
                    const [a, b] = up ? [mid(l.from, "base"), mid(l.to, "top")] : [mid(l.to, "base"), mid(l.from, "top")]
                    return <line key={l.text} data-on={mine(l) || undefined} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
                  })}
                </g>
              </g>
            )
          })}
          {/* words last, so nothing covers them */}
          {drawing.layers.map((layer, i) => <text key={layer.name} className="layer-name" style={{ opacity: fade }} x={-378} y={y(i) - 30}>{layer.name}</text>)}
          {parts.map((p, n) => {
            const { i } = spot.get(p.id)!
            const right = p.side === "right"
            const [x0, y0] = P(p.u + (right ? 30 : -30), p.v, PLATE.h + HEIGHT[p.look] * 0.6)
            const ly = y(i) + (right ? -22 : 16)
            const lx = right ? 232 : -252
            return (
              <g key={p.id} className="name" data-on={p.id === part.id || undefined} role="button" tabIndex={0} aria-pressed={p.id === part.id} onClick={() => setPicked(p.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") (e.preventDefault(), setPicked(p.id)) }}>
                <polyline points={pts([x0, y0 + y(i)], [right ? lx - 26 : lx + 26, ly], [right ? lx - 6 : lx + 6, ly])} />
                <circle cx={x0} cy={y0 + y(i)} r={3} />
                <rect x={right ? lx - 4 : lx - 130} y={ly - 16} width={150} height={32} rx={6} />
                <text className="long" x={lx} y={ly + 6} textAnchor={right ? "start" : "end"}>{p.name}</text>
                <g className="short"><circle cx={P(p.u, p.v)[0]} cy={P(p.u, p.v, PLATE.h + HEIGHT[p.look] + 4)[1] + y(i)} r={17} /><text x={P(p.u, p.v)[0]} y={P(p.u, p.v, PLATE.h + HEIGHT[p.look] + 4)[1] + y(i) + 8}>{n + 1}</text></g>
              </g>
            )
          })}
          <g className="says-what" style={{ opacity: fade }}>
            {drawing.links.filter(mine).map((l) => {
              const same = spot.get(l.from)!.i === spot.get(l.to)!.i
              const [a, b] = [mid(l.from, "base"), mid(l.to, same ? "base" : "top")]
              const k = same ? 0.5 : 0.45
              const [x, ty] = [mix(a[0], b[0], k), mix(a[1], b[1], k) + (same ? 26 : 6)]
              const w = l.text.length * 8.6 + 20
              return <g key={l.text}><rect x={x - w / 2} y={ty - 17} width={w} height={25} rx={12.5} /><text x={x} y={ty + 1}>{l.text}</text></g>
            })}
          </g>
        </svg>
        <ol className="part-list">{parts.map((p) => <li key={p.id}><button type="button" aria-pressed={p.id === part.id} onClick={() => setPicked(p.id)}>{p.name}</button></li>)}</ol>
        <label className="slider wide"><span>Lắp lại</span><input type="range" min={0} max={100} value={apart} aria-label="Lắp lại hoặc tách các lớp ra" onChange={(e) => setApart(+e.target.value)} /><span>Tách ra</span></label>
      </div>
      <aside className="card" aria-live="polite">
        <h3>{part.name}</h3>
        <p>{part.what}</p>
        <dl><dt>Làm</dt><dd>{part.role}</dd><dt>Không làm</dt><dd>{part.not}</dd></dl>
        {part.inside ? <button type="button" className="main" onClick={() => open(part.inside!)}>Xem bên trong</button> : null}
      </aside>
    </section>
  )
}
