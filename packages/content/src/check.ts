import { PARTS, type Frontmatter, type Part } from "./page"

/** Checks on a whole site that no single file can do: complete topics, known visuals, working links. */

export type SitePage = { file: string; slug: string; frontmatter: Frontmatter; body: string }
export type SiteVisuals = {
  diagrams: string[]
  changes: string[]
  /** 3D journeys. */
  journeys?: string[]
  /** 3D notebooks. */
  notebooks?: string[]
  /** Flow id → how many of its steps carry data, and whether it has an everyday view. */
  flows: Record<string, { dataSteps: number; everyday: boolean }>
  /** Whether the site turned on <FlowVideo> (optional package @docframes/video). Left out: not checked. */
  video?: boolean
}
export type Finding = { level: "error" | "warning"; path: string; message: string; hint?: string }

type Need = { any: string[]; hint: string }

/** What each part must show. Text alone is not enough for a visual learner. */
export const PART_NEEDS: Record<Part, Need[]> = {
  what: [
    { any: ["Glance"], hint: "Open with <Glance is does where notFor />." },
    { any: ["Diagram"], hint: "Show where the technology sits in the bigger picture with <Diagram>." },
  ],
  problem: [{ any: ["Analogy"], hint: "State the same problem from everyday life with <Analogy>." }],
  "system-flow": [{ any: ["Diagram", "StepPlayer"], hint: "Show the components and how they cooperate with <Diagram> or <StepPlayer>." }],
  "data-flow": [{ any: ["Journey", "StepPlayer", "DataTrace"], hint: "Follow real rows through the system with <Journey>, <StepPlayer> or <DataTrace>." }],
  example: [{ any: ["StepPlayer", "Analogy"], hint: 'Replay the flow in everyday terms: <StepPlayer id="…" view="everyday" />.' }],
  versions: [
    { any: ["Versions"], hint: "Show which problem each release solved with <Versions>." },
    { any: ["Compare"], hint: "Compare with similar technologies using <Compare>." },
  ],
}

/** Body without code, so examples in documentation are not mistaken for real use. */
export function stripCode(body: string): string {
  return body
    .replace(/^([ \t]*)(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\2[ \t]*$/gm, "")
    .replace(/`[^`\n]+`/g, "")
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
}

/** Component tags in an MDX body: name and raw attributes. Attributes may hold nested {…} and ">" in strings. */
function tagsOf(body: string): { name: string; attrs: string }[] {
  const text = stripCode(body)
  return [...text.matchAll(/<([A-Z]\w*)(?=[\s/>])/g)].map((match) => {
    const start = match.index + match[0].length
    let end = start
    let depth = 0
    let quote = ""
    for (; end < text.length; end++) {
      const c = text[end]!
      if (quote) {
        if (c === quote) quote = ""
      } else if (c === '"' || (depth && (c === "'" || c === "`"))) quote = c
      else if (c === "{") depth++
      else if (c === "}") depth--
      else if (c === ">" && !depth) break
    }
    return { name: match[1]!, attrs: text.slice(start, end) }
  })
}
const attr = (attrs: string, name: string) => new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(attrs)?.[1]

export function checkSite(pages: SitePage[], visuals: SiteVisuals, locales: readonly string[]): Finding[] {
  const findings: Finding[] = []
  const slugs = new Set(pages.map((p) => p.slug))
  const kinds: Record<string, { what: string; ids: string[] }> = {
    Diagram: { what: "diagram", ids: visuals.diagrams },
    StepPlayer: { what: "flow", ids: Object.keys(visuals.flows) },
    FlowVideo: { what: "flow", ids: Object.keys(visuals.flows) },
    DataTrace: { what: "flow", ids: Object.keys(visuals.flows) },
    Versions: { what: "changes", ids: visuals.changes },
    Journey: { what: "journey", ids: visuals.journeys ?? [] },
    Notebook: { what: "notebook", ids: visuals.notebooks ?? [] },
  }

  for (const page of pages) {
    const add = (level: Finding["level"], message: string, hint?: string) => findings.push({ level, path: page.file, message, hint })
    const tags = tagsOf(page.body)
    const text = stripCode(page.body)

    for (const { name, attrs } of tags) {
      const kind = kinds[name]
      const id = kind && attr(attrs, "id")
      if (kind && id !== undefined && !kind.ids.includes(id)) {
        add("error", `<${name} id="${id}"> points to an unknown ${kind.what}.`, `Register it in src/visuals/${name === "Journey" ? "journeys" : name === "Notebook" ? "notebooks" : "index"}.ts. Known: ${kind.ids.join(", ") || "none"}.`)
      }
      if (name === "FlowVideo" && visuals.video === false) {
        add("error", "<FlowVideo> is used, but this site has not turned on videos.", "Run pnpm add @docframes/video and add FlowVideo in src/components/mdx-site.tsx (docs: visuals/video), or use <StepPlayer>.")
      }
      const level = name === "Claim" ? attr(attrs, "level") : undefined
      if ((level === "measured" || level === "release-notes") && !/(?:^|\s)source=/.test(attrs)) {
        add("warning", `<Claim level="${level}"> has no source.`, 'Add source="…" and href="…" if it is a web page. Never invent one.')
      }
    }
    for (const match of text.matchAll(/\]\(\/(\w+)\/?([^)#\s]*)(?:#[^)]*)?\)/g)) {
      const to = match[2]!.replace(/\/$/, "")
      const opens = /^journey\/(.+)$/.exec(to)
      if (locales.includes(match[1]!) && !slugs.has(to) && !(opens && visuals.journeys?.includes(opens[1]!))) add("error", `Broken link: /${match[1]}/${match[2]}`, "Link to an existing page slug, or to /<locale>/journey/<id>.")
    }
    for (const field of ["prerequisites", "related"] as const) {
      for (const slug of page.frontmatter[field]) {
        if (!slugs.has(slug)) add("error", `${field} lists "${slug}", which is not a page.`, "Use the page's slug, for example spark/what.")
      }
    }
    if (/\bTODO\b/.test(text) || /\bTODO\b/.test(`${page.frontmatter.title} ${page.frontmatter.description ?? ""}`)) {
      add("error", "Page still contains TODO.", "Write the content, or ask for the missing facts. Don't fill the gap with a guess.")
    }

    const part = page.frontmatter.part
    if (!part) continue
    for (const need of PART_NEEDS[part]) {
      if (!tags.some((t) => need.any.includes(t.name))) add("error", `Part "${part}" has no ${need.any.map((c) => `<${c}>`).join(" or ")}.`, need.hint)
    }
    const used = tags.filter((t) => t.name === "StepPlayer" || t.name === "DataTrace").map((t) => visuals.flows[attr(t.attrs, "id") ?? ""])
    const known = used.filter((f) => f !== undefined)
    if (part === "data-flow" && known.length && !known.some((f) => f.dataSteps >= 2)) {
      add("error", "The data flow shows no rows: its flow needs at least 2 steps with data.", "Add step.data with the rows before and after each component.")
    }
    if (part === "example" && known.length && !known.some((f) => f.everyday)) {
      add("warning", "The example's flow has no everyday view.", "Add flow.everyday and step.everyday, then use view=\"everyday\".")
    }
  }

  const topics = new Map<string, SitePage[]>()
  for (const page of pages) {
    const { topic } = page.frontmatter
    if (topic) topics.set(topic, [...(topics.get(topic) ?? []), page])
  }
  for (const [topic, members] of topics) {
    for (const part of PARTS) {
      const found = [...new Set(members.filter((p) => p.frontmatter.part === part).map((p) => p.slug))]
      if (!found.length) findings.push({ level: "error", path: `topic "${topic}"`, message: `Missing part "${part}".`, hint: `Create a page with topic: ${topic} and part: ${part}.` })
      if (found.length > 1) findings.push({ level: "error", path: `topic "${topic}"`, message: `Part "${part}" has ${found.length} pages: ${found.join(", ")}.`, hint: "Keep one; give the others no part and link them as related." })
    }
  }
  return findings
}
