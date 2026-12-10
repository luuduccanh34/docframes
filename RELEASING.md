# Releasing to npm

All 13 `@docframes/*` packages share one version and are released together.

## Once

1. Create the organization `docframes` on npmjs.com (free plan: unlimited public packages).
2. `pnpm login`
3. After the first release, delete the note about npm at the top of `README.md` and `README.vi.md`.

## Every release

```bash
pnpm release:version 0.2.0   # writes the version into every package
pnpm install                 # keeps the lockfile in step
pnpm typecheck && pnpm test && pnpm docframes check apps/docs --strict && pnpm registry:check
pnpm release:try             # packs everything, installs it in an empty site, checks and builds it
```

Commit, then publish from a clean working tree:

```bash
pnpm -r publish
git tag v0.2.0 && git push --tags
```

npm asks for two-factor approval. It prints the link as `***`, so press Enter instead of copying it. Enter opens the default browser; to use the one that holds your passkey: `npm_config_browser="open -a 'Google Chrome'" pnpm -r publish` (macOS).

A published version can never be changed, only followed by a new one. `pnpm -r publish --dry-run` shows what would be sent.

## What is inside

- Packages ship TypeScript source; sites compile it through `transpilePackages`.
- `@docframes/cli` also carries `ai/` and the starter site. `packages/cli/scripts/bundle.mjs` copies them in while packing and removes them afterwards.
- A package a user's `tsc` needs types for (`@types/three`, `@types/mdx`) is a normal dependency, because the user's compiler reads our source.
