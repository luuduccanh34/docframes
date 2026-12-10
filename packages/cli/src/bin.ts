import { cp, mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { z } from "zod"
import { diagramSchema } from "@docframes/diagram/schema"
import { changesSchema } from "@docframes/flow/changes"
import { flowSchema } from "@docframes/flow/schema"
import { journeySchema } from "@docframes/journey/schema"
import { notebookSchema } from "@docframes/notebook/schema"
import { LOCALES } from "@docframes/i18n"
import { iconNames, kindIcon, lifeIcons, techIcons } from "@docframes/icons/names"
import { motionCatalog } from "@docframes/motion/catalog"
import { NODE_KINDS } from "@docframes/tokens"
import { check } from "./check"
import { camel, pascal } from "./names"
import { journeyFile } from "./journey"
import { notebookFile } from "./notebook"
import { dim, green, red } from "./print"
import { topicFiles } from "./topic"
import { IGNORE, validate } from "./validate"

const USAGE = `docframes <command>

  init <dir>              Create a learning site (inside the framework repo: linked to it)
  guide                   Print the folder with the rules, recipes and schemas for AI agents
  validate [dir]          Validate every *.diagram.ts, *.flow.ts, *.changes.ts, *.journey.ts and *.notebook.ts under dir (default: .)
      --strict            Missing claims and sources fail instead of warn
  check [site]            validate, plus pages: complete topics, known visuals, links, leftover TODO (default: .)
  schema --out <dir>      Write diagram, flow, changes, journey and notebook JSON Schemas
  catalog --out <dir>     Write icons.json and motions.json
  new diagram <id> [dir]  Scaffold <id>.diagram.ts
  new flow <id> <diagram-id> [dir]  Scaffold <id>.flow.ts
  new journey <id> [dir]  Scaffold <id>.journey.ts, a 3D scroll journey
  new notebook <id> [dir] Scaffold <id>.notebook.ts, a whole doc set as a 3D notebook
  new topic <id> [--title "Name"]   Scaffold the six parts of a topic. Run in a site.

  Video (optional: pnpm add @docframes/video). Run in a site; reads src/visuals/index.ts (or --visuals <file>).
  render <flow-id> | --all   Render flows to out/video
      --type mp4|webm|gif  --format landscape|portrait  --locale vi|en  --theme light|dark
      --captions             Also write an .srt next to each video
      --out <dir>
  still <flow-id> --step <n>  PNG of one step (0 = title card). Same options as render.
  studio [--port 4340]       Open Remotion Studio with every flow
`

async function writeJson(dir: string, name: string, data: unknown) {
  await mkdir(dir, { recursive: true })
  const file = path.join(dir, name)
  await writeFile(file, `${JSON.stringify(data, null, 2)}\n`)
  console.log(`wrote ${path.relative(process.cwd(), file)}`)
}

async function schema(out: string) {
  const opts = { io: "input", unrepresentable: "any" } as const
  await writeJson(out, "diagram.schema.json", {
    $id: "docframes/diagram.schema.json",
    title: "Docframes Diagram IR v1",
    ...z.toJSONSchema(diagramSchema, opts),
  })
  await writeJson(out, "flow.schema.json", {
    $id: "docframes/flow.schema.json",
    title: "Docframes Flow v1",
    ...z.toJSONSchema(flowSchema, opts),
  })
  await writeJson(out, "changes.schema.json", {
    $id: "docframes/changes.schema.json",
    title: "Docframes Changes v1",
    ...z.toJSONSchema(changesSchema, opts),
  })
  await writeJson(out, "journey.schema.json", {
    $id: "docframes/journey.schema.json",
    title: "Docframes Journey v1",
    ...z.toJSONSchema(journeySchema, opts),
  })
  await writeJson(out, "notebook.schema.json", {
    $id: "docframes/notebook.schema.json",
    title: "Docframes Notebook v1",
    ...z.toJSONSchema(notebookSchema, opts),
  })
}

async function catalog(out: string) {
  await writeJson(out, "icons.json", {
    note: "Icon names usable in diagram nodes (icon), analogies (icon) and <Analogy icon>. Lucide under the hood.",
    kinds: NODE_KINDS.map((kind) => ({ kind, defaultIcon: kindIcon[kind] })),
    tech: techIcons,
    life: lifeIcons,
    all: iconNames,
  })
  await writeJson(out, "motions.json", {
    note: "The only animations Docframes allows. Ask for them by slug or id. Add new ones to packages/motion/src/catalog.ts first.",
    motions: motionCatalog,
  })
}

async function exists(file: string) {
  return stat(file).then(
    () => true,
    () => false,
  )
}

async function scaffold(kind: string, id: string | undefined, rest: string[]) {
  if (!id || !/^[a-z][a-z0-9-]*$/.test(id)) throw new Error("Give a kebab-case id, e.g. `docframes new diagram task-scheduler`.")
  if (kind === "diagram") {
    const file = path.resolve(rest[0] ?? ".", `${id}.diagram.ts`)
    if (await exists(file)) throw new Error(`${file} already exists`)
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(
      file,
      `import { defineDiagram } from "@docframes/diagram/validate"

export const ${camel(id)}Diagram = defineDiagram({
  schemaVersion: 1,
  id: "${id}",
  title: { vi: "TODO tiêu đề", en: "TODO title" },
  layout: { mode: "auto", direction: "LR" },
  nodes: [
    { id: "client", kind: "client", label: "Client" },
    { id: "service", kind: "service", label: "Service", explanation: { vi: "TODO", en: "TODO" } },
  ],
  edges: [{ from: "client", to: "service", label: "request" }],
})
`,
    )
    console.log(`created ${path.relative(process.cwd(), file)}`)
  } else if (kind === "flow") {
    const diagramId = rest[0]
    if (!diagramId) throw new Error("Give the diagram id: `docframes new flow <id> <diagram-id>`.")
    const file = path.resolve(rest[1] ?? ".", `${id}.flow.ts`)
    if (await exists(file)) throw new Error(`${file} already exists`)
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(
      file,
      `import { defineFlow } from "@docframes/flow/validate"

export const ${camel(id)}Flow = defineFlow({
  schemaVersion: 1,
  id: "${id}",
  title: { vi: "TODO", en: "TODO" },
  diagram: "${diagramId}",
  steps: [
    {
      kind: "problem",
      label: { vi: "Vấn đề", en: "The problem" },
      body: { vi: "TODO", en: "TODO" },
      state: { dim: "rest" },
    },
    {
      kind: "mechanics",
      label: { vi: "Cách hoạt động", en: "How it works" },
      body: { vi: "TODO", en: "TODO" },
      analogy: { icon: "truck", text: { vi: "TODO", en: "TODO" } },
      state: { lit: [] },
    },
    { kind: "recap", label: { vi: "Tóm tắt", en: "Recap" }, body: { vi: "TODO", en: "TODO" } },
  ],
})
`,
    )
    console.log(`created ${path.relative(process.cwd(), file)}`)
  } else if (kind === "journey") {
    const file = path.resolve(rest[0] ?? ".", `${id}.journey.ts`)
    if (await exists(file)) throw new Error(`${file} already exists`)
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, journeyFile(id))
    console.log(`created ${path.relative(process.cwd(), file)}\nFill it in from a sheet (ai/recipes/journey.md), then add ${camel(id)}Journey to src/visuals/journeys.ts.`)
  } else if (kind === "notebook") {
    const file = path.resolve(rest[0] ?? ".", `${id}.notebook.ts`)
    if (await exists(file)) throw new Error(`${file} already exists`)
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, notebookFile(id))
    console.log(`created ${path.relative(process.cwd(), file)}\nFill it in from a sheet (ai/recipes/notebook.md), then add ${camel(id)}Notebook to src/visuals/notebooks.ts.`)
  } else if (kind === "topic") {
    await scaffoldTopic(id, flag(rest, "--title") ?? pascal(id))
  } else {
    throw new Error(`Unknown kind "${kind}". Use topic, notebook, journey, diagram or flow.`)
  }
}

async function scaffoldTopic(id: string, title: string) {
  const metaFile = path.resolve("content/meta.json")
  if (!(await exists(metaFile))) throw new Error("content/meta.json not found. Run this in a Docframes site.")
  const files = topicFiles(id, title)
  for (const file of Object.keys(files)) if (await exists(path.resolve(file))) throw new Error(`${file} already exists`)
  for (const [file, text] of Object.entries(files)) {
    await mkdir(path.dirname(path.resolve(file)), { recursive: true })
    await writeFile(path.resolve(file), text)
    console.log(`created ${file}`)
  }
  const meta = JSON.parse(await readFile(metaFile, "utf8")) as { sections: { id: string; title: unknown }[] }
  if (!meta.sections.some((s) => s.id === id)) {
    meta.sections.push({ id, title })
    await writeFile(metaFile, `${JSON.stringify(meta, null, 2)}\n`)
    console.log("updated content/meta.json")
  }
  console.log(`
Register the visuals in src/visuals/index.ts:

  import { ${camel(id)}System } from "./${id}/system.diagram"
  import { ${camel(id)}Flow } from "./${id}/main.flow"
  import { ${camel(id)}Versions } from "./${id}/versions.changes"

  defineVisuals({ diagrams: [${camel(id)}System], flows: [${camel(id)}Flow], changes: [${camel(id)}Versions] })

Then fill in every TODO and run \`docframes check\`.`)
}

/** This package: packages/cli in the repo, node_modules/@docframes/cli once installed. */
const PACKAGE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const REPO = path.resolve(PACKAGE, "../..")
/** True inside the framework repo, where the starter and the guide live outside this package. */
const inRepo = () => exists(path.join(REPO, "templates/learning-site"))
const guideDir = async () => ((await inRepo()) ? path.join(REPO, "ai") : path.join(PACKAGE, "ai"))

async function init(target: string | undefined) {
  if (!target) throw new Error("Usage: docframes init <dir>")
  const dest = path.resolve(target)
  if (await exists(dest)) throw new Error(`${dest} already exists. Pick a new directory.`)
  const local = await inRepo()
  const template = local ? path.join(REPO, "templates/learning-site") : path.join(PACKAGE, "template")
  // compared below the template: an installed package itself lives in node_modules
  await cp(template, dest, {
    recursive: true,
    filter: (src) => !path.relative(template, src).split(path.sep).some((part) => IGNORE.has(part)) && !src.endsWith(".tsbuildinfo"),
  })
  if (await exists(path.join(dest, "gitignore"))) await rename(path.join(dest, "gitignore"), path.join(dest, ".gitignore"))

  // workspace:* only works inside the repo. From npm: this CLI's own version, as all packages are released together.
  const { version: own } = JSON.parse(await readFile(path.join(PACKAGE, "package.json"), "utf8")) as { version: string }
  const pkgFile = path.join(dest, "package.json")
  const pkg = JSON.parse(await readFile(pkgFile, "utf8")) as { name: string; version: string; description: string; dependencies: Record<string, string> }
  pkg.name = path.basename(dest)
  pkg.description = "A learning site built on Docframes."
  for (const [name, version] of Object.entries(pkg.dependencies)) {
    if (!version.startsWith("workspace:")) continue
    pkg.dependencies[name] = local ? `link:${path.relative(dest, path.join(REPO, "packages", name.replace("@docframes/", "")))}` : `^${own}`
  }
  await writeFile(pkgFile, JSON.stringify(pkg, null, 2) + "\n")

  // Tailwind must scan the Docframes packages for class names.
  const css = path.join(dest, "src/app/globals.css")
  const packages = local ? path.relative(path.join(dest, "src/app"), path.join(REPO, "packages")) : "../../node_modules/@docframes"
  await writeFile(css, (await readFile(css, "utf8")).replace(/@source "[^"]*";/, `@source "${packages}";`))

  console.log(green(`✓ Created ${dest}`))
  console.log(dim(`  cd ${path.relative(process.cwd(), dest) || "."} && pnpm install && pnpm dev`))
}

function flag(args: string[], name: string) {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : undefined
}

function choice<T extends string>(args: string[], name: string, allowed: readonly T[]): T {
  const value = flag(args, name) ?? allowed[0]!
  if (!allowed.includes(value as T)) throw new Error(`${name} must be one of: ${allowed.join(", ")}. Got "${value}".`)
  return value as T
}

/** Video is optional: Remotion has its own license, so a site installs it only when it wants videos. */
async function loadVideo() {
  try {
    return await import("@docframes/video/node")
  } catch (error) {
    const missing = (error as { code?: string }).code === "ERR_MODULE_NOT_FOUND" && String(error).includes("@docframes/video")
    if (!missing) throw error
    throw new Error("Videos need an optional package. Install it in this site: pnpm add @docframes/video\nIt uses Remotion, which is free for individuals and companies of up to 3 people: https://www.remotion.dev/docs/license")
  }
}

/** `docframes render` and `docframes still`. */
async function video(command: "render" | "still", args: string[]) {
  const { openProject, bundleProject, renderVideo, renderStep } = await loadVideo()
  const project = await openProject(flag(args, "--visuals") ?? "src/visuals/index.ts")
  const known = Object.keys(project.visuals.flows)
  const id = args[0]?.startsWith("--") ? undefined : args[0]
  const all = command === "render" && args.includes("--all")
  if (id && !known.includes(id)) throw new Error(`Unknown flow "${id}". Known flows: ${known.join(", ")}.`)
  if (!id && !all) throw new Error(`Which flow? Known flows: ${known.join(", ")}.${command === "render" ? " Or use --all." : ""}`)

  const locale = choice(args, "--locale", LOCALES)
  const theme = choice(args, "--theme", ["light", "dark"])
  const format = choice(args, "--format", ["landscape", "portrait"])
  const type = choice(args, "--type", ["mp4", "webm", "gif"])
  const step = Number(flag(args, "--step") ?? Number.NaN)
  if (command === "still" && !Number.isInteger(step)) throw new Error("Usage: docframes still <flow-id> --step <n>")
  const out = path.resolve(flag(args, "--out") ?? "out/video")
  await mkdir(out, { recursive: true })

  console.log(dim("Bundling…"))
  const bundled = await bundleProject(project)
  try {
    for (const flow of id ? [id] : known) {
      const target = { flow, locale, theme, format }
      const name = `${flow}-${format}-${locale}-${theme}`
      const file = path.join(out, command === "still" ? `${name}-step${step}.png` : `${name}.${type}`)
      if (command === "still") await renderStep(project, bundled, target, { step, out: file })
      else {
        let shown = 0
        await renderVideo(project, bundled, target, {
          type,
          out: file,
          captions: args.includes("--captions"),
          onProgress: (fraction) => {
            const tenth = Math.floor(fraction * 10)
            if (tenth > shown) console.log(dim(`  ${flow} ${tenth * 10}%`))
            shown = Math.max(shown, tenth)
          },
        })
      }
      console.log(`${green("✓")} ${path.relative(process.cwd(), file)}`)
    }
  } finally {
    await rm(bundled, { recursive: true, force: true })
  }
}

async function main(argv: string[]) {
  const [command, ...args] = argv
  switch (command) {
    case "init":
      await init(args[0])
      return 0
    case "guide":
      console.log(await guideDir())
      return 0
    case "validate":
      return validate(args.find((a) => !a.startsWith("--")) ?? ".", args.includes("--strict"))
    case "check":
      return check(args.find((a) => !a.startsWith("--")) ?? ".", args.includes("--strict"))
    case "schema":
      await schema(flag(args, "--out") ?? "ai/json-schema")
      return 0
    case "catalog":
      await catalog(flag(args, "--out") ?? "ai/catalog")
      return 0
    case "new":
      await scaffold(args[0] ?? "", args[1], args.slice(2))
      return 0
    case "render":
    case "still":
      await video(command, args)
      return 0
    case "studio": {
      const { openProject, openStudio } = await loadVideo()
      const project = await openProject(flag(args, "--visuals") ?? "src/visuals/index.ts")
      return openStudio(project, Number(flag(args, "--port") ?? 4340))
    }
    default:
      console.log(USAGE)
      return command ? 1 : 0
  }
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(red(error instanceof Error ? error.message : String(error)))
    process.exit(1)
  },
)
