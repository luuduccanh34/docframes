#!/usr/bin/env node
// pnpm release:version 0.2.0   write one version into every published package
import { readdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const version = process.argv[2]
if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version ?? "")) {
  console.error("Usage: pnpm release:version <major.minor.patch>")
  process.exit(1)
}
const packages = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../packages")
for (const name of await readdir(packages)) {
  const file = path.join(packages, name, "package.json")
  const text = await readFile(file, "utf8").catch(() => null)
  if (text) await writeFile(file, text.replace(/"version": "[^"]*"/, `"version": "${version}"`))
}
console.log(`✓ every package is ${version}. Run pnpm install to update the lockfile.`)
