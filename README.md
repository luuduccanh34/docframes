<p align="center"><img src="assets/icon.svg" width="120" alt="Docframes icon: design frames rising out of an open notebook"></p>

<h1 align="center">Docframes</h1>

<p align="center">Document design frames that AI agents can fill.<br>Your agent writes one data file. Docframes turns it into a finished, interactive page.</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-1f6b58" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/Next.js-15-0f2e27" alt="Next.js 15">
  <img src="https://img.shields.io/badge/TypeScript-strict-2b5a8c" alt="TypeScript strict">
</p>

<p align="center"><b>English</b> · <a href="README.vi.md">Tiếng Việt</a></p>

<p align="center"><img src="assets/notebook-story.webp" width="820" alt="A story page of the Spark notebook: a 3D open book with four clerks at their desks"></p>

> [!NOTE]
> The npm release is on its way. Until it is out, use the [clone route](#from-a-clone).

## Why

Ask an AI for a documentation page and you usually get a wall of text, or a landing page that looks like every other one. Docframes splits the work differently:

- **The frame owns the design.** Layout, 3D scenes, motion, dark mode, phones and keyboard are already built.
- **The agent owns the content.** It answers a fixed list of questions, then fills one typed data file. No 3D code, no CSS.
- **The checker guards the truth.** `docframes check` refuses broken links, unknown ids, amounts that don't add up and leftover TODOs, and says how to fix each one. `--strict` also refuses numbers without a source.

## The frames

| | Frame | Use it for |
|---|---|---|
| <img src="assets/notebook-cover.webp" width="320" alt="Cover of the Spark notebook"> | **3D notebook**<br>`*.notebook.ts` | The opening of a doc set: cover, contents, readable chapters with figures to operate, a pop-up story and an exploded drawing |
| <img src="assets/journey.webp" width="320" alt="Opening of the SuperMart journey: an isometric town with roads and trucks"> | **3D scroll journey**<br>`*.journey.ts` | One piece of data, followed from start to end through a small 3D world |
| <img src="assets/diagram.webp" width="320" alt="Spark architecture diagram with moving packets"> | **Diagram and step-by-step flow**<br>`*.diagram.ts`, `*.flow.ts` | Who does what, and what happens at each step, with the real rows of data |

There are also version histories (`*.changes.ts`), everyday analogies, comparisons, quizzes and sourced claims for the pages around them. The interface is in Vietnamese and English; the Spark sample in the pictures is written in Vietnamese first.

## Quick start

You need Node 22 or later and pnpm 10 (`corepack enable pnpm`). In your repo:

```bash
pnpm dlx @docframes/cli init site
cd site && pnpm install && pnpm dev
```

Open http://localhost:4310. You have a Next.js site with a sample diagram, search, two languages and dark mode. English pages go in `content/en`, Vietnamese pages in `content/vi`; `/` opens the Vietnamese site, which you can change in `next.config.ts`.

### From a clone

```bash
git clone https://github.com/luuduccanh34/docframes
cd docframes && pnpm install
node packages/cli/bin/docframes.mjs init ../my-repo/site
```

The new site is linked to the clone, so it only works on your machine. Good for trying Docframes or changing the frames.

## Build docs with AI

Docframes works with any coding agent that can read files and run commands, such as Claude Code, Codex or Cursor. The design rules, recipes, schemas and complete examples ship inside the CLI, so they always match your installed version:

```bash
pnpm docframes guide   # prints the folder your agent should read
```

Sites made by `init` contain an `AGENTS.md` and a `CLAUDE.md` that tell the agent to do this first. Open the agent in your repo and prompt it.

### What a good prompt says

| Say | Why | Example |
|---|---|---|
| **Read the guide first** | Otherwise the agent invents its own UI | "Run `pnpm docframes guide` in ./site and read AGENTS.md there" |
| **The frame** | Each frame has its own recipe | "a 3D notebook, recipes/notebook.md" |
| **The reader** | Decides what needs explaining | "backend developers who have never used Kafka" |
| **The only source of facts** | Stops made-up numbers | "docs/kafka/*.md and nothing else" |
| **One running example** | Holds all the pages together | "order ORD-17, from checkout to the warehouse" |
| **Where to stop** | Fixing a plan is cheaper than fixing a page | "show me the answer sheet before you write the data file" |
| **What done means** | Makes the agent check its own work | "`docframes check --strict` is clean, and you looked at 375px and dark mode" |

"Make beautiful docs about Kafka" gives the agent none of these. It has to guess the facts, the reader and the design.

### Prompt 1: open a doc set with a 3D notebook

Replace what is in `<…>`.

```text
Use Docframes in ./site. Run `pnpm docframes guide` there: it prints the guide folder.
Read AGENTS.md in that folder, then follow recipes/notebook.md.

Make a 3D notebook that introduces <Kafka>.
Reader: <backend developers who have never used it>.
Source of facts: <docs/kafka/*.md>. Use nothing else. If a fact is missing, ask me.
Running example: <order ORD-17, from checkout to the warehouse>.
Everyday world for the story: <a post office>.
Language: <English>.

First answer the question sheet from the recipe and show it to me. Wait for my OK.
Then write the data file, register it and embed it on the home page of the site.

Done means: `pnpm docframes check --strict` is clean, `pnpm typecheck` passes, and you
looked at every page, figure and story page at 1440px and 375px, in light and dark.
```

### Prompt 2: follow the data in a 3D journey

```text
Use Docframes in ./site. Run `pnpm docframes guide` there, read AGENTS.md in that folder,
then follow recipes/journey.md.

Make a 3D scroll journey that follows <one order event> through <Kafka>,
from <the producer> to <the consumer that has committed its offset>.
Source of facts: <docs/kafka/02-flow.md>. Use nothing else. If a fact is missing, ask me.
Include one failure: <a broker dies after the write>.

Show me the question sheet first and wait for my OK.
Done means: `pnpm docframes check --strict` is clean and you looked at every station
at 1440px and 375px.
```

### Prompt 3: teach a whole technology

```text
Use Docframes in ./site. Run `pnpm docframes guide` there, read AGENTS.md and SKILL.md in
that folder, then follow recipes/topic.md.

Create the topic "<kafka>" about <Kafka>, with all six parts: what it is, the problem,
the system flow, the data flow, an everyday example, the versions.
Source of facts: <docs/kafka/*.md>. Use nothing else.
Use one running example with 8 to 15 rows of data on every page. Suggest one and wait for my OK.

Work one part at a time and show me each page. `pnpm docframes check` may only complain
about parts you have not started. Never fill a TODO with a guess: ask me.
```

### Prompt 4: one diagram, or one flow

```text
Use Docframes in ./site. Run `pnpm docframes guide` there, read AGENTS.md and SKILL.md in
that folder.

From <docs/architecture.md, section 2>, make a diagram that answers one question:
<who talks to whom when a user pays?>
5 to 10 nodes, an explanation on every node, no component that is not in the source.
Then make a step-by-step flow over the same diagram, and embed both in
content/en/<payment>.mdx.
Run `pnpm docframes validate src/visuals` and fix what the hints say.
```

### When the result is not right

| You see | Tell the agent |
|---|---|
| Hand-made CSS, SVG or three.js | "Use the frame. A page is a data file: read the recipe again." |
| A number you don't recognise | "Where in the source is this? If it isn't there, remove it." |
| `check` keeps failing | "Show me the remaining issues with their hints. Don't change the checker." |
| Labels that overlap in a scene or a figure | "Open <page> at 375px, look at every state, and fix the positions in the data file." |
| A story full of jargon | "Tell it to someone who has never heard of <Kafka>. Real terms only on the last page." |

The checker finds wrong references and wrong sums. It can't see whether a picture is clear or a story makes sense, so always look at the pages yourself.

## Commands

Run them in a site with `pnpm docframes <command>`.

| Command | What it does |
|---|---|
| `guide` | Print the folder of rules, recipes, schemas and examples |
| `new topic <id>` | Scaffold the six parts of a topic |
| `new notebook <id>`, `new journey <id>` | Scaffold a 3D notebook or a 3D journey |
| `new diagram <id>`, `new flow <id> <diagram-id>` | Scaffold a diagram or a flow |
| `validate [dir]` | Check the data files |
| `check [site] [--strict]` | Check the data files and the pages |

Flows can also be exported as video with the optional package `@docframes/video`. See [apps/docs/content/vi/visuals/video.mdx](apps/docs/content/vi/visuals/video.mdx) (in Vietnamese).

## Packages

Sites made by `init` already have what they need.

<details>
<summary>All 13 packages</summary>

| Package | What it holds |
|---|---|
| `@docframes/cli` | The commands above, the starter site and the AI guide |
| `@docframes/notebook` | 3D notebook |
| `@docframes/journey` | 3D scroll journey |
| `@docframes/diagram` | Diagram format, checks and renderer |
| `@docframes/flow` | Flow format, `StepPlayer`, version histories |
| `@docframes/learn` | Callout, analogy, comparison, quiz, code block, claim |
| `@docframes/content` | MDX pages, navigation, search index, page checks |
| `@docframes/ui` | shadcn/ui primitives with Docframes tokens |
| `@docframes/tokens` | Colors, type scale, spacing |
| `@docframes/motion` | Named motions with reduced-motion fallbacks |
| `@docframes/icons` | Technical and everyday icons |
| `@docframes/i18n` | Vietnamese and English interface strings |
| `@docframes/video` | Flows as video, with Remotion (optional) |

</details>

Built with Next.js, Tailwind CSS, three.js, React Flow, Motion and shadcn/ui.

## Work on Docframes

```bash
pnpm install
pnpm dev          # docs and the Spark sample at http://localhost:4300
pnpm typecheck && pnpm test && pnpm docframes check apps/docs --strict && pnpm registry:check
```

| Folder | What is in it |
|---|---|
| `packages/` | The 13 packages |
| `apps/docs/` | Documentation and the complete Spark sample |
| `templates/learning-site/` | The starter site, synced from `apps/docs` |
| `ai/` | The guide that ships with the CLI: rules, recipes, schemas, frame specs |

The rules for contributors and agents are in [CLAUDE.md](CLAUDE.md). Releases are described in [RELEASING.md](RELEASING.md).

## License

[MIT](LICENSE). The optional `@docframes/video` depends on Remotion, which is free for individuals and companies of up to 3 people; larger companies need a [Remotion license](https://www.remotion.dev/docs/license). Nothing installs that package by default.
