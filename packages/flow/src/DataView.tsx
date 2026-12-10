"use client"

import { useState } from "react"
import { ArrowDown, ArrowRight, Merge, Minus } from "lucide-react"
import type { Diagram } from "@docframes/diagram/schema"
import type { Localized } from "@docframes/i18n"
import { useT } from "@docframes/i18n/react"
import { cn } from "@docframes/ui/lib/utils"
import { dataStages, type DataStage } from "./data"
import { ClaimTag } from "./ClaimTag"
import type { Flow } from "./schema"
import { Sources } from "./Sources"

/** Names of the nodes or groups that did the work. */
function placesOf(stage: DataStage, diagram: Diagram | undefined): Localized[] {
  return stage.at.map((id) => diagram?.nodes.find((n) => n.id === id)?.label ?? diagram?.groups.find((g) => g.id === id)?.label ?? id)
}

/** One component's effect on the data: rows in, operation, rows out. Point at an output row to see where it came from. */
export function DataView({ stage, diagram, className }: { stage: DataStage; diagram?: Diagram; className?: string }) {
  const { tr, m } = useT()
  const [active, setActive] = useState<number | null>(null)
  const { input, output } = stage
  const sources = active === null ? undefined : output.rows[active]?.sources
  const places = placesOf(stage, diagram)

  return (
    <section className={cn("docframes-data", className)} aria-label={`${m("data")}: ${tr(stage.op)}`}>
      <header className="docframes-data__head">
        <p className="docframes-data__op">{tr(stage.op)}</p>
        {places.length ? <p className="docframes-data__at">{places.map((p) => tr(p)).join(" · ")}</p> : null}
      </header>
      <div className="docframes-data__body" data-single={!input || undefined}>
        {input ? (
          <>
            <Table title={m("dataIn")} count={input.rows.length} extra={stage.dropped ? m("rowsDropped", { n: stage.dropped }) : undefined} columns={input.columns} note={input.note}>
              {input.rows.map((row, i) => (
                <tr key={row.id ?? i} data-status={row.status} data-linked={(row.id && sources?.includes(row.id)) || undefined}>
                  {row.cells.map((cell, c) => (
                    <td key={c} data-number={typeof cell === "number" || undefined}>
                      {c === 0 && row.status === "dropped" ? (
                        <span className="docframes-data__mark">
                          <Minus size={12} strokeWidth={2.5} aria-hidden />
                          <span className="sr-only">{m("dropped")}: </span>
                        </span>
                      ) : null}
                      <span className="docframes-data__value">{cell ?? "–"}</span>
                    </td>
                  ))}
                </tr>
              ))}
            </Table>
            <span className="docframes-data__arrow" aria-hidden>
              <ArrowRight size={16} />
              <ArrowDown size={16} />
            </span>
          </>
        ) : null}
        <Table title={input ? m("dataOut") : m("dataSource")} count={output.rows.length} extra={stage.merged ? m("rowsMerged", { n: stage.merged }) : undefined} columns={output.columns} note={output.note}>
          {output.rows.map((row, i) => {
            const merged = row.status === "merged"
            return (
              <tr
                key={row.id ?? i}
                data-status={row.status}
                data-linked={active === i || undefined}
                tabIndex={merged ? 0 : undefined}
                onMouseEnter={input ? () => setActive(i) : undefined}
                onMouseLeave={input ? () => setActive(null) : undefined}
                onFocus={merged ? () => setActive(i) : undefined}
                onBlur={merged ? () => setActive(null) : undefined}
              >
                {row.cells.map((cell, c) => (
                  <td key={c} data-number={typeof cell === "number" || undefined} data-fresh={row.fresh[c] || undefined}>
                    {cell ?? "–"}
                    {merged && c === row.cells.length - 1 ? (
                      <span className="docframes-data__merged" title={m("mergedFrom", { n: row.sources.length })}>
                        <Merge size={11} aria-hidden />
                        {row.sources.length}
                        <span className="sr-only"> {m("mergedFrom", { n: row.sources.length })}</span>
                      </span>
                    ) : null}
                  </td>
                ))}
              </tr>
            )
          })}
        </Table>
      </div>
    </section>
  )
}

function Table({
  title,
  count,
  extra,
  columns,
  note,
  children,
}: {
  title: string
  count: number
  extra?: string
  columns: Localized[]
  note?: Localized
  children: React.ReactNode
}) {
  const { tr, m } = useT()
  return (
    <div className="docframes-data__table">
      <p className="docframes-data__count">
        {title} <b>{m("rows", { n: count })}</b>
        {extra ? <span> · {extra}</span> : null}
      </p>
      <div className="docframes-data__scroll">
        <table>
          <thead>
            <tr>
              {columns.map((c, i) => (
                <th key={i} scope="col">
                  {tr(c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
        {count === 0 ? <p className="docframes-data__empty">{m("noRows")}</p> : null}
      </div>
      {note ? <p className="docframes-data__note">{tr(note)}</p> : null}
    </div>
  )
}

/** The whole journey of a flow's data on one screen: pick a stage, see its rows in and out. */
export function DataTrace({ flow, diagram, className }: { flow: Flow; diagram?: Diagram; className?: string }) {
  const { tr, m } = useT()
  const stages = dataStages(flow)
  const [index, setIndex] = useState(0)
  const stage = stages[index]
  if (!stage) return null
  const step = flow.steps[stage.step]!
  return (
    <section className={cn("docframes-trace not-prose", className)} aria-label={`${m("dataJourney")}: ${tr(flow.title)}`}>
      <ol className="docframes-trace__rail">
        {stages.map((s, i) => (
          <li key={s.step}>
            <button type="button" aria-current={i === index ? "step" : undefined} onClick={() => setIndex(i)}>
              <b>{s.output.rows.length}</b>
              <span>{tr(s.op)}</span>
            </button>
          </li>
        ))}
      </ol>
      <DataView key={stage.step} stage={stage} diagram={diagram} />
      <footer className="docframes-trace__foot">
        {step.claim ? <ClaimTag level={step.claim} /> : null}
        <Sources sources={step.sources} />
      </footer>
    </section>
  )
}
