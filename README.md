# Docframes

A library of original **document design frames** that AI agents can fill. An agent picks a frame, writes one data file, and gets a finished page: a 3D notebook that opens a doc set, a scroll journey that follows one piece of data, step-by-step flows, clickable architecture diagrams and everyday analogies.

Agents start at [ai/AGENTS.md](ai/AGENTS.md). It is also the shared UI of the knowledge-hub learning repos (spark, ai-platform, …).

Next.js 15 · TypeScript strict · Tailwind v4 · shadcn/ui · Lucide · Motion · React Flow · Remotion · Shiki · MDX (vi/en)

## Quick start

Needs Node ≥ 22 and pnpm 10 (`corepack enable`).

```bash
pnpm install
pnpm dev                 # docs + reference site at http://localhost:4300
```

Create a learning site in another repo:

```bash
pnpm dlx @docframes/cli init site                       # from npm, once released
node packages/cli/bin/docframes.mjs init ../spark/site  # from this clone, linked to it
```

## Layout

| Path | What | How repos use it |
|---|---|---|
| `packages/tokens` | Colors (light/dark), type scale, radius, motion durations, node-kind colors | import |
| `packages/i18n` | vi/en locales, `Localized` strings, UI dictionary | import |
| `packages/motion` | Named motion catalog (M01–M15) + `MotionProvider` (reduced motion) | import |
| `packages/icons` | Lucide subset: tech icons, everyday "life" icons, node-kind defaults | import |
| `packages/ui` | shadcn/ui primitives restyled with tokens | import |
| `packages/diagram` | Diagram IR (zod) + validator with repair hints + React Flow renderer | import |
| `packages/flow` | Flow (lesson) schema + `StepPlayer` + progress | import |
| `packages/notebook` | 3D notebook that opens a doc set ("khung số 2"): schema, checks, book, story, drawing, figures. One data file per book | import |
| `packages/journey` | 3D scroll journeys ("khung flow số 1"): schema, truth checks, scene and page. One data file per flow | import |
| `packages/video` | Flows as videos with Remotion: `FlowVideo` player, MP4/WebM/GIF/PNG/SRT export, Studio | optional |
| `packages/learn` | Callout, Analogy, Compare, Expandable, CodeBlock, Quiz, Term, Steps, Claim | import |
| `packages/content` | MDX pages, nav, related topics, search index | import |
| `packages/cli` | `docframes init / validate / check / schema / catalog / new (topic, notebook, journey, diagram, flow) / render / still / studio` | dev dependency |
| `registry/` | shadcn registry: site shell and routes (copy-in, editable per site) | `npx shadcn add` |
| `templates/learning-site` | Starter site, synced from `apps/docs` | `docframes init` |
| `apps/docs` | Framework docs and reference implementation (Spark example) | — |
| `ai/` | Rules, skill, schemas, catalogs and prompt recipes for AI agents | read by AI |

## Scripts

```bash
pnpm typecheck           # every package and app
pnpm test                # vitest (schema + validator)
pnpm validate apps/docs/src/visuals
pnpm docframes check apps/docs   # visuals + pages: complete topics, links, sources, TODO
pnpm schema              # regenerate ai/json-schema
pnpm catalog             # regenerate ai/catalog/icons.json + motions.json
pnpm registry:build      # registry/r/*.json + sync template from apps/docs
pnpm registry:check      # fail if the template drifted
```

## Video

Optional: new sites do not install `@docframes/video`. Turn it on with the steps on docs page `visuals/video`. After that every flow can be exported without extra code. Run in a site (`apps/docs`, or one made by `docframes init`):

```bash
pnpm docframes render supermart-job --captions
pnpm docframes still supermart-job --step 4
pnpm docframes studio
```

Rendering uses a headless Chromium: the one in `DOCFRAMES_BROWSER`, else one installed by Playwright, else Remotion downloads its own (about 100 MB, once). Options and details: docs page `visuals/video`.

**License:** Remotion is free for individuals and companies of up to 3 people; larger companies need a [paid license](https://www.remotion.dev/docs/license). Only `@docframes/video` depends on it, and nothing installs that package by default. Docframes sets no license key, so server-side renders send no telemetry.

## Working with AI

In a site, `pnpm docframes guide` prints the folder to read; here it is `ai/`: `AGENTS.md` (rules), `SKILL.md` (workflow), `llms.txt` (index). Copy `ai/SKILL.md` into a repo's `.claude/skills/docframes-visuals/` to make it a Claude skill there. Prompt templates live in `ai/recipes/`.

## Status

- Not on npm yet. The packages are ready: see [RELEASING.md](RELEASING.md).
- No ESLint config yet; TypeScript strict and Prettier only.

## License

[MIT](LICENSE). The optional `@docframes/video` uses Remotion, which has [its own license](https://www.remotion.dev/docs/license).
