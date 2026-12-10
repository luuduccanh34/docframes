"use client"

import { useMemo, useState } from "react"
import { useT } from "@docframes/i18n/react"
import { Box, Drum, P, pts } from "./iso"
import type { Drawing as DrawingData, DrawingPart } from "./schema"

const PLATE = { a: 300, b: 190, h: 7 }
const HEIGHT: Record<DrawingPart["look"], number> = { screen: 52, planner: 44, tower: 66, machine: 34, drums: 44, plain: 40 }
const SPREAD: [number, number][][] = [[[0, 0]], [[-80, 14], [80, 14]], [[-96, 34], [0, -34], [96, 34]], [[-84, -44], [84, -44], [-84, 46], [84, 46]]]
const mix = (a: number, b: number, t: number) => a + (b - a) * t

type Spot = DrawingPart & { u: number; v: number; layer: number; right: boolean; /** Height of its name, from the middle of the layer. */ line: number }
/** Places what the author left open: parts spread over the plate, names on the nearer side without touching. */
function place(drawing: DrawingData): Spot[] {
  return drawing.layers.flatMap((layer, i) => {
    const spots = layer.parts.map((p, n): Spot => {
      const [u, v] = p.at ?? SPREAD[Math.min(layer.parts.length, 4) - 1]![n] ?? [0, 0]
      return { ...p, u, v, layer: i, right: p.side ? p.side === "right" : P(u, v)[0] >= 0, line: 0 }
    })
    for (const right of [true, false])
      spots.filter((s) => s.right === right).sort((a, b) => P(a.u, a.v)[1] - P(b.u, b.v)[1]).forEach((s, n, all) => (s.line = (right ? -22 : 16) + (n - (all.length - 1) / 2) * 42))
    return spots
  })
}

function Shape({ look, u, v }: { look: DrawingPart["look"]; u: number; v: number }) {
  const z = PLATE.h
  switch (look) {
    case "screen": {
      const s = (a: number, h: number) => P(u + a, v - 14, z + h)
      return <><Box u={u} v={v} z={z} a={84} b={50} h={7} /><g className="ln-iso"><polygon className="ln-l" points={pts(s(-38, 9), s(38, 9), s(38, 56), s(-38, 56))} /></g><g className="ln-lines">{([[46, 30], [36, 48], [26, 22]] as const).map(([h, w]) => <line key={h} x1={s(-30, h)[0]} y1={s(-30, h)[1]} x2={s(-30 + w, h)[0]} y2={s(-30 + w, h)[1]} />)}</g></>
    }
    case "planner":
      return <><Box u={u} v={v} z={z} a={88} b={60} h={36} /><g className="ln-lines">{([[-16, 26], [0, 8], [16, 18]] as const).map(([d, to]) => { const [p, q] = [P(u - 30, v + d, z + 36), P(u + to, v + d, z + 36)]; return <line key={d} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} /> })}</g></>
    case "tower":
      return <><Box u={u} v={v} z={z} a={52} b={46} h={30} /><Box u={u} v={v} z={z + 30} a={36} b={32} h={22} /><Box u={u} v={v} z={z + 52} a={20} b={18} h={12} /></>
    case "machine":
      return <><Box u={u} v={v} z={z} a={92} b={70} h={20} />{([[-22, -16], [22, -16], [-22, 16], [22, 16]] as const).map(([a, b], i) => <Box key={i} u={u + a} v={v + b} z={z + 20} a={32} b={22} h={9} />)}</>
    case "drums":
      return <>{([[0, -34], [-34, 12], [34, 12]] as const).map(([a, b], i) => <Drum key={i} u={u + a} v={v + b} z={z} r={22} h={34} />)}</>
    case "plain":
      return <Box u={u} v={v} z={z} a={84} b={60} h={32} />
  }
}

/** The system lifted apart, layer by layer. It shows what there is, not how data moves. */
export function Drawing({ id, drawings }: { id: string; drawings: DrawingData[] }) {
  const { tr, m } = useT()
  const get = (x: string) => drawings.find((d) => d.id === x)!
  const [open, setOpen] = useState(id)
  const drawing = get(open)
  const first = (d: DrawingData) => d.start ?? d.layers[0]!.parts[0]!.id
  const [picked, setPicked] = useState(() => first(drawing))
  const [apart, setApart] = useState(100)
  const spots = useMemo(() => place(drawing), [drawing])
  const spot = useMemo(() => new Map(spots.map((p) => [p.id, p])), [spots])
  const part = spot.get(picked) ?? spots[0]!
  const count = drawing.layers.length
  const t = apart / 100
  const wide = count > 3 ? 136 : 158
  const gap = mix(62, wide, t)
  const [TOP, FOOT] = [118, 118]
  const full = TOP + wide * (count - 1) + FOOT
  const y = (layer: number) => TOP + ((wide - gap) * (count - 1)) / 2 + gap * layer
  const mid = (p: Spot, side: "top" | "base") => {
    const [px, py] = P(p.u, p.v, PLATE.h + (side === "top" ? HEIGHT[p.look] : 0))
    return [px, py + y(p.layer)] as const
  }
  const enter = (next: string, pick: string) => {
    setOpen(next)
    setPicked(pick)
    setApart(100)
  }
  const links = drawing.links.map((l, n) => {
    const [from, to] = [spot.get(l.from)!, spot.get(l.to)!]
    const [up, down] = from.layer <= to.layer ? [from, to] : [to, from]
    const same = up.layer === down.layer
    return { n, text: tr(l.text), up, down, same, mine: part === from || part === to, a: mid(up, "base"), b: mid(down, same ? "base" : "top") }
  })
  const line = ({ n, mine, a, b }: (typeof links)[number]) => <line key={n} data-on={mine || undefined} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
  const corners = [P(-PLATE.a / 2, PLATE.b / 2), P(PLATE.a / 2, PLATE.b / 2), P(PLATE.a / 2, -PLATE.b / 2)]
  const fade = { opacity: Math.max(0, (t - 0.55) / 0.45) }

  return (
    <section className="ln-drawing" aria-label={tr(drawing.title)}>
      <div className="ln-plan">
        <div className="ln-plan-head">
          {open === id ? null : <button type="button" className="ln-plain" onClick={() => enter(id, get(id).layers.flatMap((l) => l.parts).find((p) => p.inside === open)?.id ?? first(get(id)))}><span aria-hidden>←</span> {m("notebookDrawingBack")}</button>}
          <h2>{tr(drawing.title)}</h2>
        </div>
        <svg viewBox={`-380 0 760 ${full}`} role="group" aria-label={m("notebookDrawing")}>
          <g className="ln-guides">{corners.map(([x, py], i) => <line key={i} x1={x} x2={x} y1={py + y(0)} y2={py + y(count - 1)} />)}</g>
          {/* bottom layer first; a line lies over the layer it lands on and under the one it starts from */}
          {[...drawing.layers.keys()].reverse().map((i) => (
            <g key={i}>
              <g transform={`translate(0 ${y(i)})`}><Box a={PLATE.a} b={PLATE.b} h={PLATE.h} className="ln-plate" /></g>
              <g className="ln-links" style={fade}>{links.filter((l) => l.same && l.up.layer === i).map(line)}</g>
              {spots.filter((p) => p.layer === i).sort((a, b) => a.u + a.v - b.u - b.v).map((p) => (
                <g key={p.id} transform={`translate(0 ${y(i)})`} className="ln-part" data-on={p === part || undefined} onClick={() => setPicked(p.id)}><Shape {...p} /></g>
              ))}
              <g className="ln-links" style={fade}>{links.filter((l) => !l.same && l.up.layer <= i && l.down.layer > i).map(line)}</g>
            </g>
          ))}
          {/* words last, so nothing covers them */}
          {drawing.layers.map((layer, i) => <text key={i} className="ln-layer" style={fade} x={-378} y={y(i) - 30}>{tr(layer.name)}</text>)}
          {spots.map((p, n) => {
            const s = p.right ? 1 : -1
            const [x0, y0] = P(p.u + 30 * s, p.v, PLATE.h + HEIGHT[p.look] * 0.6)
            const [lx, ly] = [p.right ? 232 : -252, y(p.layer) + p.line]
            const [bx, by] = [P(p.u, p.v)[0], P(p.u, p.v, PLATE.h + HEIGHT[p.look] + 4)[1] + y(p.layer)]
            return (
              <g key={p.id} className="ln-name" data-on={p === part || undefined} role="button" tabIndex={0} aria-pressed={p === part} onClick={() => setPicked(p.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") (e.preventDefault(), setPicked(p.id)) }}>
                <polyline points={pts([x0, y0 + y(p.layer)], [lx - 26 * s, ly], [lx - 6 * s, ly])} />
                <circle cx={x0} cy={y0 + y(p.layer)} r={3} />
                <rect x={p.right ? lx - 4 : lx - 130} y={ly - 16} width={150} height={32} rx={6} />
                <text className="ln-long" x={lx} y={ly + 6} textAnchor={p.right ? "start" : "end"}>{tr(p.name)}</text>
                <g className="ln-short"><circle cx={bx} cy={by} r={17} /><text x={bx} y={by + 8}>{n + 1}</text></g>
              </g>
            )
          })}
          <g className="ln-says-what" style={fade}>
            {links.filter((l) => l.mine).map(({ n, text, same, a, b }) => {
              const [x, ty] = same ? [mix(a[0], b[0], 0.5), mix(a[1], b[1], 0.5) + 26] : [mix(a[0], b[0], 0.45), mix(a[1], b[1], 0.45) + 6]
              const w = text.length * 8.6 + 20
              return <g key={n}><rect x={x - w / 2} y={ty - 17} width={w} height={25} rx={12.5} /><text x={x} y={ty + 1}>{text}</text></g>
            })}
          </g>
        </svg>
        <ol className="ln-part-list">{spots.map((p) => <li key={p.id}><button type="button" aria-pressed={p === part} onClick={() => setPicked(p.id)}>{tr(p.name)}</button></li>)}</ol>
        <label className="ln-slider ln-wide"><span>{m("notebookTogether")}</span><input type="range" min={0} max={100} value={apart} aria-label={m("notebookApartLabel")} onChange={(e) => setApart(+e.target.value)} /><span>{m("notebookApart")}</span></label>
      </div>
      <aside className="ln-card" aria-live="polite">
        <h3>{tr(part.name)}</h3>
        <p>{tr(part.what)}</p>
        <dl><dt>{m("notebookDoes")}</dt><dd>{tr(part.does)}</dd><dt>{m("notebookNot")}</dt><dd>{tr(part.not)}</dd></dl>
        {part.inside ? <button type="button" className="ln-main" onClick={() => enter(part.inside!, first(get(part.inside!)))}>{m("notebookInside")}</button> : null}
      </aside>
    </section>
  )
}

/** Its top three layers, small and without words: the architecture's picture in the contents. */
export function TinyDrawing({ drawing }: { drawing: DrawingData }) {
  const spots = place(drawing)
  const start = drawing.start ?? spots[0]!.id
  return (
    <g transform="translate(120 34) scale(0.46)">
      {[2, 1, 0].map((i) => (
        <g key={i} transform={`translate(0 ${i * 78})`}>
          <Box a={230} b={150} h={8} className="ln-plate" />
          {spots.filter((p) => p.layer === i).map((p) => <Box key={p.id} a={54} b={44} h={34} u={p.u * 0.7} v={p.v * 0.7} z={8} className={p.id === start ? "ln-pick" : ""} />)}
        </g>
      ))}
    </g>
  )
}
