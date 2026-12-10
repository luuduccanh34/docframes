import { z } from "zod"
import { idSchema, localizedSchema } from "@docframes/diagram/schema"
import type { Flow } from "./schema"

/**
 * Data snapshots: what the rows look like before and after one component touched them.
 * Authors write rows and which input rows each output row came from. Everything else
 * (dropped, merged, changed cells, row counts) is computed, so the picture can't contradict the data.
 */

export const dataRowSchema = z
  .object({
    /** Needed when a later table refers to this row. Unique within the table. */
    id: z.string().min(1).optional(),
    /** One value per column. null = empty. */
    cells: z.array(z.union([z.string(), z.number(), z.null()])).min(1),
    /** Output rows only: ids of the input rows this row was made from. Defaults to the input row with the same id. */
    from: z.array(z.string()).min(1).optional(),
  })
  .strict()

export const dataTableSchema = z
  .object({
    columns: z.array(localizedSchema).min(1),
    rows: z.array(dataRowSchema),
    /** For example "first 5 of 3 billion rows". */
    note: localizedSchema.optional(),
  })
  .strict()

export const stepDataSchema = z
  .object({
    /** The operation, in a few words: "Filter order_date >= 2026-10-01". */
    op: localizedSchema,
    /** Node or group that does the work. */
    at: z.union([idSchema, z.array(idSchema).min(1)]).optional(),
    /** Omit to continue from the previous step's output. The first table of a flow is the source and has no input. */
    input: dataTableSchema.optional(),
    output: dataTableSchema,
  })
  .strict()

export type DataRow = z.output<typeof dataRowSchema>
export type DataTable = z.output<typeof dataTableSchema>
export type StepData = z.output<typeof stepDataSchema>

export type InputRow = DataRow & { status: "used" | "dropped" }
export type OutputRow = DataRow & {
  status: "same" | "changed" | "merged" | "new"
  sources: string[]
  /** Per cell: value that the source row did not have. */
  fresh: boolean[]
}
export type DataStage = {
  step: number
  op: StepData["op"]
  at: string[]
  input?: { columns: DataTable["columns"]; note?: DataTable["note"]; rows: InputRow[] }
  output: { columns: DataTable["columns"]; note?: DataTable["note"]; rows: OutputRow[] }
  dropped: number
  /** Output rows made from two or more input rows. */
  merged: number
}

const columnKey = (column: DataTable["columns"][number]) => (typeof column === "string" ? column : column.vi)

/** The input row ids an output row was made from. */
export function sourcesOf(row: DataRow, input: DataTable | undefined): string[] {
  if (row.from) return row.from
  return row.id && input?.rows.some((r) => r.id === row.id) ? [row.id] : []
}

/** The table a step starts from: its own input, or the last output before it. */
export function inputOf(flow: Pick<Flow, "steps">, step: number): DataTable | undefined {
  const own = flow.steps[step]?.data
  if (!own) return undefined
  if (own.input) return own.input
  for (let i = step - 1; i >= 0; i--) {
    const before = flow.steps[i]?.data
    if (before) return before.output
  }
  return undefined
}

export function dataStage(flow: Pick<Flow, "steps">, step: number): DataStage | undefined {
  const data = flow.steps[step]?.data
  if (!data) return undefined
  const input = inputOf(flow, step)
  const used = new Set(data.output.rows.flatMap((row) => sourcesOf(row, input)))
  const inputColumns = input?.columns.map(columnKey) ?? []

  const outputRows = data.output.rows.map((row): OutputRow => {
    const sources = sourcesOf(row, input)
    if (!input) return { ...row, status: "same", sources, fresh: row.cells.map(() => false) }
    const origins = input.rows.filter((r) => r.id && sources.includes(r.id))
    const fresh = row.cells.map((cell, i) => {
      const column = inputColumns.indexOf(columnKey(data.output.columns[i] ?? ""))
      return column < 0 || !origins.some((r) => r.cells[column] === cell)
    })
    const status = origins.length === 0 ? "new" : origins.length > 1 ? "merged" : fresh.some(Boolean) ? "changed" : "same"
    return { ...row, status, sources, fresh }
  })
  const inputRows = input?.rows.map((row): InputRow => ({ ...row, status: row.id && used.has(row.id) ? "used" : "dropped" }))

  return {
    step,
    op: data.op,
    at: data.at === undefined ? [] : Array.isArray(data.at) ? data.at : [data.at],
    input: input && inputRows ? { columns: input.columns, note: input.note, rows: inputRows } : undefined,
    output: { columns: data.output.columns, note: data.output.note, rows: outputRows },
    dropped: inputRows?.filter((r) => r.status === "dropped").length ?? 0,
    merged: outputRows.filter((r) => r.status === "merged").length,
  }
}

/** Every data snapshot of a flow, in order. */
export function dataStages(flow: Pick<Flow, "steps">): DataStage[] {
  return flow.steps.map((_, i) => dataStage(flow, i)).filter((s): s is DataStage => Boolean(s))
}
