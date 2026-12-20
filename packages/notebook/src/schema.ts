import { z } from "zod"
import { idSchema, localizedSchema } from "@docframes/diagram/schema"
import { sourceSchema } from "@docframes/flow/source"
import { CLAIM_LEVELS } from "@docframes/tokens"

/**
 * Docframes Notebook schema, version 1. The rules behind it: ai/frames/docs-2/SPEC.md.
 *
 * A notebook is data, not code: a cover, up to ten chapters made of blocks, figures the reader can
 * operate, an optional story, and drawings of the system lifted apart layer by layer.
 */

const point = z.tuple([z.number(), z.number()])
const claimSchema = z.enum(CLAIM_LEVELS)
const sources = z.array(sourceSchema).min(1).optional()

export const BOOK_COLORS = ["green", "blue", "plum"] as const
export const COVER_OBJECTS = ["crate", "box", "ticket"] as const
export const ROLES = ["chief", "worker", "helper", "boss"] as const
/** Orange is missing on purpose: it belongs to the hero. */
export const SLIP_COLORS = ["blue", "amber", "pink", "teal"] as const

/** The thing the reader follows through the whole book. It is always orange. */
const heroSchema = z
  .object({
    /** One or two characters printed on it, e.g. "7". */
    mark: z.string().min(1).max(2),
    /** How a sentence calls it: "hóa đơn số 7". */
    name: localizedSchema,
    ticket: z.object({ tag: localizedSchema, side: localizedSchema.optional(), value: localizedSchema, note: localizedSchema.optional() }).strict(),
  })
  .strict()

// ---- flat pictures: figures and the small pictures in the contents. The sheet is 560 wide.

const thingBase = {
  id: idSchema.optional(),
  /** Pixels on the sheet. People, crates and tables stand on this point; slips and texts are centred on it; zones and signs start there. */
  at: point,
  size: z.number().positive().default(1),
  /** false: only there in the states that show it. */
  show: z.boolean().default(true),
  faded: z.boolean().default(false),
}
export const thingSchema = z.discriminatedUnion("is", [
  z.object({ ...thingBase, is: z.literal("person"), role: z.enum(ROLES).default("worker") }).strict(),
  z.object({ ...thingBase, is: z.literal("crate"), hero: z.boolean().default(false) }).strict(),
  z.object({ ...thingBase, is: z.literal("table"), wide: z.number().positive().default(124) }).strict(),
  z.object({ ...thingBase, is: z.literal("zone"), wide: z.number().positive(), high: z.number().positive(), title: localizedSchema.optional() }).strict(),
  z.object({ ...thingBase, is: z.literal("slip"), color: z.enum(SLIP_COLORS).default("blue"), hero: z.boolean().default(false), text: localizedSchema.optional() }).strict(),
  z.object({ ...thingBase, is: z.literal("sign"), wide: z.number().positive(), lines: z.array(localizedSchema).min(1).max(4) }).strict(),
  z.object({ ...thingBase, is: z.literal("text"), text: localizedSchema, quiet: z.boolean().default(false) }).strict(),
])
export type Thing = z.output<typeof thingSchema>

const pictureSchema = z.object({ high: z.number().min(80).max(480), things: z.array(thingSchema).min(1), /** Said under the picture, e.g. "fewer boxes than in reality". */ note: localizedSchema.optional() }).strict()
export type Picture = z.output<typeof pictureSchema>

const stateSchema = z
  .object({
    /** The stop on the slider, the side of the switch, the step. */
    name: localizedSchema,
    /** The technical name, shown small behind it. */
    real: localizedSchema.optional(),
    /** What the reader sees now. It also stands in for the picture. */
    says: localizedSchema,
    /** What differs from the picture as written above. States never build on each other. */
    put: z.record(z.string(), z.object({ at: point.optional(), size: z.number().positive().optional(), show: z.boolean().optional(), faded: z.boolean().optional(), /** Waits this long before it moves, in ms. */ after: z.number().min(0).max(1500).optional() }).strict()).default({}),
    /** `touch` only: the thing that opens this state. */
    on: idSchema.optional(),
  })
  .strict()

const figureBase = {
  /** The one question this figure answers. */
  asks: localizedSchema,
  claim: claimSchema,
  sources,
}
const states = (min: number, max: number) => ({ picture: pictureSchema, states: z.array(stateSchema).min(min).max(max), /** Where it starts. */ start: z.number().int().min(0).default(0) })
/** Six ways to operate a figure. There is no seventh: no code per topic. */
export const figureSchema = z.discriminatedUnion("how", [
  /** kéo: one number changes the result. Every stop is written down, nothing is computed. */
  z.object({ ...figureBase, how: z.literal("drag"), axis: localizedSchema, ...states(3, 9) }).strict(),
  /** bật/tắt */
  z.object({ ...figureBase, how: z.literal("toggle"), axis: localizedSchema, ...states(2, 4) }).strict(),
  /** bước */
  z.object({ ...figureBase, how: z.literal("steps"), ...states(2, 8) }).strict(),
  /** chạy */
  z.object({ ...figureBase, how: z.literal("run"), ms: z.number().min(600).max(5000).default(1600), ...states(3, 12) }).strict(),
  /** chạm */
  z.object({ ...figureBase, how: z.literal("touch"), ...states(2, 8) }).strict(),
  /** đoán */
  z.object({ ...figureBase, how: z.literal("guess"), options: z.array(localizedSchema).min(2).max(4), answer: z.number().int().min(0), why: localizedSchema }).strict(),
])
export type Figure = z.output<typeof figureSchema>
export type StateFigure = Exclude<Figure, { how: "guess" }>

// ---- the pop-up story

/** Things that stand on the open pages. x runs -5..5 with the spine at 0, z runs -3.2..3.2 with the reader at +z. */
export const propSchema = z.discriminatedUnion("is", [
  z.object({ is: z.literal("shop"), at: point, size: z.number().positive().optional(), name: localizedSchema.optional() }).strict(),
  z.object({ is: z.literal("person"), at: point, role: z.enum(ROLES), hold: z.enum(["sheet", "hero", "board"]).optional(), name: localizedSchema.optional() }).strict(),
  z.object({ is: z.literal("desk"), at: point, size: z.number().positive().optional(), sheets: z.number().int().min(0).max(12).optional(), hero: z.boolean().optional() }).strict(),
  z.object({ is: z.literal("crate"), at: point, high: z.number().int().min(1).max(5).optional(), hero: z.boolean().optional(), name: localizedSchema.optional() }).strict(),
  z.object({ is: z.literal("bin"), at: point, name: localizedSchema }).strict(),
  z.object({ is: z.literal("sheet"), at: point, hero: z.boolean().optional(), size: z.number().positive().optional() }).strict(),
  z.object({ is: z.literal("board"), at: point, lines: z.array(localizedSchema).min(1).max(4), wide: z.number().positive().optional() }).strict(),
  z.object({ is: z.literal("label"), at: point, name: localizedSchema }).strict(),
  z.object({ is: z.literal("fly"), from: point, to: point, hero: z.boolean().optional() }).strict(),
])
export type Prop = z.output<typeof propSchema>

const storyPageSchema = z
  .object({
    /** One or two sentences. Everyday words only, until the last page. */
    say: localizedSchema,
    /** What the picture shows, for readers who cannot see it. */
    alt: localizedSchema,
    scene: z.array(propSchema).min(1),
    /** How big people and things are. */
    size: z.number().min(0.6).max(2.4).default(1.25),
    /** Last page: everyday name, then the real one. */
    rename: z.array(z.object({ old: localizedSchema, real: localizedSchema }).strict()).min(2).max(7).optional(),
    /** Last page, last resort: what the picture still gets wrong. Fix the picture first. */
    breaks: localizedSchema.optional(),
  })
  .strict()
export type StoryPage = z.output<typeof storyPageSchema>

// ---- the exploded drawing

export const LOOKS = ["screen", "planner", "tower", "machine", "drums", "plain"] as const
const partSchema = z
  .object({
    id: idSchema,
    name: localizedSchema,
    look: z.enum(LOOKS),
    /** Where it stands on its layer: -110..110 to the lower right, -65..65 to the lower left. Left out: spread evenly. */
    at: point.optional(),
    /** Which side its name is written on. Left out: the nearer one. */
    side: z.enum(["left", "right"]).optional(),
    what: localizedSchema,
    does: localizedSchema,
    not: localizedSchema,
    /** Id of the drawing that shows its inside. */
    inside: idSchema.optional(),
  })
  .strict()
export type DrawingPart = z.output<typeof partSchema>
export const drawingSchema = z
  .object({
    id: idSchema,
    title: localizedSchema,
    /** From top to bottom, nearest to the user first. */
    layers: z.array(z.object({ name: localizedSchema, parts: z.array(partSchema).min(1) }).strict()).min(1),
    links: z.array(z.object({ from: idSchema, to: idSchema, text: localizedSchema }).strict()).default([]),
    /** The part that is open at first. */
    start: idSchema.optional(),
  })
  .strict()
export type Drawing = z.output<typeof drawingSchema>

// ---- chapters

const tableSchema = z.object({ /** The first column holds the names of the rows. */ columns: z.array(localizedSchema).min(1), rows: z.array(z.array(localizedSchema).min(2)).min(1), /** One per column: how far to trust it. */ claims: z.array(claimSchema).optional(), sources }).strict()
const simple = [
  localizedSchema,
  z.object({ h: localizedSchema }).strict(),
  z.object({ list: z.array(localizedSchema).min(1), ordered: z.boolean().default(false) }).strict(),
  z.object({ table: tableSchema }).strict(),
  z.object({ muted: localizedSchema, claim: claimSchema.optional(), sources }).strict(),
] as const
export const blockSchema = z.union([
  ...simple,
  z.object({ lead: localizedSchema }).strict(),
  /** Questions the reader can answer afterwards. Intro only. */
  z.object({ answers: z.array(localizedSchema).min(2).max(5) }).strict(),
  z.object({ columns: z.array(z.object({ title: localizedSchema, items: z.array(localizedSchema).min(1) }).strict()).length(2) }).strict(),
  z.object({ figure: figureSchema }).strict(),
  z.object({ drawing: idSchema }).strict(),
  /** Id of a *.diagram.ts file: the site's own diagram, with moving packets and clickable nodes. */
  z.object({ diagram: idSchema }).strict(),
  /** Id of a *.changes.ts file: pick a release, see which steps it changed. */
  z.object({ versions: idSchema }).strict(),
  /** The hero's card, with the button that opens the 3D journey. */
  z.object({ hero: localizedSchema }).strict(),
  /** Cards that open 3D journeys, from any chapter. The journey itself is listed in `journeys` of the data flow chapter. */
  z.object({ flows: z.array(z.object({ journey: idSchema, title: localizedSchema, text: localizedSchema }).strict()).min(1).max(3) }).strict(),
  /** Explains the four trust labels. */
  z.object({ claims: z.literal(true) }).strict(),
  /** Reading routes. `to` is a chapter id, "<chapter>/story", or "<chapter>/<page>". */
  z.object({ ways: z.array(z.object({ title: localizedSchema, text: localizedSchema, to: z.string() }).strict()).min(2).max(3) }).strict(),
  /** Closed by default. */
  z.object({ more: z.object({ title: localizedSchema, blocks: z.array(z.union(simple)).min(1) }).strict() }).strict(),
])
export type Block = z.output<typeof blockSchema>

export const CHAPTER_PARTS = ["intro", "overview", "architecture", "data-flow", "example", "versions", "deeper"] as const
export type ChapterPart = (typeof CHAPTER_PARTS)[number]

const chapterSchema = z
  .object({
    /** Also its address. */
    id: idSchema,
    part: z.enum(CHAPTER_PARTS),
    title: localizedSchema,
    /** The question this chapter answers. It is the heading of the page. */
    asks: localizedSchema,
    minutes: z.number().int().min(1).max(60),
    /** 25 to 45 words, read in the contents before opening the page. */
    summary: localizedSchema,
    /** Id of a chapter to read first. Nothing is ever locked. */
    before: idSchema.optional(),
    /** Small picture in the contents. Left out: the frame draws one for this part. */
    picture: pictureSchema.optional(),
    blocks: z.array(blockSchema).min(1),
    /** The one sentence to remember. */
    close: localizedSchema,
    /** Overview only: the same content as a pop-up story. */
    story: z.array(storyPageSchema).optional(),
    /** Data flow only: id of a *.journey.ts file. */
    journey: idSchema.optional(),
    /** Data flow only: several journeys, each opened by a card in a { flows } block. */
    journeys: z.array(idSchema).min(1).max(4).optional(),
    /** Pages of the site's content folder, read inside the book after this chapter: ["flow/shuffle"]. */
    pages: z.array(z.string().min(1)).min(1).optional(),
  })
  .strict()
export type Chapter = z.output<typeof chapterSchema>

export const notebookSchema = z
  .object({
    schemaVersion: z.literal(1),
    kind: z.literal("notebook"),
    id: idSchema,
    /** Name of the technology, large on the cover. */
    title: localizedSchema,
    cover: z.object({ /** The one big question the book answers. Left out: the cover carries the name alone. */ question: localizedSchema.optional(), object: z.enum(COVER_OBJECTS).default("crate"), color: z.enum(BOOK_COLORS).default("green") }).strict(),
    hero: heroSchema,
    chapters: z.array(chapterSchema).min(1),
    drawings: z.array(drawingSchema).default([]),
  })
  .strict()

export type Notebook = z.output<typeof notebookSchema>
export type NotebookInput = z.input<typeof notebookSchema>
