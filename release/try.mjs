#!/usr/bin/env node
// pnpm release:try [--keep]
// Packs every package the way npm gets it, creates a site with the packed CLI in an empty folder far from
// this repo, then checks, typechecks and builds that site. Nothing is published.
import { execFileSync } from "node:child_process"
import { mkdtemp, readdir, readFile, realpath, rm, writeFile } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const work = await realpath(await mkdtemp(path.join(os.tmpdir(), "docframes-try-")))
const run = (cwd, ...args) => {
  console.log(`\n$ ${args.join(" ")}`)
  execFileSync("corepack", args, { cwd, stdio: "inherit", env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" } })
}
try {
  for (const name of await readdir(path.join(repo, "packages"))) run(path.join(repo, "packages", name), "pnpm", "pack", "--pack-destination", work)
  const overrides = {}
  for (const file of (await readdir(work)).filter((f) => f.endsWith(".tgz"))) {
    const name = /^docframes-(.+)-\d+\.\d+\.\d+/.exec(file)[1]
    overrides[`@docframes/${name}`] = `file:${path.join(work, file)}`
  }
  const write = (file, data) => writeFile(file, JSON.stringify(data, null, 2))

  // what `pnpm dlx @docframes/cli init site` does, with files instead of the npm registry
  await write(path.join(work, "package.json"), { name: "try", private: true, packageManager: "pnpm@10.18.0", dependencies: { "@docframes/cli": overrides["@docframes/cli"] }, pnpm: { overrides } })
  run(work, "pnpm", "install", "--prefer-offline", "--ignore-workspace")
  run(work, "pnpm", "exec", "docframes", "init", "site")

  const site = path.join(work, "site")
  const pkg = JSON.parse(await readFile(path.join(site, "package.json"), "utf8"))
  await write(path.join(site, "package.json"), { ...pkg, pnpm: { overrides } })
  run(site, "pnpm", "install", "--prefer-offline", "--ignore-workspace")
  if ((await readdir(path.join(site, "node_modules/.pnpm"))).some((d) => d.includes("remotion"))) throw new Error("Remotion was installed. It must stay optional.")
  run(site, "pnpm", "docframes", "guide")
  run(site, "pnpm", "docframes", "check", "--strict")
  run(site, "pnpm", "build")
  run(site, "pnpm", "typecheck")
  console.log(`\n✓ the packed packages work in a new site${process.argv.includes("--keep") ? `: ${site}` : ""}`)
} finally {
  if (!process.argv.includes("--keep")) await rm(work, { recursive: true, force: true })
}
