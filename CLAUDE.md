# Docframes framework repo

Design and content rules: `ai/AGENTS.md`. Authoring workflow for diagrams/flows: `ai/SKILL.md`.

## Environment

- Node lives at `~/node24/bin`; run `export PATH=~/node24/bin:$PATH` and use `corepack pnpm`.
- Docs dev server: `.claude/launch.json` config `docs` (port 4300); template: `template` (4310).

## Conventions

- Packages ship TypeScript source (no build step); apps list them in `transpilePackages`.
- `apps/docs` is the source of truth for the site shell. After editing any file listed in `registry/registry.json`, run `pnpm registry:build` so `registry/r` and `templates/learning-site` match.
- After changing a zod schema in `packages/diagram`, `packages/flow`, `packages/journey` or `packages/notebook`, run `pnpm schema` and `pnpm test`. New fields must be optional: sites outside this repo use the same packages.
- The six topic parts live in `packages/content/src/page.ts` (`PARTS`) and `check.ts` (`PART_NEEDS`). Changing them means changing `docframes new topic` (`packages/cli/src/topic.ts`), `ai/recipes/topic.md` and the `part_*` strings too.
- After changing icons or the motion catalog, run `pnpm catalog`.
- After adding an MDX component, update `apps/docs/src/components/mdx.tsx` and `ai/catalog/components.json`.
- `packages/video` draws its own diagram frames (`DiagramFrame.tsx`) because a video can only depend on the frame number. When node, edge or group styling changes in `packages/diagram`, mirror it there and check with `docframes still`.
- `packages/journey` is "khung flow số 1" (`ai/frames/flow-1/SPEC.md`). `timeline.ts` and `validate.ts` must stay free of three.js: the CLI and the tests run them. A flow's content lives in its `*.journey.ts`, never in the package. `prototypes/journey` is the old prototype, kept for comparison.
- `packages/notebook` is "khung số 2" (`ai/frames/docs-2/SPEC.md`). `schema.ts` and `validate.ts` must stay free of three.js and React; `book3d.ts` and `story3d.ts` are loaded with `import()`. All colours live in `skin.ts`. A book's content lives in its `*.notebook.ts`. `prototypes/notebook` is the old prototype, kept for comparison.
- `@docframes/video` is optional (Remotion has its own license). No package, the CLI or the starter may depend on it: the CLI has it as an optional peer, `apps/docs` turns it on in `mdx-site.tsx`.
- Releasing: `RELEASING.md`. After changing `init`, `packages/cli/scripts/bundle.mjs`, the starter or a package's dependencies, run `pnpm release:try`. Guides in `ai/` are shipped inside `@docframes/cli`: never point them at `../docframes`, and name example files by their `apps/docs/...` path (the bundle script rewrites it).
- All `remotion` and `@remotion/*` versions must be identical and pinned.
- UI strings go in `packages/i18n` (both vi and en). No hardcoded colors; use token variables.

## Before finishing

`pnpm typecheck && pnpm test && pnpm docframes check apps/docs --strict && pnpm registry:check`, then check the page in the browser (light, dark, 375px, console).
