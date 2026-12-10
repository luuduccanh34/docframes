"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { ChevronRight } from "lucide-react"
import { Diagram, type DiagramInteraction } from "@docframes/diagram"
import { edgeId } from "@docframes/diagram/schema"
import type { Diagram as DiagramIR, DiagramState } from "@docframes/diagram/schema"
import { useT } from "@docframes/i18n/react"
import { cn } from "@docframes/ui/lib/utils"
import { typeIn, type Changes } from "./changes"
import { ClaimTag } from "./ClaimTag"
import { RichText } from "./RichText"
import { Sources } from "./Sources"

export type VersionExplorerProps = {
  changes: Changes
  diagram: DiagramIR
  resolve?: (id: string) => DiagramIR | undefined
  interaction?: DiagramInteraction
  height?: number
  className?: string
}

/** Pick a release: the diagram lights up where it changed the system, the list says which problem it solved. */
export function VersionExplorer({ changes: data, diagram, resolve, interaction = "inspect", height, className }: VersionExplorerProps) {
  const { tr, m, locale } = useT()
  const touched = useMemo(
    () => new Map(data.releases.map((r) => [r.version, data.changes.filter((c) => c.milestones.some((s) => s.version === r.version))])),
    [data],
  )
  const latest = [...data.releases].reverse().find((r) => touched.get(r.version)?.length) ?? data.releases.at(-1)!
  const [version, setVersion] = useState(latest.version)
  const [openId, setOpenId] = useState<string | null>(null)

  // Long rails scroll sideways: keep the chosen release visible without moving the page.
  const rail = useRef<HTMLOListElement>(null)
  useEffect(() => {
    const item = rail.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.parentElement
    if (rail.current && item) rail.current.scrollLeft = item.offsetLeft - (rail.current.clientWidth - item.offsetWidth) / 2
  }, [version])

  const release = data.releases.find((r) => r.version === version) ?? latest
  const shown = useMemo(() => touched.get(version) ?? [], [touched, version])
  const open = shown.find((c) => c.id === openId)
  const state = useMemo<DiagramState>(() => {
    const lit = new Set((open ? [open] : shown).flatMap((c) => c.affects))
    const touches = (id: string) => lit.has(id) || lit.has(diagram.nodes.find((n) => n.id === id)?.group ?? "")
    // What goes in and out of the changed parts keeps moving, so the change is seen at work.
    const packets = diagram.edges
      .filter((e) => e.variant !== "dashed" && (lit.has(edgeId(e)) || touches(e.from) || touches(e.to)))
      .map(edgeId)
    return { lit: [...lit], packets, dim: "rest" }
  }, [open, shown, diagram])
  const date = (value: string) => {
    const parts = value.split("-")
    return locale === "vi" ? parts.reverse().join("/") : value
  }

  return (
    <section className={cn("docframes-versions not-prose", className)} aria-label={tr(data.title)}>
      <header className="docframes-player__head">
        <h3 className="docframes-player__title">{tr(data.title)}</h3>
      </header>
      <ol ref={rail} className="docframes-versions__rail" aria-label={m("releases")}>
        {data.releases.map((r) => {
          const count = touched.get(r.version)?.length ?? 0
          return (
            <li key={r.version}>
              <button
                type="button"
                aria-pressed={r.version === version}
                onClick={() => {
                  setVersion(r.version)
                  setOpenId(null)
                }}
              >
                <b>{r.version}</b>
                {r.date ? <time dateTime={r.date}>{date(r.date)}</time> : null}
                <span className="sr-only">{m("changeCount", { n: count })}</span>
                <i aria-hidden data-empty={!count || undefined} />
              </button>
            </li>
          )
        })}
      </ol>
      <Diagram
        diagram={diagram}
        state={state}
        resolve={resolve}
        interaction={interaction}
        height={height}
        showTitle={false}
        keepMotionControls
        showLegend={false}
        className="docframes-versions__diagram"
      />
      <div className="docframes-versions__panel" aria-live="polite">
        <p className="docframes-versions__summary">
          <b>{release.version}</b> · {m("changeCount", { n: shown.length })}
          {release.summary ? <span> · {tr(release.summary)}</span> : null}
        </p>
        <Sources sources={release.source ? [release.source] : undefined} />
        <ul>
          {shown.map((change) => {
            const isOpen = change.id === open?.id
            const type = typeIn(change, version)
            const here = change.milestones.find((s) => s.version === version)
            return (
              <li key={change.id} className="docframes-change" data-open={isOpen || undefined}>
                <button type="button" aria-expanded={isOpen} onClick={() => setOpenId(isOpen ? null : change.id)}>
                  <ChevronRight size={15} aria-hidden />
                  <span className="docframes-change__title">{tr(change.title)}</span>
                  {here?.note ? <span className="docframes-change__here">{tr(here.note)}</span> : null}
                  <span className="docframes-change__type" data-type={type}>
                    {m(`changeType_${type}`)}
                  </span>
                </button>
                {isOpen ? (
                  <div className="docframes-change__body">
                    <dl>
                      <dt>{m("changeProblem")}</dt>
                      <dd>
                        <RichText text={tr(change.problem)} />
                      </dd>
                      <dt>{m("changeSolution")}</dt>
                      <dd>
                        <RichText text={tr(change.solution)} />
                      </dd>
                      <dt>{m("changeHistory")}</dt>
                      <dd>
                        {change.milestones.map((s, i) => (
                          <span key={s.version}>
                            {i ? " → " : null}
                            <b>{s.version}</b>
                            {s.note ? ` (${tr(s.note)})` : null}
                          </span>
                        ))}
                      </dd>
                    </dl>
                    <div className="docframes-trace__foot">
                      <ClaimTag level={change.claim} />
                      <Sources sources={change.sources} />
                    </div>
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
