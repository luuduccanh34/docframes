import { readdir } from "node:fs/promises"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { DocframesValidationError, type Diagram } from "@docframes/diagram/schema"
import { checkDiagram, type Issue } from "@docframes/diagram/validate"
import type { Changes } from "@docframes/flow/changes"
import type { Flow } from "@docframes/flow/schema"
import { adviseChanges, adviseFlow, validateChanges, validateFlow } from "@docframes/flow/validate"
import type { Journey } from "@docframes/journey/schema"
import { adviseJourney, checkJourney } from "@docframes/journey/validate"
import type { Notebook } from "@docframes/notebook/schema"
import { adviseNotebook, checkNotebook } from "@docframes/notebook/validate"
import { dim, green, printIssues, red, yellow } from "./print"

export const IGNORE = new Set(["node_modules", ".next", ".git", "dist", ".turbo", "out"])

type Loaded<T> = Map<string, { value: T; file: string }>
export type LoadedVisuals = {
  files: string[]
  diagrams: Loaded<Diagram>
  flows: Loaded<Flow>
  changes: Loaded<Changes>
  journeys: Loaded<Journey>
  notebooks: Loaded<Notebook>
  broken: { file: string; error: unknown }[]
}

async function findFiles(dir: string, out: string[] = []): Promise<string[]> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (IGNORE.has(entry.name)) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) await findFiles(full, out)
    else if (/\.(diagram|flow|changes|journey|notebook)\.tsx?$/.test(entry.name)) out.push(full)
  }
  return out
}

export async function loadVisuals(root: string): Promise<LoadedVisuals> {
  const loaded: LoadedVisuals = { files: await findFiles(root), diagrams: new Map(), flows: new Map(), changes: new Map(), journeys: new Map(), notebooks: new Map(), broken: [] }
  for (const full of loaded.files) {
    const file = path.relative(root, full)
    try {
      const mod = (await import(pathToFileURL(full).href)) as Record<string, unknown>
      for (const value of Object.values(mod)) {
        if (typeof value !== "object" || value === null || !("schemaVersion" in value)) continue
        if ("kind" in value && value.kind === "journey") loaded.journeys.set((value as Journey).id, { value: value as Journey, file })
        else if ("kind" in value && value.kind === "notebook") loaded.notebooks.set((value as Notebook).id, { value: value as Notebook, file })
        else if ("steps" in value) loaded.flows.set((value as Flow).id, { value: value as Flow, file })
        else if ("releases" in value) loaded.changes.set((value as Changes).id, { value: value as Changes, file })
        else if ("nodes" in value) loaded.diagrams.set((value as Diagram).id, { value: value as Diagram, file })
      }
    } catch (error) {
      loaded.broken.push({ file, error })
    }
  }
  return loaded
}

/** `docframes validate`: errors with hints, then advice about missing claims and sources. */
export async function validate(dir: string, strict = false): Promise<number> {
  const { files, diagrams, flows, changes, journeys, notebooks, broken } = await loadVisuals(path.resolve(dir))
  if (!files.length) {
    console.log("No *.diagram.ts, *.flow.ts, *.changes.ts, *.journey.ts or *.notebook.ts files found.")
    return 0
  }
  let failures = broken.length
  let warnings = 0
  for (const { file, error } of broken) {
    if (error instanceof DocframesValidationError) printIssues(file, error.target, error.issues)
    else {
      console.log(`\n${red("✗")} ${file}`)
      console.log(`  ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  const report = (file: string, target: string, issues: Issue[], advice: () => Issue[] = () => []) => {
    if (issues.length) {
      failures++
      printIssues(file, target, issues)
      return
    }
    const notes = advice()
    warnings += notes.length
    if (notes.length) printIssues(file, target, notes, "warning")
  }

  const ids = [...diagrams.keys()]
  const record = Object.fromEntries([...diagrams].map(([id, d]) => [id, d.value]))
  for (const [id, { value, file }] of diagrams) report(file, `diagram "${id}"`, checkDiagram(value, ids))
  for (const [id, { value, file }] of flows) report(file, `flow "${id}"`, validateFlow(value, record).issues, () => adviseFlow(value))
  for (const [id, { value, file }] of changes) report(file, `changes "${id}"`, validateChanges(value, record).issues, () => adviseChanges(value))
  for (const [id, { value, file }] of journeys) report(file, `journey "${id}"`, checkJourney(value), () => adviseJourney(value))
  const known = { journeys: [...journeys.keys()], changes: [...changes.keys()], diagrams: ids }
  for (const [id, { value, file }] of notebooks) report(file, `notebook "${id}"`, checkNotebook(value, known), () => adviseNotebook(value))

  const summary = `${diagrams.size} diagram(s), ${flows.size} flow(s), ${changes.size} changes file(s), ${journeys.size} journey(s), ${notebooks.size} notebook(s)`
  if (failures) {
    console.log(`\n${red(`${failures} problem group(s)`)} · ${summary}`)
    console.log(dim("Fix each issue using its hint, then run `docframes validate` again."))
    return 1
  }
  console.log(`${warnings ? "\n" : ""}${green("✓")} ${summary}${warnings ? ` · ${yellow(`${warnings} warning(s)`)}` : ""}`)
  return strict && warnings ? 1 : 0
}
