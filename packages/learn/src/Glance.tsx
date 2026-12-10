"use client"

import type { ReactNode } from "react"
import { useT } from "@docframes/i18n/react"

export type GlanceProps = {
  /** One sentence: what kind of thing it is. */
  is: ReactNode
  /** What it takes in and gives back. */
  does: ReactNode
  /** What comes before it and after it in a real system. */
  where: ReactNode
  /** When to pick something else. Keeps the page honest. */
  notFor: ReactNode
}

/** Opening card of a topic: the four answers a newcomer needs before any detail. */
export function Glance({ is, does, where, notFor }: GlanceProps) {
  const { m } = useT()
  const rows = [
    [m("glanceIs"), is],
    [m("glanceDoes"), does],
    [m("glanceWhere"), where],
    [m("glanceNotFor"), notFor],
  ] as const
  return (
    <dl className="docframes-glance not-prose">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
