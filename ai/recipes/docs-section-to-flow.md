# Recipe: turn a docs section into a step-by-step flow

```text
Use Docframes (run `pnpm docframes guide` in the site: it prints the guide folder. Read AGENTS.md and SKILL.md there first).
Source: <docs file>, section <code>. Grep for it; read only that section.
Diagram: reuse "<diagram-id>" if its nodes fit; otherwise create one (grid TB, one row per stage).

Create src/visuals/<area>/<flow-id>.flow.ts:
- Arc: problem → concept → mechanics (2-4) → result → optimize (if the source has one) → recap.
- Each step: label says what happens; body 2-5 short sentences; state lights what the step
  talks about (dim: "rest"); packets on edges where data moves; facts for numbers.
- Put the code the section explains in flow.code and point steps at line numbers.
- Every number from the source, with claim "measured" / "release-notes" / "illustration".
- One everyday analogy per mechanics step at most (icons from catalog life).

Register, run `pnpm docframes validate src/visuals` (max two repair rounds), then embed with
<StepPlayer id="<flow-id>" /> in content/vi/<page>.mdx and the en page.
```
