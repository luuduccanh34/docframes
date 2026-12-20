import { z } from "zod"
import { NODE_KINDS } from "@docframes/tokens"
import { iconNames, type IconName } from "@docframes/icons/names"

/**
 * Docframes Diagram IR, version 1.
 *
 * Kept deliberately small (lesson from Archify: big schemas rot). Every object is strict:
 * unknown fields are errors, so AI-written files fail loudly instead of silently.
 *
 * Author diagrams as `*.diagram.ts` files exporting `defineDiagram({...})`.
 */

export const idSchema = z
  .string()
  .regex(/^[a-z][a-z0-9-]*$/, "ids are kebab-case: lowercase letters, digits, dashes, starting with a letter")

export const localizedSchema = z.union([
  z.string().min(1),
  z.object({ vi: z.string().min(1), en: z.string().min(1) }).strict(),
])

export const nodeKindSchema = z.enum(NODE_KINDS)
export const iconNameSchema = z.enum(iconNames as unknown as [IconName, ...IconName[]])

export const edgeVariantSchema = z.enum(["default", "data", "control", "emphasis", "dashed"])
export const sideSchema = z.enum(["top", "right", "bottom", "left"])

export const diagramNodeSchema = z
  .object({
    id: idSchema,
    kind: nodeKindSchema,
    label: localizedSchema,
    /** Short second line: role, technology, size. */
    sublabel: localizedSchema.optional(),
    /** Overrides the kind's default icon. */
    icon: iconNameSchema.optional(),
    /** Heavier border. Use for the 1-2 nodes the diagram is about. Does not rely on color. */
    emphasis: z.boolean().optional(),
    /** Shown when the learner clicks the node. 1-4 sentences. */
    explanation: localizedSchema.optional(),
    /** Id of another diagram that shows the inside of this node. */
    drilldown: idSchema.optional(),
    /** Slug of a content page that documents this node, e.g. vertex/docs/agent-studio. Clicking the node opens it in a side panel. */
    docs: z.string().min(1).optional(),
    /** Group (boundary) this node belongs to. */
    group: idSchema.optional(),
    /** Grid position (layout.mode = "grid"). Column and row, 0-based, may be fractional. */
    pos: z.object({ col: z.number().min(0), row: z.number().min(0) }).strict().optional(),
  })
  .strict()

export const diagramEdgeSchema = z
  .object({
    /** Optional; defaults to "<from>-><to>". Needed only if two edges share from/to. */
    id: z.string().optional(),
    from: idSchema,
    to: idSchema,
    label: localizedSchema.optional(),
    variant: edgeVariantSchema.default("default"),
    fromSide: sideSchema.optional(),
    toSide: sideSchema.optional(),
    /**
     * Packets move along this edge when the diagram stands alone. If no edge says true, the data edges move by default
     * (see movingEdges); false keeps one still. Inside a flow, each step's state.packets decides.
     */
    packet: z.boolean().optional(),
  })
  .strict()

export const diagramGroupSchema = z
  .object({
    id: idSchema,
    label: localizedSchema,
    /** region: a machine/cluster/network. stage: a phase in time. */
    variant: z.enum(["region", "stage"]).default("region"),
    /** Id of a group that draws around this one, e.g. a product around its layers. Its box wraps every child group. */
    parent: idSchema.optional(),
  })
  .strict()

export const diagramSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: idSchema,
    title: localizedSchema,
    description: localizedSchema.optional(),
    layout: z
      .object({
        mode: z.enum(["grid", "auto"]).default("auto"),
        direction: z.enum(["LR", "TB"]).default("LR"),
      })
      .strict()
      .default({ mode: "auto", direction: "LR" }),
    preset: z.enum(["classic", "blueprint", "editorial"]).default("classic"),
    groups: z.array(diagramGroupSchema).default([]),
    nodes: z.array(diagramNodeSchema).min(1),
    edges: z.array(diagramEdgeSchema).default([]),
  })
  .strict()

export type DiagramInput = z.input<typeof diagramSchema>
export type Diagram = z.output<typeof diagramSchema>
export type DiagramNode = z.output<typeof diagramNodeSchema>
export type DiagramEdge = z.output<typeof diagramEdgeSchema>
export type DiagramGroup = z.output<typeof diagramGroupSchema>
export type EdgeVariant = z.output<typeof edgeVariantSchema>

export function edgeId(edge: Pick<DiagramEdge, "id" | "from" | "to">): string {
  return edge.id ?? `${edge.from}->${edge.to}`
}

/**
 * Visual state of a diagram at one moment (one lesson step).
 * Ids refer to node ids, group ids or edge ids ("from->to").
 */
export const diagramStateSchema = z
  .object({
    /** Highlighted: what this step talks about. */
    lit: z.array(z.string()).optional(),
    /** Dimmed. "rest" = everything not lit/found. */
    dim: z.union([z.array(z.string()), z.literal("rest")]).optional(),
    /** Marked as done/result (check badge). */
    found: z.array(z.string()).optional(),
    /** Not rendered yet (introduced in a later step). */
    hide: z.array(z.string()).optional(),
    /** Edges with moving packets (Live) or direction badges (Still). */
    packets: z.array(z.string()).optional(),
    /** Small callouts attached to nodes. */
    say: z.array(z.object({ target: z.string(), text: localizedSchema }).strict()).optional(),
  })
  .strict()

export type DiagramState = z.output<typeof diagramStateSchema>

/** Thrown by defineDiagram/defineFlow. Carries issues with repair hints. */
export class DocframesValidationError extends Error {
  constructor(
    public readonly target: string,
    public readonly issues: { path: string; message: string; hint?: string }[],
  ) {
    super(
      `${target} is invalid:\n` +
        issues.map((i) => `  - ${i.path || "(root)"}: ${i.message}${i.hint ? `\n    hint: ${i.hint}` : ""}`).join("\n"),
    )
    this.name = "DocframesValidationError"
  }
}

