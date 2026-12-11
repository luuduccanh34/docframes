# Recipe: teach one technology, end to end

A topic is six pages in a fixed order. Each page answers one question before the next one needs the answer. The finished example is the Spark topic: `apps/docs/content/*/spark/*.mdx` and `apps/docs/src/visuals/spark/`.

```text
Run `pnpm docframes guide` in ./site: it prints the guide folder. Read AGENTS.md, SKILL.md and recipes/topic.md there first.
In ./site, create the topic "<id>" about <technology>, using <source docs> as the only source of facts.

1. pnpm docframes new topic <id> --title "<Name>"   then register the visuals it prints.
2. Choose ONE running example before writing: a real problem with 8-15 rows of data. Use it on every page.
3. Fill in the six parts below. Vietnamese first, then English.
4. pnpm docframes check until it is clean. Never fill a TODO with a guess: ask me for the missing fact.
5. Check in the browser: light, dark, 375px.
```

## The six parts

| Part | Question it answers | Must contain | How to write it |
|---|---|---|---|
| `what` | What is it, what does it do, where does it sit? | `<Glance>`, `<Diagram>` | The diagram shows the whole data system, with this technology as one box. No internals yet. `notFor` is honest. |
| `problem` | Why does it exist? | `<Analogy>` that needs no correction | First the real problem with its scale, then the same problem in everyday life. End with a table: difficulty → everyday fix → design decision. The reader should be able to guess the design. |
| `system-flow` | Which components, and how do they cooperate? | `<Diagram>` or `<StepPlayer>` | One explanation per node: what it is, its role, who it talks to. Say what each component does **not** do. |
| `data-flow` | What happens to the input at each step? | `<Journey>` (recipes/journey.md, the standard), and `<StepPlayer>` whose flow has `data` on 2+ steps, then `<DataTrace>` | Real rows at every component: which are dropped, moved, merged, recomputed. |
| `example` | Can I retell it without jargon? | `<StepPlayer view="everyday">` | The same flow with people and objects. Then the same steps at real scale: what changes, where it gets stuck. |
| `versions` | What did each version fix, and what else could I use? | `<Versions>`, `<Compare>` | Each change: the problem at that step, the fix, the version. Then similar tools and when to choose them. |

## Rules that keep it true

- The running example appears as the question in `problem`, as rows in `data-flow`, as a story in `example`, and at real scale at the end of `example`.
- Follow the rows by hand. If your output table has a number, you can point at the rows that add up to it.
- An estimate is `illustration`, even when the arithmetic is right. Only a run is `measured`.
- A change goes in `versions` only if you can say which problem it solved at which step. The rest of the changelog stays in the docs.
- Everyday view: one world for the whole topic (an accounting office, a kitchen). Don't mix a post office into a restaurant.
