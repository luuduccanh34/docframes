import { spawn } from "node:child_process"
import { mkdir, readdir, stat, writeFile } from "node:fs/promises"
import { createRequire } from "node:module"
import os from "node:os"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { bundle } from "@remotion/bundler"
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer"
import type { Visuals } from "@docframes/flow/validate"
import type { Locale } from "@docframes/i18n"
import { buildSrt, buildTimeline, compositionId, stillFrame, type VideoFormat } from "./timeline"

const require = createRequire(import.meta.url)

/** Rendering side of @docframes/video (Node only). Used by `docframes render`, `docframes still` and `docframes studio`. */

export const CODECS = { mp4: "h264", webm: "vp9", gif: "gif" } as const
export type VideoType = keyof typeof CODECS

export type RenderTarget = {
  flow: string
  locale: Locale
  theme: "light" | "dark"
  format: VideoFormat
}

export type Project = {
  visuals: Visuals
  /** Generated Remotion project: entry file, tsconfig, package.json. */
  root: string
  entry: string
}

/**
 * Load the site's visuals and generate a tiny Remotion project in its node_modules/.cache.
 * It needs its own tsconfig: Remotion compiles with the one at its root, and Next's ("jsx": "preserve") breaks it.
 */
export async function openProject(visualsFile: string, root = process.cwd()): Promise<Project> {
  const file = path.resolve(root, visualsFile)
  if (!(await stat(file).catch(() => null))) {
    throw new Error(`${file} not found. Run this in a Docframes site, or pass --visuals <file that exports visuals>.`)
  }
  const { visuals } = (await import(pathToFileURL(file).href)) as { visuals?: Visuals }
  if (!visuals?.flows) throw new Error(`${file} must export \`visuals\` (the result of defineVisuals).`)

  const project = path.join(root, "node_modules/.cache/docframes-video")
  const entry = path.join(project, "index.ts")
  const register = fileURLToPath(new URL("./register.tsx", import.meta.url))
  await mkdir(project, { recursive: true })
  await writeFile(path.join(project, "package.json"), JSON.stringify({ name: "docframes-video", private: true }))
  await writeFile(path.join(project, "tsconfig.json"), JSON.stringify({ compilerOptions: { jsx: "react-jsx" } }))
  // The Studio names assets by their path, which breaks for fonts outside the project. Use hashes, like a render does.
  await writeFile(
    path.join(project, "remotion.config.ts"),
    [
      // Keep the package name: the CLI resolves it from itself. A file path would be bundled as a second, unused Config.
      'import { Config } from "@remotion/cli/config"',
      "Config.overrideWebpackConfig((c) => ({ ...c, output: { ...c.output, assetModuleFilename: '[hash][ext]' } }))",
      "",
    ].join("\n"),
  )
  await writeFile(
    entry,
    [
      `import { registerRoot, videoRoot } from ${JSON.stringify(register)}`,
      `import { visuals } from ${JSON.stringify(file)}`,
      "registerRoot(videoRoot(visuals))",
      "",
    ].join("\n"),
  )
  return { visuals, root: project, entry }
}

export function bundleProject(project: Project) {
  return bundle({ entryPoint: project.entry, rootDir: project.root, onProgress: () => undefined })
}

/**
 * Use a headless Chromium that is already on the machine (DOCFRAMES_BROWSER, or one installed by Playwright).
 * Returns undefined when there is none; Remotion then downloads its own (about 100 MB, once).
 */
export async function findBrowser(): Promise<string | undefined> {
  if (process.env.DOCFRAMES_BROWSER) return process.env.DOCFRAMES_BROWSER
  const caches = [path.join(os.homedir(), "Library/Caches/ms-playwright"), path.join(os.homedir(), ".cache/ms-playwright")]
  for (const cache of caches) {
    const builds = (await readdir(cache).catch(() => [])).filter((d) => d.startsWith("chromium_headless_shell-"))
    for (const build of builds.sort().reverse()) {
      for (const dir of await readdir(path.join(cache, build)).catch(() => [])) {
        for (const name of ["chrome-headless-shell", "headless_shell"]) {
          const file = path.join(cache, build, dir, name)
          if (await stat(file).catch(() => null)) return file
        }
      }
    }
  }
  return undefined
}

async function select(serveUrl: string, target: RenderTarget, browserExecutable: string | undefined) {
  const inputProps = { locale: target.locale, theme: target.theme }
  const composition = await selectComposition({
    serveUrl,
    id: compositionId(target.flow, target.format),
    inputProps,
    browserExecutable,
  })
  return { composition, inputProps, serveUrl, browserExecutable }
}

// No licenseKey is passed anywhere: without one, Remotion sends no telemetry.

export async function renderVideo(
  project: Project,
  serveUrl: string,
  target: RenderTarget,
  options: { type: VideoType; out: string; captions: boolean; onProgress?: (fraction: number) => void },
) {
  const gif = options.type === "gif"
  await renderMedia({
    ...(await select(serveUrl, target, await findBrowser())),
    codec: CODECS[options.type],
    outputLocation: options.out,
    muted: true,
    colorSpace: "bt709",
    // Designed at 1280x720: 1.5x gives Full HD. GIFs stay small: half the frames, 0.75x.
    scale: gif ? 0.75 : 1.5,
    everyNthFrame: gif ? 2 : 1,
    onProgress: ({ progress }) => options.onProgress?.(progress),
  })
  if (!options.captions) return
  const flow = project.visuals.flows[target.flow]!
  await writeFile(options.out.replace(/\.\w+$/, ".srt"), buildSrt(flow, target.locale))
}

/** PNG of one step (1-based; 0 is the title card), at the moment everything in it is visible. */
export async function renderStep(project: Project, serveUrl: string, target: RenderTarget, options: { step: number; out: string }) {
  const frame = stillFrame(buildTimeline(project.visuals.flows[target.flow]!, target.locale), options.step)
  await renderStill({ ...(await select(serveUrl, target, await findBrowser())), output: options.out, frame, scale: 1.5 })
}

/** Remotion Studio: scrub, inspect and tweak every flow of the site. Resolves when the Studio exits. */
export function openStudio(project: Project, port: number): Promise<number> {
  const cli = path.join(path.dirname(require.resolve("@remotion/cli/package.json")), "remotion-cli.js")
  const child = spawn(process.execPath, [cli, "studio", project.entry, `--port=${port}`], { cwd: project.root, stdio: "inherit" })
  for (const signal of ["SIGINT", "SIGTERM"] as const) process.once(signal, () => child.kill(signal))
  return new Promise((resolve, reject) => {
    child.on("error", reject)
    child.on("exit", (code) => resolve(code ?? 0))
  })
}
