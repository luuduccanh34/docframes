import type { ReactNode } from "react"
import type { ROLES } from "./schema"
import { COAT, HAIR } from "./skin"

/** Flat drawings in one projection. u goes right and down, v goes left and down, z goes up. */
const KX = 0.87
const KY = 0.38
export const P = (u: number, v: number, z = 0): [number, number] => [(u - v) * KX, (u + v) * KY - z]
export const pts = (...list: [number, number][]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")

/** A box standing on (u, v, z), seen from the front. Colour per face comes from CSS. */
export function Box({ u = 0, v = 0, z = 0, a, b, h, className = "" }: { u?: number; v?: number; z?: number; a: number; b: number; h: number; className?: string }) {
  const [x0, x1, y0, y1] = [u - a / 2, u + a / 2, v - b / 2, v + b / 2]
  return (
    <g className={`ln-iso ${className}`}>
      <polygon className="ln-l" points={pts(P(x0, y1, z), P(x1, y1, z), P(x1, y1, z + h), P(x0, y1, z + h))} />
      <polygon className="ln-r" points={pts(P(x1, y1, z), P(x1, y0, z), P(x1, y0, z + h), P(x1, y1, z + h))} />
      <polygon className="ln-t" points={pts(P(x0, y0, z + h), P(x1, y0, z + h), P(x1, y1, z + h), P(x0, y1, z + h))} />
    </g>
  )
}

export function Drum({ u = 0, v = 0, z = 0, r, h }: { u?: number; v?: number; z?: number; r: number; h: number }) {
  const [x, y] = P(u, v, z)
  const [rx, ry] = [r * 1.23, r * 0.54]
  return (
    <g className="ln-iso">
      <path className="ln-l" d={`M${x - rx} ${y - h} V${y} A${rx} ${ry} 0 0 0 ${x + rx} ${y} V${y - h} Z`} />
      <ellipse className="ln-t" cx={x} cy={y - h} rx={rx} ry={ry} />
    </g>
  )
}

/** Person in front view, 40 wide and 62 high, standing on (0, 0). */
export const Person = ({ role = "worker" }: { role?: (typeof ROLES)[number] }) => (
  <>
    <path className="ln-coat" fill={COAT[role]} d="M-17 0 V-18 C-17 -31 -9 -35 0 -35 C9 -35 17 -31 17 -18 V0 Z" />
    <circle className="ln-face" cx="0" cy="-47" r="11.5" />
    <path fill={HAIR[role]} d="M-12 -47 A12 12 0 0 1 12 -47 C7 -53 -4 -54 -12 -47 Z" />
  </>
)

/** Box of papers in front view, 44 by 30, standing on (0, 0). `mark` makes it the one with the hero. */
export const Crate = ({ mark }: { mark?: string }) => (
  <>
    {mark ? <><rect className="ln-mark" x="-9" y="-46" width="18" height="24" rx="2" /><text className="ln-mark-n" x="0" y="-32">{mark}</text></> : null}
    <rect className="ln-paper" x="-16" y="-34" width="10" height="10" rx="1" /><rect className="ln-paper" x="7" y="-33" width="10" height="10" rx="1" />
    <rect className="ln-wood" x="-22" y="-28" width="44" height="28" rx="3" />
    <rect className="ln-grip" x="-7" y="-19" width="14" height="4" rx="2" />
  </>
)

export const At = ({ x, y, k = 1, children }: { x: number; y: number; k?: number; children: ReactNode }) => <g transform={`translate(${x} ${y}) scale(${k})`}>{children}</g>
