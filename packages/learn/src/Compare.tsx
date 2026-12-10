import type { ReactNode } from "react"
import { Check, Minus, X } from "lucide-react"
import { cn } from "@docframes/ui/lib/utils"

export type CompareValue = ReactNode | boolean | null

export type CompareProps = {
  /** Column headers, e.g. ["Spark 3.5", "Spark 4.0"]. */
  columns: ReactNode[]
  rows: { label: ReactNode; values: CompareValue[]; note?: ReactNode }[]
  /** Index of the column to emphasize (e.g. the recommended option). */
  highlight?: number
  caption?: ReactNode
  className?: string
}

function Cell({ value }: { value: CompareValue }) {
  if (value === true) return <Check size={15} className="text-success" aria-label="yes" />
  if (value === false) return <X size={15} className="text-danger" aria-label="no" />
  if (value === null || value === undefined) return <Minus size={15} className="text-subtle" aria-label="n/a" />
  return <>{value}</>
}

/** Comparison table. Booleans render as check / cross; null as "not applicable". */
export function Compare({ columns, rows, highlight, caption, className }: CompareProps) {
  return (
    <div className={cn("docframes-compare", className)}>
      <table>
        {caption ? <caption>{caption}</caption> : null}
        <thead>
          <tr>
            <th scope="col" />
            {columns.map((col, i) => (
              <th key={i} scope="col" data-highlight={i === highlight || undefined}>
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              <th scope="row">
                {row.label}
                {row.note ? <span className="docframes-compare__note">{row.note}</span> : null}
              </th>
              {row.values.map((value, i) => (
                <td key={i} data-highlight={i === highlight || undefined}>
                  <Cell value={value} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
