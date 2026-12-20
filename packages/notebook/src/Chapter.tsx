"use client"

import { useState, type ReactNode } from "react"
import { Diagram as DiagramView, type DiagramDocsPage } from "@docframes/diagram"
import type { Diagram } from "@docframes/diagram/schema"
import type { Changes } from "@docframes/flow/changes"
import { ClaimTag, Sources } from "@docframes/flow/evidence"
import { inline } from "@docframes/flow/rich-text"
import type { Localized } from "@docframes/i18n"
import { useT } from "@docframes/i18n/react"
import { CLAIM_LEVELS } from "@docframes/tokens"
import { Drawing, TinyDrawing } from "./Drawing"
import { Figure, Frame } from "./figures"
import { journeyAddress } from "./pages"
import { At, Crate, Person } from "./iso"
import type { Block, Chapter as ChapterData, Notebook } from "./schema"
import { Sheet } from "./Sheet"

/** A changes file and the diagram its steps come from. */
export type Versions = Record<string, { changes: Changes; diagram: Diagram }>
/** Diagrams that `{ diagram }` blocks show, plus any they drill down into. */
export type Diagrams = Record<string, Diagram>
type Go = (path: string) => void
const CLAIM_MEANS = { measured: "notebookMeasured", "release-notes": "notebookReleaseNotes", illustration: "notebookIllustration", background: "notebookBackground" } as const

/** The blocks of one chapter. Text goes through the same small markup as flows: `code` and **strong**. */
export function Chapter({ chapter, notebook, versions, diagrams = {}, docs = {}, go }: { chapter: ChapterData; notebook: Notebook; versions: Versions; diagrams?: Diagrams; docs?: Record<string, DiagramDocsPage>; go: Go }) {
  const { tr, m } = useT()
  const { hero } = notebook
  const text = (x: Localized) => inline(tr(x))
  const draw = (b: Block, i: number): ReactNode => {
    if (typeof b === "string" || "vi" in b) return <p key={i}>{text(b)}</p>
    if ("lead" in b) return <p key={i} className="ln-lead">{text(b.lead)}</p>
    if ("h" in b) return <h2 key={i}>{tr(b.h)}</h2>
    if ("muted" in b) return <div key={i} className="ln-quiet"><p>{text(b.muted)} {b.claim ? <ClaimTag level={b.claim} /> : null}</p>{b.sources ? <Sources sources={b.sources} /> : null}</div>
    if ("list" in b) {
      const items = b.list.map((x, n) => <li key={n}>{text(x)}</li>)
      return b.ordered ? <ol key={i} className="ln-list">{items}</ol> : <ul key={i} className="ln-list">{items}</ul>
    }
    if ("answers" in b) return <ul key={i} className="ln-answers">{b.answers.map((x, n) => <li key={n}>{text(x)}</li>)}</ul>
    if ("columns" in b) return <div key={i} className="ln-two">{b.columns.map((c, n) => <div key={n}><h3>{tr(c.title)}</h3><ul className="ln-list">{c.items.map((x, k) => <li key={k}>{text(x)}</li>)}</ul></div>)}</div>
    if ("table" in b) {
      const { columns, rows, claims, sources } = b.table
      return (
        <div key={i} className="ln-table">
          <table>
            <thead><tr><td />{columns.map((c, n) => <th key={n} scope="col">{tr(c)}</th>)}</tr></thead>
            <tbody>{rows.map(([name, ...cells], n) => <tr key={n}><th scope="row">{text(name!)}</th>{cells.map((c, k) => <td key={k}>{text(c)}</td>)}</tr>)}</tbody>
            {claims ? <tfoot><tr><td />{claims.map((c, n) => <td key={n}><ClaimTag level={c} /></td>)}</tr></tfoot> : null}
          </table>
          {sources ? <Sources sources={sources} /> : null}
        </div>
      )
    }
    if ("figure" in b) return <Figure key={i} figure={b.figure} mark={hero.mark} />
    if ("drawing" in b) return <Drawing key={i} id={b.drawing} drawings={notebook.drawings} />
    if ("diagram" in b) return diagrams[b.diagram] ? <div key={i} className="ln-diagram"><DiagramView diagram={diagrams[b.diagram]!} resolve={(id) => diagrams[id]} docs={docs} /></div> : null
    if ("versions" in b) return versions[b.versions] ? <Releases key={i} {...versions[b.versions]!} /> : null
    if ("hero" in b) return (
      <div key={i} className="ln-hero-row">
        <div className="ln-ticket"><header><span>{tr(hero.ticket.tag)}</span><span>{hero.ticket.side ? tr(hero.ticket.side) : null}</span></header><strong>{tr(hero.ticket.value)}</strong><small>{hero.ticket.note ? tr(hero.ticket.note) : null}</small></div>
        <div><h2>{m("notebookHero")}</h2><p>{text(b.hero)}</p><button type="button" className="ln-main ln-big" onClick={() => go(`/${chapter.id}/journey`)}>{m("notebookFollow", { name: tr(hero.name) })}</button></div>
      </div>
    )
    if ("flows" in b) return <div key={i} className="ln-flows">{b.flows.map((f) => (
      <button key={f.journey} type="button" onClick={() => go(journeyAddress(notebook, f.journey)!)}>
        <svg viewBox="0 0 150 96" aria-hidden><path className="ln-belt" d="M6 78 H70 C92 78 92 42 114 42 H144" /><At x={66} y={46}><rect className="ln-mark" x="-18" y="-22" width="36" height="42" rx="5" /><text className="ln-mark-n" x="0" y="6">{hero.mark}</text></At></svg>
        <span><strong>{tr(f.title)}</strong><span>{text(f.text)}</span><em>{m("notebookFlow")} <i aria-hidden>→</i></em></span>
      </button>
    ))}</div>
    if ("claims" in b) return <dl key={i} className="ln-labels">{CLAIM_LEVELS.map((k) => <div key={k}><dt><ClaimTag level={k} /></dt><dd>{m(CLAIM_MEANS[k])}</dd></div>)}</dl>
    if ("ways" in b) return <div key={i} className="ln-ways">{b.ways.map((w) => <button key={w.to} type="button" onClick={() => go(`/${w.to}`)}><strong>{tr(w.title)}</strong><span>{tr(w.text)}</span></button>)}</div>
    return <details key={i} className="ln-more"><summary>{tr(b.more.title)}</summary><div>{b.more.blocks.map(draw)}</div></details>
  }
  return (
    <>
      {chapter.story ? (
        <button type="button" className="ln-story-link" onClick={() => go(`/${chapter.id}/story`)}>
          <svg viewBox="0 0 150 84" aria-hidden><At x={40} y={76}><Person role="chief" /></At><At x={96} y={76} k={1.15}><Crate mark={hero.mark} /></At></svg>
          <span><strong>{m("notebookStory")}</strong>{m("notebookStoryNote", { n: chapter.story.length })}</span>
        </button>
      ) : null}
      {chapter.blocks.map(draw)}
    </>
  )
}

/** Pick a release: the steps it changed light up, and its changes are listed below. */
function Releases({ changes: file, diagram }: Versions[string]) {
  const { tr, m } = useT()
  const touched = (v: string) => file.changes.filter((c) => c.milestones.some((x) => x.version === v))
  const [v, setV] = useState(() => (file.releases.find((r) => touched(r.version).length) ?? file.releases[0]!).version)
  const release = file.releases.find((r) => r.version === v)!
  const changes = touched(v)
  const lit = new Set(changes.flatMap((c) => c.affects))
  return (
    <>
      <Frame
        asks={m("notebookVersionAsks")}
        says={<>{v}{release.date ? `, ${release.date.split("-").reverse().join("/")}` : ""}{release.summary ? <>: {inline(tr(release.summary))}</> : null}.</>}
        controls={<div className="ln-chips" role="group" aria-label={m("notebookVersion")}>{file.releases.map((r) => <button type="button" key={r.version} aria-pressed={r.version === v} onClick={() => setV(r.version)}>{r.version}</button>)}</div>}
      >
        <ol className="ln-path">{diagram.nodes.map((n) => <li key={n.id} data-on={lit.has(n.id) || undefined}>{tr(n.label)}{lit.has(n.id) ? <span className="ln-sr"> ({m("notebookChanged")})</span> : null}</li>)}</ol>
      </Frame>
      {changes.map((c) => (
        <details className="ln-more" key={c.id}>
          <summary>{tr(c.title)}</summary>
          <div><p><strong>{m("notebookProblem")}</strong> {inline(tr(c.problem))}</p><p><strong>{m("notebookFix")}</strong> {inline(tr(c.solution))}</p><ClaimTag level={c.claim} />{c.sources ? <Sources sources={c.sources} /> : null}</div>
        </details>
      ))}
    </>
  )
}

/** One small picture per chapter, for the contents. Authors can replace it with `picture`. */
export function Thumb({ chapter, notebook }: { chapter: ChapterData; notebook: Notebook }) {
  const { hero, drawings } = notebook
  if (chapter.picture) return <Sheet className="ln-thumb" picture={chapter.picture} mark={hero.mark} />
  const b = chapter.blocks.find((x) => typeof x === "object" && "drawing" in x) as { drawing: string } | undefined
  const drawing = drawings.find((d) => d.id === b?.drawing)
  const art = {
    intro: () => <><path className="ln-leaf" d="M120 34 C98 22 62 22 40 32 V112 C62 102 98 102 120 114 Z" /><path className="ln-leaf" d="M120 34 C142 22 178 22 200 32 V112 C178 102 142 102 120 114 Z" /><rect className="ln-mark" x="146" y="44" width="30" height="40" rx="3" /><text className="ln-mark-n" x="161" y="72">{hero.mark}</text>{[48, 62, 76].map((y) => <line key={y} className="ln-rule" x1="58" x2="104" y1={y} y2={y + 2} />)}</>,
    overview: () => <>{[46, 96, 146, 196].map((x, i) => <g key={x}><At x={x} y={74} k={0.92}><Person role={i ? "worker" : "chief"} /></At><At x={x} y={120} k={0.8}><Crate mark={i === 2 ? hero.mark : undefined} /></At></g>)}</>,
    architecture: () => (drawing ? <TinyDrawing drawing={drawing} /> : null),
    "data-flow": () => <><path className="ln-belt" d="M18 106 H120 C150 106 150 62 180 62 H226" /><At x={112} y={72}><rect className="ln-mark" x="-20" y="-24" width="40" height="46" rx="5" /><text className="ln-mark-n" x="0" y="8">{hero.mark}</text></At></>,
    example: () => <>{[0, 1, 2].map((d) => <g key={d}><rect className="ln-zone" x={22 + d * 68} y={38} width={60} height={70} rx={8} />{[0, 1, 2].map((i) => <rect key={i} className="ln-slip" data-r={d} x={30 + d * 68 + i * 9} y={50 + i * 7} width={26} height={30} rx={3} />)}</g>)}</>,
    versions: () => <><line className="ln-rule" x1="26" x2="214" y1="74" y2="74" />{[0, 1, 2, 3, 4].map((i) => <circle key={i} className="ln-dot" data-on={i === 3 || undefined} cx={32 + i * 44} cy={74} r={i === 3 ? 15 : 9} />)}</>,
    deeper: () => <><path className="ln-leaf" d="M76 24 H146 L166 44 V118 H76 Z" />{[54, 70, 86, 102].map((y, i) => <line key={y} className="ln-rule" x1="92" x2={i === 3 ? 122 : 150} y1={y} y2={y} />)}</>,
  }[chapter.part]()
  return <svg className="ln-thumb" viewBox="0 0 240 140" aria-hidden>{art}</svg>
}
