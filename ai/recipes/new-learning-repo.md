# Recipe: give a new knowledge-hub repo a Docframes site

```text
Set up a Docframes learning site in this repo with Docframes.

1. pnpm dlx @docframes/cli init ./site && cd site && pnpm install
   Then run `pnpm docframes guide`: it prints the guide folder. Read AGENTS.md there before going on.
   (Working next to a clone of the framework? node ../docframes/packages/cli/bin/docframes.mjs init ./site links to it.)
2. Edit site/content/meta.json: site title and sections matching this repo's docs structure.
3. Replace site/src/visuals/example with this repo's overview diagram; register it in src/visuals/index.ts.
4. Write content/vi/index.mdx: what this tech stack is, the overview <Diagram>, and the reading order.
5. For each technology, follow recipes/topic.md (pnpm docframes new topic <id>).
6. cd site && pnpm install && pnpm check && pnpm dev; check light/dark/375px.
Do not restyle src/components/shell beyond the title unless asked; it is synced from the Docframes registry.
```
