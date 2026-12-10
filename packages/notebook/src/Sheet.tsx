"use client"

import { useT } from "@docframes/i18n/react"
import { Crate, Person } from "./iso"
import type { Picture, StateFigure, Thing } from "./schema"
import { SLIP } from "./skin"

function Shape({ thing: x, mark }: { thing: Thing; mark: string }) {
  const { tr } = useT()
  switch (x.is) {
    case "person": return <Person role={x.role} />
    case "crate": return <Crate mark={x.hero ? mark : undefined} />
    case "table": return <rect className="ln-wood" x={-x.wide / 2} y={0} width={x.wide} height={9} rx={4} />
    case "zone": return <><rect className="ln-zone" width={x.wide} height={x.high} rx={12} />{x.title ? <text x={x.wide / 2} y={-12}>{tr(x.title)}</text> : null}</>
    case "slip": return <><rect className={x.hero ? "ln-mark" : "ln-slip"} fill={SLIP[x.color]} x={-15} y={-17} width={30} height={34} rx={4} />{x.hero || x.text ? <text className={x.hero ? "ln-slip-n ln-mark-n" : "ln-slip-n"} y={6}>{x.hero ? mark : tr(x.text!)}</text> : null}</>
    case "sign": return <><rect className="ln-sign" width={x.wide} height={18 + x.lines.length * 24} rx={8} />{x.lines.map((line, i) => <text key={i} className="ln-sign-n" x={14} y={26 + i * 24}>{tr(line)}</text>)}</>
    case "text": return <text className={x.quiet ? "ln-quiet" : undefined}>{tr(x.text)}</text>
  }
}

/** One flat picture. With a state, things glide to where that state puts them. */
export function Sheet({ picture, state, mark, label, onTouch, className }: { picture: Picture; state?: StateFigure["states"][number]; mark: string; label?: string; onTouch?: Map<string, { name: string; go(): void }>; className?: string }) {
  return (
    <svg className={className} viewBox={`0 0 560 ${picture.high}`} role={label ? (onTouch ? "group" : "img") : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {picture.things.map((thing, i) => {
        const put = (thing.id && state?.put[thing.id]) || {}
        const [x, y] = put.at ?? thing.at
        const touch = thing.id ? onTouch?.get(thing.id) : undefined
        const show = put.show ?? thing.show
        return (
          <g
            key={thing.id ?? i} className="ln-thing" data-show={show || undefined} data-faded={(put.faded ?? thing.faded) || undefined} data-on={(touch && state?.on === thing.id) || undefined}
            style={{ transform: `translate(${x}px, ${y}px) scale(${put.size ?? thing.size})`, transitionDelay: `${put.after ?? 0}ms` }}
            {...(touch && show ? { role: "button", tabIndex: 0, "aria-label": touch.name, "aria-pressed": state?.on === thing.id, onClick: touch.go, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") (e.preventDefault(), touch.go()) } } : {})}
          >
            <Shape thing={thing} mark={mark} />
          </g>
        )
      })}
    </svg>
  )
}
