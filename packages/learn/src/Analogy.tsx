"use client"

import type { ReactNode } from "react"
import { useT } from "@docframes/i18n/react"
import { Icon, type IconName } from "@docframes/icons"
import { cn } from "@docframes/ui/lib/utils"

export type AnalogyMapping = { real: ReactNode; tech: ReactNode }

export type AnalogyProps = {
  /** Everyday-life icon (see @docframes/icons lifeIcons). */
  icon?: IconName
  title: ReactNode
  children?: ReactNode
  /** Optional side-by-side mapping: life thing ↔ technical thing. */
  mapping?: AnalogyMapping[]
  labels?: { real: ReactNode; tech: ReactNode }
  /** Where the comparison stops being true. Always give it: an analogy without limits teaches something false. */
  breaks?: ReactNode
  className?: string
}

/**
 * An everyday analogy for a technical idea, and where it stops being true (`breaks`).
 */
export function Analogy({ icon = "lightbulb", title, children, mapping, labels, breaks, className }: AnalogyProps) {
  const { m } = useT()
  return (
    <section className={cn("docframes-analogy", className)}>
      <div className="docframes-analogy__head">
        <span className="docframes-analogy__icon">
          <Icon name={icon} size={18} />
        </span>
        <p className="docframes-analogy__title">{title}</p>
      </div>
      {children ? <div className="docframes-analogy__body">{children}</div> : null}
      {mapping?.length ? (
        <table className="docframes-analogy__map">
          {labels ? (
            <thead>
              <tr>
                <th scope="col">{labels.real}</th>
                <th scope="col" aria-hidden />
                <th scope="col">{labels.tech}</th>
              </tr>
            </thead>
          ) : null}
          <tbody>
            {mapping.map((row, i) => (
              <tr key={i}>
                <td>{row.real}</td>
                <td aria-hidden className="docframes-analogy__arrow">
                  →
                </td>
                <td>{row.tech}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {breaks ? (
        <p className="docframes-analogy__breaks">
          <b>{m("analogyBreaks")}</b> {breaks}
        </p>
      ) : null}
    </section>
  )
}
