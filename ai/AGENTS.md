# Docframes: rules for AI agents

Read this before building or changing UI in any repo that uses Docframes. Then read `SKILL.md` for the authoring workflow.

`pnpm docframes guide` prints the folder this file is in; paths that start with `ai/` are inside it. Packages are imported (`@docframes/*`); the site shell is copied in from the registry and may be edited per site.

## 1. What a Docframes page is for

A learner should understand **how a system works**: the big picture, how each component behaves as a flow, and where each small detail sits inside the big flow. Every visual decision serves comprehension. Nothing is decoration.

A technology is taught as a **topic** with six parts, always in this order: `what` (what it is, where it sits) → `problem` (the real problem, and the same one in everyday life) → `system-flow` (components and how they cooperate) → `data-flow` (what each component does to the rows) → `example` (the flow retold with everyday things, then at real scale) → `versions` (what each release fixed, similar tools). One running example goes through all of them. See `recipes/topic.md`.

## 2. Stack (fixed)

Next.js (App Router) · TypeScript strict · Tailwind CSS v4 · shadcn/ui (via `@docframes/ui`) · Lucide (via `@docframes/icons`) · Motion (via `@docframes/motion`) · React Flow (via `@docframes/diagram`) · Shiki (via `@docframes/learn/code-block`) · MDX (via `@docframes/content`) · Remotion (optional, via `@docframes/video`) · three.js (via `@docframes/journey` and `@docframes/notebook` only).

Do not add another UI kit, icon set, animation library, chart library or CSS framework without asking.

## 3. Choosing a component (decision order)

1. **Docframes learning component** (`@docframes/learn`, `@docframes/diagram`, `@docframes/flow`). See `catalog/components.json`.
2. **shadcn/ui primitive** already in `@docframes/ui` (button, badge, tabs, collapsible, tooltip, dialog, command, kbd). Missing one? Add it to `packages/ui` with `pnpm dlx shadcn@latest add <name>` inside that package, then restyle with tokens.
3. **Magic UI, allow-list only**: Animated Beam, Terminal, File Tree, Code Comparison, Number Ticker, Blur Fade. Copy into the site, restyle with tokens, map motion to the catalog.
4. **React Bits**: only Count Up / Split Text for a heading, and only when asked. Its license is MIT + Commons Clause: never redistribute it in the framework.
5. Write a new component last. If it is reusable across sites, it belongs in a Docframes package, not in the site.

Mermaid is allowed only for throwaway sketches in docs; anything a learner sees uses the Docframes diagram IR.

**First page of a doc set?** The standard is the 3D notebook, "khung số 2": `<Notebook>` and `recipes/notebook.md`. Cover, contents, introduction, overview (optionally a story), an exploded drawing of the architecture, data flow. It is a data file too, and it opens the journey from its data flow chapter.

**Data flow?** The standard is the 3D scroll journey, "khung flow số 1": `<Journey>` and `recipes/journey.md`. It needs one piece of data to follow, a start and an end, and a change at each step. `StepPlayer` and `DataTrace` stay useful next to it for exact tables. Never write three.js in a site: a journey is a data file.

Motion and interaction of a diagram are separate choices:
- Overview without a story: a diagram, which moves along its data edges by default (`packet` narrows it). A story in steps: a flow with `StepPlayer`, which readers can step through or auto-play.
- `interaction="full"` (default) for a lesson's main diagram, `"inspect"` when the picture must stay put, `"none"` for a small illustration next to text. With `"none"`, explanations can't be opened, so the text around it must carry them.
- Don't fix `mode="live"` unless asked: readers lose the buttons that pause it and turn it off.

Video (optional, off in new sites; ask before installing `@docframes/video`, Remotion has its own license): `StepPlayer` is the default for lessons. Use `<FlowVideo>` or `docframes render` only for a watch-through, a share or a README. Videos are generated from flow data: never write a Remotion composition in a site, and never import `remotion` outside `@docframes/video`.

## 4. Visual rules

**Always**
- Colors only through CSS variables from `@docframes/tokens` (`bg-surface`, `text-muted-foreground`, `var(--kind-storage-ink)`, …). Never hex/rgb/oklch literals in components.
- One accent color (`--accent-strong`). Use it only for "the thing being talked about now": current step, lit node, link, primary action.
- Node kinds use their quiet tint + ink **and** an icon + label. Never rely on color alone.
- Type scale is six steps (`text-xs` … `text-2xl`). Prose at `text-base`, reading measure ~70ch.
- 1px borders, `--radius-*`, at most `shadow-raised` for floating layers.
- Light and dark must both work. Check both.
- Mobile first: 375px wide must work, no horizontal page scroll.

**Never** (these make a page look AI-generated or distract learners)
- Glow, neon, decorative gradients, backdrop blur, heavy shadows.
- Landing-page anatomy on learning pages: hero + CTA buttons + stat strip + icon-card grid.
- Uppercase letter-spaced "eyebrow" labels on every section.
- Mascots, emoji, stock illustrations, decorative icons.
- Hover lift on cards, infinitely looping animation, parallax, cursor effects, confetti, meteors, shimmer, aurora, WebGL backgrounds. **Two exceptions.** `@docframes/journey`: its 3D scene is the content, and every movement in it stands for something that happens to the data. It keeps its own light look in dark mode. `@docframes/notebook`: the book is 3D only on the cover, while a page turns and in the story, because seeing a book with a start and an end makes a dry topic easier to begin. Reading pages are plain HTML. It follows dark mode.
- Placeholder copy ("Lorem ipsum", "Unlock the power of…", "Seamless", "Revolutionize").

## 5. Motion

Only motions from `catalog/motions.json` (source: `packages/motion/src/catalog.ts`). Refer to them by slug: `step-swap`, `highlight-pulse`, `packet-flow`, … Need a new one? Add it to the catalog first, with numbers and a reduced-motion fallback, then implement it in `presets.ts`. In `@docframes/video`, CSS transitions and Motion do not work: compute every value from the frame number. The app is wrapped in `MotionProvider` (`reducedMotion="user"`).

## 6. Content rules

- Content lives in `content/<locale>/*.mdx` (vi is default; en falls back to vi). UI strings come from `@docframes/i18n`, never hardcoded in components.
- Diagrams, flows and version histories are data files: `*.diagram.ts`, `*.flow.ts`, `*.changes.ts`, registered in `src/visuals/index.ts`, and `*.journey.ts`, registered in `src/visuals/journeys.ts`, and `*.notebook.ts`, registered in `src/visuals/notebooks.ts`. Never draw a system diagram with hand-written SVG or absolutely positioned divs.
- Every technical number has a source. Tag claims with `claim` / `<Claim level>`: `measured` (lab), `release-notes`, `illustration` (made-up example or estimate), `background` (general knowledge). `measured` and `release-notes` also need `sources` / `source`. No source in the material you were given? Ask, or leave the statement out. Never invent a number, a date, a version or a link.
- When data changes shape, show the rows (`step.data`), not a sentence about them. Write rows and `from`; dropped, merged and changed are computed.
- Analogies use everyday objects (`catalog/icons.json` → `life`) and must hold: when a comparison teaches something false, change the comparison (add the missing role, rename a thing) until it is right. `breaks` is the last resort, for what cannot be fixed. One topic uses one everyday world.
- One diagram answers one question. More than ~12 nodes: split and use `drilldown`.
- A flow tells one story: `problem` → `concept` → `mechanics`… → `result` → `optimize` → `recap`.
- Vietnamese text: full diacritics, technical terms stay in English, short direct sentences.

## 7. Code rules

- Separate content (MDX, data files), logic (schemas, hooks) and UI (components).
- TypeScript strict, no `any`. Components are typed function components.
- Accessibility: semantic elements, labels on icon buttons, focus-visible rings (from tokens), keyboard paths for everything clickable, text alternative for every diagram (built in).
- Client components only where interaction needs them (`"use client"`); content renders on the server.
- Run `pnpm docframes validate <dir>` after touching visuals, and `pnpm docframes check` after touching pages. Fix every error; treat a warning about a missing claim or source as work to do.

## 8. Before you say "done"

- `docframes check` is clean with no warnings, `tsc` passes.
- Checked in the browser: light, dark, 375px, keyboard, no console errors.
- No item from the "Never" list slipped in.
