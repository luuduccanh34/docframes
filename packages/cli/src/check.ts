import { readdir, readFile, stat } from "node:fs/promises"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { LOCALES } from "@docframes/i18n"
import { checkSite, type Finding, type SitePage } from "@docframes/content/check"
import { parsePage, slugOf } from "@docframes/content/page"
import { dataStages } from "@docframes/flow/data"
import { refsOf } from "@docframes/notebook/validate"
import type { Visuals } from "@docframes/flow/validate"
import { bold, dim, green, red, yellow } from "./print"
import { loadVisuals, validate } from "./validate"

/** `docframes check`: is the whole site ready to read? Everything `docframes validate` does, plus pages and topics. */
export async function check(site: string, strict: boolean): Promise<number> {
  const root = path.resolve(site)
  const content = path.join(root, "content")
  const visualsDir = path.join(root, "src/visuals")
  for (const dir of [content, visualsDir]) {
    if (!(await stat(dir).catch(() => null))) throw new Error(`${dir} not found. Run this in a Docframes site, or pass its folder: docframes check <site>.`)
  }

  const visualsCode = await validate(visualsDir, strict)
  const findings: Finding[] = []
  const pages: SitePage[] = []
  for (const locale of LOCALES) {
    const dir = path.join(content, locale)
    const files = (await readdir(dir, { recursive: true }).catch(() => [])).filter((f) => f.endsWith(".mdx"))
    for (const file of files.sort()) {
      const name = `content/${locale}/${file.split(path.sep).join("/")}`
      const page = parsePage(await readFile(path.join(dir, file), "utf8"))
      if (page.ok) pages.push({ file: name, slug: slugOf(file.split(path.sep).join("/")), frontmatter: page.frontmatter, body: page.body })
      else findings.push(...page.problems.map((p): Finding => ({ level: "error", path: name, message: `frontmatter ${p.path}: ${p.message}` })))
    }
  }

  const { diagrams, flows, changes, journeys, notebooks, broken } = await loadVisuals(visualsDir)
  if (broken.length) {
    console.log(dim("Pages are checked once every visuals file loads. Fix the files above first (is the site installed?)."))
    return 1
  }
  // mdx-site.tsx turns videos on; sites made before videos were optional have it in mdx.tsx
  const wiring = await Promise.all(["mdx-site.tsx", "mdx.tsx"].map((f) => readFile(path.join(root, "src/components", f), "utf8").catch(() => "")))
  findings.push(
    ...checkSite(
      pages,
      {
        diagrams: [...diagrams.keys()],
        changes: [...changes.keys()],
        journeys: [...journeys.keys()],
        notebooks: [...notebooks.keys()],
        video: wiring.some((code) => /\bFlowVideo\s*[:,]/.test(code)),
        flows: Object.fromEntries([...flows].map(([id, f]) => [id, { dataSteps: dataStages(f.value).length, everyday: Boolean(f.value.everyday) }])),
      },
      LOCALES,
    ),
  )
  // pages a notebook holds
  const slugs = new Set(pages.map((p) => p.slug))
  for (const [id, { value, file }] of notebooks) {
    for (const slug of refsOf(value).pages) {
      if (!slugs.has(slug)) findings.push({ level: "error", path: `src/visuals/${file}`, message: `notebook "${id}" holds "${slug}", which is not a page.`, hint: "Use the page's slug, for example spark/what." })
    }
  }
  // pages a diagram node opens as its docs
  for (const [id, { value, file }] of diagrams) {
    for (const node of value.nodes) {
      if (node.docs && !slugs.has(node.docs)) findings.push({ level: "error", path: `src/visuals/${file}`, message: `diagram "${id}" node "${node.id}" opens "${node.docs}" as docs, which is not a page.`, hint: "Write that page in content/, or use the slug of one that exists." })
    }
  }
  for (const [kind, map] of Object.entries({ diagram: diagrams, flow: flows, changes, journey: journeys, notebook: notebooks })) {
    for (const [id, { value, file }] of map) {
      if (/\bTODO\b/.test(JSON.stringify(value))) findings.push({ level: "error", path: `src/visuals/${file}`, message: `${kind} "${id}" still contains TODO.`, hint: "Write the content, or ask for the missing facts." })
    }
  }

  // Files that validate but that the site never loads.
  if (visualsCode === 0) {
    try {
      const { visuals } = (await import(pathToFileURL(path.join(visualsDir, "index.ts")).href)) as { visuals?: Visuals }
      const registered = { diagram: visuals?.diagrams ?? {}, flow: visuals?.flows ?? {}, changes: visuals?.changes ?? {} }
      for (const [kind, map] of Object.entries({ diagram: diagrams, flow: flows, changes }) as [keyof typeof registered, Map<string, { file: string }>][]) {
        for (const [id, { file }] of map) {
          if (!(id in registered[kind])) findings.push({ level: "error", path: `src/visuals/${file}`, message: `${kind} "${id}" is not registered.`, hint: "Add it to defineVisuals() in src/visuals/index.ts." })
        }
      }
    } catch (error) {
      findings.push({ level: "error", path: "src/visuals/index.ts", message: error instanceof Error ? error.message : String(error) })
    }
    for (const [kind, map, define] of [["journey", journeys, "defineJourneys"], ["notebook", notebooks, "defineNotebooks"]] as const) {
      if (!map.size) continue
      const index = path.join(visualsDir, `${kind}s.ts`)
      const listed = ((await import(pathToFileURL(index).href).catch(() => ({}))) as Record<string, Record<string, unknown> | undefined>)[`${kind}s`] ?? {}
      for (const [id, { file }] of map) {
        if (!(id in listed)) findings.push({ level: "error", path: `src/visuals/${file}`, message: `${kind} "${id}" is not registered.`, hint: `Add it to ${define}() in src/visuals/${kind}s.ts.` })
      }
    }
  }

  let last = ""
  for (const f of findings.sort((a, b) => a.path.localeCompare(b.path))) {
    if (f.path !== last) console.log(`\n${bold(f.path)}`)
    last = f.path
    console.log(`  ${f.level === "error" ? red("✗") : yellow("!")} ${f.message}`)
    if (f.hint) console.log(`    ${dim("hint:")} ${f.hint}`)
  }
  const errors = findings.filter((f) => f.level === "error").length
  const warnings = findings.length - errors
  const topics = new Set(pages.map((p) => p.frontmatter.topic).filter(Boolean)).size
  const ok = !errors && !visualsCode && !(strict && warnings)
  console.log(`${findings.length ? "\n" : ""}${ok ? green("✓") : red("✗")} ${pages.length} page(s), ${topics} topic(s): ${errors} error(s), ${warnings} warning(s)`)
  return ok ? 0 : 1
}
