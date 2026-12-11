import * as runtime from "react/jsx-runtime"
import { evaluate } from "@mdx-js/mdx"
import { describe, expect, it } from "vitest"
import { checkSite, type SitePage, type SiteVisuals } from "./check"
import { keepIndent, PARTS, parsePage, type Part } from "./page"

const visuals: SiteVisuals = { diagrams: ["sys"], changes: ["vers"], flows: { job: { dataSteps: 3, everyday: true }, plain: { dataSteps: 0, everyday: false } } }
const good: Record<Part, string> = {
  what: '<Glance is="a > b" />\n<Diagram id="sys" />',
  problem: "<Analogy icon=\"truck\">x</Analogy>",
  "system-flow": '<Diagram id="sys" />',
  "data-flow": '<StepPlayer id="job" />',
  example: '<StepPlayer id="job" view="everyday" />',
  versions: '<Versions id="vers" />\n<Compare rows={[{ a: 1 }]} />',
}
const page = (part: Part, body = good[part], extra = {}): SitePage => ({
  file: `vi/t/${part}.mdx`,
  slug: `t/${part}`,
  body,
  frontmatter: { title: part, section: "t", order: 1, prerequisites: [], related: [], draft: false, topic: "t", part, ...extra },
})
const check = (pages: SitePage[]) => checkSite(pages, visuals, ["vi", "en"])
const withPart = (part: Part, body: string) => check(PARTS.map((p) => (p === part ? page(p, body) : page(p))))

describe("checkSite", () => {
  it("accepts a complete topic", () => {
    expect(check(PARTS.map((p) => page(p)))).toEqual([])
  })
  it("reports missing parts and missing components", () => {
    expect(check([page("what")]).map((f) => f.message)).toContain('Missing part "versions".')
    expect(withPart("versions", '<Versions id="vers" />').map((f) => f.message)).toEqual(['Part "versions" has no <Compare>.'])
  })
  it("needs rows in the data flow", () => {
    expect(withPart("data-flow", '<StepPlayer id="plain" />')[0]!.message).toContain("no rows")
  })
  it("finds unknown visuals, broken links and TODO, but not inside code", () => {
    const body = `${good.problem}\n<Diagram id="nope" />\n[x](/vi/t/gone#a) [ok](/vi/t/what)\nTODO`
    expect(withPart("problem", body)).toHaveLength(3)
    expect(withPart("problem", `${good.problem}\n\`\`\`mdx\n<Diagram id="nope" />\nTODO\n\`\`\`\nand \`TODO\``)).toEqual([])
  })
  it("refuses a video when the site has not turned videos on", () => {
    const pages = PARTS.map((p) => (p === "problem" ? page(p, `${good.problem}\n<FlowVideo id="job" />`) : page(p)))
    expect(checkSite(pages, { ...visuals, video: false }, ["vi", "en"]).map((f) => f.message)).toEqual(["<FlowVideo> is used, but this site has not turned on videos."])
    expect(checkSite(pages, { ...visuals, video: true }, ["vi", "en"])).toEqual([])
  })
  it("warns about a measured claim without a source", () => {
    const result = withPart("problem", `${good.problem}\n<Claim level="measured">5 s</Claim>`)
    expect(result).toHaveLength(1)
    expect(result[0]!.level).toBe("warning")
  })
})

describe("parsePage", () => {
  it("explains broken YAML instead of crashing", () => {
    const result = parsePage("---\ntitle: From 3.0: what changed: a lot\nsection: s\n---\n")
    expect(result.ok).toBe(false)
    expect(!result.ok && result.problems[0]!.message).toContain("quotes")
  })
  it("wants topic and part together", () => {
    expect(parsePage("---\ntitle: A\nsection: s\ntopic: t\n---\n").ok).toBe(false)
    expect(parsePage("---\ntitle: A\nsection: s\ntopic: t\npart: what\n---\n").ok).toBe(true)
  })
})

describe("code in MDX", () => {
  it("keeps the indentation of code given as a prop", async () => {
    const code = "def f():\n  a = 1\n    b = 2\n c\n\nend"
    const seen: string[] = []
    const { default: Content } = await evaluate(keepIndent(`<CodeBlock code={\`${code}\`} />\n\n\`\`\`py\n  x={\`1\n  2\`}\n\`\`\`\n`), runtime)
    const walk = (node: unknown): void => {
      if (Array.isArray(node)) return node.forEach(walk)
      const props = (node as { props?: { code?: string; children?: unknown } } | null)?.props
      if (typeof props?.code === "string") seen.push(props.code)
      if (typeof props?.children === "string") seen.push(props.children)
      else if (props?.children) walk(props.children)
    }
    walk(Content({ components: { CodeBlock: () => null } }))
    expect(seen[0]).toBe(code)
    expect(seen).toContain("  x={`1\n  2`}\n")
  })
})

describe("links to a journey", () => {
  const links = (href: string) => {
    const pages = PARTS.map((part) => page(part, part === "what" ? `${good.what}\n[flow](${href})` : good[part]))
    return checkSite(pages, { ...visuals, journeys: ["ride"] } as SiteVisuals, ["vi"]).filter((found) => JSON.stringify(found).includes(href))
  }
  it("accepts a journey that exists and refuses one that does not", () => {
    expect(links("/vi/journey/ride")).toEqual([])
    expect(links("/vi/journey/none")).toHaveLength(1)
  })
})
