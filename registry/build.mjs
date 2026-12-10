#!/usr/bin/env node
// Builds the shadcn-format registry (registry/r/*.json) from apps/docs, and syncs the same
// files into templates/learning-site so the starter never drifts from the reference site.
//   node registry/build.mjs          build + sync
//   node registry/build.mjs --check  fail if the template is out of sync (for CI)
import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const source = path.join(root, "apps/docs")
const template = path.join(root, "templates/learning-site")
const out = path.join(root, "registry/r")
const check = process.argv.includes("--check")

const registry = JSON.parse(await readFile(path.join(root, "registry/registry.json"), "utf8"))
const stale = []

await mkdir(out, { recursive: true })
for (const item of registry.items) {
  const files = []
  for (const file of item.files) {
    const content = await readFile(path.join(source, file.path), "utf8")
    files.push({ ...file, target: file.path, content })

    if (item.meta?.optional) continue // built for `shadcn add`, not part of the starter
    const dest = path.join(template, file.path)
    const current = await readFile(dest, "utf8").catch(() => null)
    if (current === content) continue
    if (check) stale.push(file.path)
    else {
      await mkdir(path.dirname(dest), { recursive: true })
      await writeFile(dest, content)
    }
  }
  if (!check) {
    const built = { $schema: "https://ui.shadcn.com/schema/registry-item.json", ...item, files }
    await writeFile(path.join(out, `${item.name}.json`), JSON.stringify(built, null, 2) + "\n")
  }
}

if (check && stale.length) {
  console.error(`templates/learning-site is out of sync with apps/docs:\n  ${stale.join("\n  ")}\nRun pnpm registry:build.`)
  process.exit(1)
}
console.log(check ? "✓ template in sync" : `✓ ${registry.items.length} registry item(s) → registry/r, template synced`)
