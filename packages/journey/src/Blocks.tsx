import { inline, RichText } from "@docframes/flow/rich-text"
import { useT } from "@docframes/i18n/react"
import type { Block } from "./schema"

/** Renders the content blocks used by brief steps and "read deeper" sheets. */
export function Blocks({ blocks }: { blocks: readonly Block[] }) {
  const { tr } = useT()
  return blocks.map((block, i) => {
    if (typeof block === "string" || "vi" in block) return <RichText key={i} text={tr(block)} />
    if ("quote" in block) return <blockquote key={i}>{tr(block.quote)}</blockquote>
    if ("code" in block) return <pre key={i}><code>{block.code}</code></pre>
    if ("limit" in block) return <div key={i} className="lj-limit">{inline(tr(block.limit))}</div>
    if ("muted" in block) return <p key={i} className="lj-muted">{inline(tr(block.muted))}</p>
    if ("facts" in block)
      return (
        <table key={i} className="lj-facts">
          <tbody>
            {block.facts.map(([k, v], j) => (
              <tr key={j}><th scope="row">{tr(k)}</th><td>{inline(tr(v))}</td></tr>
            ))}
          </tbody>
        </table>
      )
    const { caption, columns, rows, hero } = block.table
    return (
      <table key={i}>
        {caption ? <caption>{tr(caption)}</caption> : null}
        <thead><tr>{columns.map((c, j) => <th key={j} scope="col">{tr(c)}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, j) => (
            <tr key={j} data-hero={j === hero || undefined}>{row.map((cell, n) => <td key={n}>{inline(tr(cell))}</td>)}</tr>
          ))}
        </tbody>
      </table>
    )
  })
}
