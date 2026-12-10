# Recipe: architecture overview page

Prompt (paste in the learning repo, adjust paths):

```text
Use Docframes (run `pnpm docframes guide` in the site: it prints the guide folder. Read AGENTS.md and SKILL.md there first).
Goal: a "who does what" overview of <SYSTEM> for content/vi/architecture.mdx (+ en).

1. From <docs file + section>, list the components and how they talk. Do not invent components.
2. Create src/visuals/<system>/architecture.diagram.ts:
   - 5-10 nodes, layout grid LR, emphasis on the coordinator.
   - explanation (vi + en, 1-3 sentences) on every node.
   - groups for machines/clusters; drilldown for any node with real internals
     (create the child diagram too, auto layout).
   - the overview moves along its data edges by default; packet: true on 1-4 edges limits it to the main path.
3. Register in src/visuals/index.ts, run `pnpm docframes validate src/visuals`, fix until clean.
4. Write the page: one paragraph of context, <Diagram id="..."/> (interaction="none" or "inspect" if asked), an <Analogy> with a mapping
   table (everyday company/kitchen/post office...), and a short "what to read next" list.
5. Check light/dark/375px in the browser.
```
