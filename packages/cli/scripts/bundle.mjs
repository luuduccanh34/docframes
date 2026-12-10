#!/usr/bin/env node
// Runs before `pnpm pack` / `pnpm publish`: puts the AI guide, the example data files and the starter
// site inside the package, because an installed CLI cannot reach the rest of the repo.
//   node scripts/bundle.mjs           write ai/ and template/ next to this package's src/
//   node scripts/bundle.mjs --clean   remove them again (after packing)
import { cp, readdir, readFile, rename, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const pkg = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const repo = path.resolve(pkg, "../..")
const ai = path.join(pkg, "ai")
const template = path.join(pkg, "template")

await rm(ai, { recursive: true, force: true })
await rm(template, { recursive: true, force: true })
if (process.argv.includes("--clean")) process.exit(0)

const SKIP = new Set(["node_modules", ".next", ".turbo", "out", "dist", "next-env.d.ts", ".DS_Store"])
const filter = (src) => !SKIP.has(path.basename(src)) && !src.endsWith(".tsbuildinfo")

await cp(path.join(repo, "templates/learning-site"), template, { recursive: true, filter })
// npm drops files named .gitignore; `docframes init` gives it its name back
await rename(path.join(template, ".gitignore"), path.join(template, "gitignore"))

await cp(path.join(repo, "ai"), ai, { recursive: true, filter })
const docs = path.join(repo, "apps/docs")
for (const topic of ["spark", "kafka"]) await cp(path.join(docs, "src/visuals", topic), path.join(ai, "examples/visuals", topic), { recursive: true, filter })
for (const locale of ["vi", "en"]) await cp(path.join(docs, "content", locale, "spark"), path.join(ai, "examples/content", locale, "spark"), { recursive: true, filter })
await cp(path.join(docs, "src/components/video.tsx"), path.join(ai, "examples/components/video.tsx"))

// The guide names the examples by their place in the repo.
for (const entry of await readdir(ai, { recursive: true })) {
  if (!/\.(md|txt|json)$/.test(entry)) continue
  const file = path.join(ai, entry)
  const text = await readFile(file, "utf8")
  const next = text.replaceAll("apps/docs/src/visuals/", "ai/examples/visuals/").replaceAll("apps/docs/content/", "ai/examples/content/").replaceAll("apps/docs/src/components/", "ai/examples/components/")
  if (next !== text) await writeFile(file, next)
}
