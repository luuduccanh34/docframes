import { z } from "zod"
import { idSchema, localizedSchema } from "@docframes/diagram/schema"
import { sourceSchema } from "@docframes/flow/source"
import { CLAIM_LEVELS } from "@docframes/tokens"

/**
 * Docframes Journey schema, version 1. The rules behind it: ai/frames/flow-1/SPEC.md.
 *
 * A journey is data, not code. `world` says what stands where, `parcels` says which rows are drawn,
 * and each station lists `acts`: what happens to the parcels there. The engine works out every pose.
 *
 * Coordinates are metres on the ground, seen from the south-east: +x runs to the lower right,
 * -z to the upper right. Times are story units, counted from the start of the station.
 */

const point = z.tuple([z.number(), z.number()])
/** Start and end, in story units from the start of the station. */
const when = z.tuple([z.number().min(0), z.number().min(0)]).refine(([a, b]) => b > a, "the end comes after the start")

/**
 * Where a parcel goes: "bin-0" (next free slot), "disk-0/3" (slot 3), "bin-0/center",
 * or a spot on a belt: "lane-0/start", "lane-0/end", "lane-0/task-0" (queue in front of that gate or tray), "lane-0/28" (metres).
 */
export const refSchema = z.string().regex(/^[a-z][a-z0-9-]*(\/[a-z0-9-]+)?$/, 'a place id, optionally with a slot: "bin-0" or "disk-0/3"')

/** Orange is missing on purpose: it belongs to the parcel the reader follows. */
export const PARCEL_COLORS = ["blue", "amber", "pink", "teal", "violet", "slate"] as const

const labelSchema = z.object({ text: localizedSchema, /** "{n}" becomes the number of parcels there. */ note: localizedSchema.optional() }).strict()

const placeBase = {
  id: idSchema,
  at: point,
  /** Id of the floor (machine) it stands on. Omit for things outside the cluster. */
  on: idSchema.optional(),
  label: labelSchema.optional(),
  /** Id of the tour step that explains it. Needed for everything a station labels. */
  card: idSchema.optional(),
}

export const placeSchema = z.discriminatedUnion("shape", [
  /** Numbered bin: a partition, shard or bucket. `flat` draws numbered spots on the ground, for rankings. */
  z.object({ ...placeBase, shape: z.literal("bin"), number: z.string().optional(), grid: z.tuple([z.number().int().min(1).max(4), z.number().int().min(1).max(4)]).default([2, 2]), tone: z.enum(["raw", "done", "out"]).default("raw"), flat: z.boolean().default(false), /** Reading leaves a pale copy behind. */ keeps: z.boolean().default(false) }).strict(),
  /** Storehouse: data on disk. Compartments are numbered from the top left. */
  z.object({ ...placeBase, shape: z.literal("shelf"), grid: z.tuple([z.number().int().min(1).max(6), z.number().int().min(1).max(3)]).default([2, 2]), marks: z.array(z.string()).optional(), name: z.string().optional(), keeps: z.boolean().default(true) }).strict(),
  /** Tray on legs: data in memory. Stands over a belt; `depth` is how far it reaches along z. */
  z.object({ ...placeBase, shape: z.literal("tray"), depth: z.number().min(2).default(2.9) }).strict(),
  /** Gate: one unit of execution. */
  z.object({ ...placeBase, shape: z.literal("gate") }).strict(),
  /** Control tower: gives orders, and never stands on the route of the main data. */
  z.object({ ...placeBase, shape: z.literal("tower") }).strict(),
  /** Information board: metadata only. Rows change with the act "note". */
  z.object({ ...placeBase, shape: z.literal("panel"), title: localizedSchema, rows: z.array(z.tuple([localizedSchema, localizedSchema])).min(1).max(4) }).strict(),
  /** Warning light. */
  z.object({ ...placeBase, shape: z.literal("lamp") }).strict(),
  /** The answer, for the ending only. Slots run down the first column, then the next. */
  z.object({ ...placeBase, shape: z.literal("report"), title: localizedSchema, columns: z.array(localizedSchema).min(1).max(2), rows: z.number().int().min(1).max(2).default(2) }).strict(),
])
export type Place = z.output<typeof placeSchema>

const worldSchema = z
  .object({
    /** Machines. A floor is one or more rectangles [x0, z0, x1, z1]; the gap between floors is the network. */
    floors: z.array(z.object({ id: idSchema, name: z.string(), rects: z.array(z.tuple([z.number(), z.number(), z.number(), z.number()])).min(1), names: z.array(point).default([]), label: labelSchema.optional(), card: idSchema.optional() }).strict()),
    places: z.array(placeSchema).min(2),
    /** Conveyor belts stay on one machine. Corners are right angles. */
    belts: z.array(z.object({ id: idSchema, points: z.array(point).min(2) }).strict()).default([]),
    /** Trucks are the only way between two machines. Each makes one trip. */
    trucks: z.array(z.object({ id: idSchema, from: point, to: point, label: labelSchema.optional(), card: idSchema.optional() }).strict()).default([]),
    /** Background only: no labels and no meaning. */
    scenery: z
      .object({
        shop: z.object({ text: z.string(), at: point }).strict().optional(),
        /** x, z, size */
        trees: z.array(z.tuple([z.number(), z.number(), z.number()])).default([]),
        /** x, z, width, height, depth */
        houses: z.array(z.tuple([z.number(), z.number(), z.number(), z.number(), z.number()])).default([]),
        pads: z.array(z.tuple([z.number(), z.number(), z.number(), z.number()])).default([]),
      })
      .strict()
      .prefault({}),
  })
  .strict()

/** What is printed on a parcel. Two or three real values. */
export const faceSchema = z
  .object({
    tag: localizedSchema,
    side: localizedSchema.optional(),
    value: localizedSchema.optional(),
    note: localizedSchema.optional(),
    /** Instead of a value: a small table. */
    lines: z.array(localizedSchema).max(4).optional(),
  })
  .strict()
export type Face = z.output<typeof faceSchema>

const parcelSchema = z
  .object({
    id: idSchema,
    face: faceSchema,
    color: z.enum(PARCEL_COLORS).default("slate"),
    /** Where it lies at the start. Parcels made by "merge" or "split" have none. */
    home: refSchema.optional(),
    /** Used to prove that merging loses nothing. */
    amount: z.number().optional(),
    /** false for reference data that is not one of the rows "{left}" counts. */
    counted: z.boolean().default(true),
    scale: z.number().min(0.5).max(2).default(1),
    /** Shown over the parcel while the reader follows it. */
    label: labelSchema.optional(),
  })
  .strict()

const base = { t: when, /** Story units between one parcel and the next. 0 = all at once. */ each: z.number().min(0).default(0) }
const who = z.array(idSchema).min(1)

/** The twelve motions of the spec. `wait` needs no act: parcels queue when they stop on a belt. */
export const actSchema = z.discriminatedUnion("do", [
  z.object({ do: z.literal("move"), who, /** One place for all, or one per parcel (a split by key). */ to: z.union([refSchema, z.record(idSchema, refSchema)]), ...base }).strict(),
  z.object({ do: z.literal("pass"), who, through: idSchema, to: refSchema, /** Parcels this gate rejects, and the bin they land in. */ drop: z.array(idSchema).default([]), out: refSchema.optional(), /** New print, per parcel. */ stamp: z.record(idSchema, faceSchema.partial()).optional(), ...base }).strict(),
  z.object({ do: z.literal("ship"), who, truck: idSchema, to: z.union([refSchema, z.record(idSchema, refSchema)]), ...base }).strict(),
  z.object({ do: z.literal("copy"), who: idSchema, /** New parcel id → where it goes. */ to: z.record(idSchema, refSchema), /** New parcel id → truck, when it crosses to another machine. */ via: z.record(idSchema, idSchema).optional(), /** The original is gone afterwards. */ gone: z.boolean().default(false), /** The copy the reader follows from here on. */ lead: idSchema.optional(), ...base }).strict(),
  z.object({ do: z.literal("stamp"), who, face: faceSchema.partial(), ...base }).strict(),
  z.object({ do: z.literal("merge"), at: idSchema, into: z.array(z.object({ id: idSchema, from: who, slot: z.string().optional() }).strict()).min(1), ...base }).strict(),
  z.object({ do: z.literal("split"), who: idSchema, into: z.record(idSchema, refSchema), ...base }).strict(),
  z.object({ do: z.literal("sort"), at: idSchema, /** First parcel ends in the first slot. */ order: who, ...base }).strict(),
  z.object({ do: z.literal("drop"), who, to: refSchema, ...base }).strict(),
  z.object({ do: z.literal("signal"), from: idSchema, to: z.array(idSchema).min(1), t: when }).strict(),
  z.object({ do: z.literal("note"), panel: idSchema, row: z.number().int().min(0), value: localizedSchema, t: when }).strict(),
  z.object({ do: z.literal("lamp"), who: idSchema, state: z.enum(["ok", "warn", "error"]), t: when }).strict(),
  /** A floor or place goes dark, with everything on it. `until` brings it back. */
  z.object({ do: z.literal("fail"), what: idSchema, t: when, until: z.number().optional() }).strict(),
  z.object({ do: z.literal("lead"), who: idSchema, t: when }).strict(),
])
export type Act = z.output<typeof actSchema>

/** Give `see` and the engine frames those things, or give the exact shot. */
const shotSchema = z
  .object({ see: z.array(idSchema).min(1).optional(), at: z.tuple([z.number(), z.number(), z.number()]).optional(), /** Metres across the screen. */ w: z.number().min(6).optional() })
  .strict()
  .refine((s) => s.see || (s.at && s.w), 'give "see", or both "at" and "w"')
export type Shot = z.output<typeof shotSchema>

/** Plain text (blank line = new paragraph, `code`, **strong**) or one of these. */
export const blockSchema = z.union([
  localizedSchema,
  z.object({ quote: localizedSchema }).strict(),
  z.object({ code: z.string() }).strict(),
  z.object({ table: z.object({ caption: localizedSchema.optional(), columns: z.array(localizedSchema), rows: z.array(z.array(localizedSchema)), /** Row of the parcel the reader follows. */ hero: z.number().int().optional() }).strict() }).strict(),
  /** Label and value pairs. */
  z.object({ facts: z.array(z.tuple([localizedSchema, localizedSchema])) }).strict(),
  /** Where the picture or the example is not how it really works. */
  z.object({ limit: localizedSchema }).strict(),
  z.object({ muted: localizedSchema }).strict(),
])
export type Block = z.output<typeof blockSchema>

const sheetSchema = z.object({ title: localizedSchema, blocks: z.array(blockSchema).min(1), claim: z.enum(CLAIM_LEVELS).optional(), sources: z.array(sourceSchema).min(1).optional() }).strict()
export type Sheet = z.output<typeof sheetSchema>

const stationSchema = z
  .object({
    id: idSchema,
    /** One or two words for the rail. */
    name: localizedSchema,
    /** A conclusion, not a topic. */
    title: localizedSchema,
    body: localizedSchema,
    /** The one new term, after the reader has seen the thing. */
    term: localizedSchema.optional(),
    /** At most one big number. "{left}" counts the parcels not rejected yet. */
    figure: z.union([z.object({ value: localizedSchema, text: localizedSchema }).strict(), z.object({ sum: z.array(z.string()).min(2), total: z.string() }).strict()]).optional(),
    side: z.enum(["left", "right"]).default("left"),
    /** Story units. One unit is about an eighth of a screen of scrolling. */
    length: z.number().min(8).max(60),
    /** When the words appear. */
    enter: z.number().min(0).optional(),
    camera: z.union([shotSchema, z.array(z.object({ t: z.number().min(0), shot: shotSchema }).strict()).min(1)]),
    /** The camera rides with the hero before the words appear. */
    follow: z.boolean().default(true),
    /** Station number painted on the ground. */
    mark: point.optional(),
    labels: z.array(z.union([idSchema, z.object({ id: idSchema, note: localizedSchema.optional() }).strict()])).default([]),
    acts: z.array(actSchema).default([]),
    /** One value per meter field, in the same order. */
    meter: z.array(localizedSchema),
    more: sheetSchema.optional(),
  })
  .strict()
export type Station = z.output<typeof stationSchema>

const stepBase = {
  id: idSchema,
  name: localizedSchema,
  title: localizedSchema,
  /** The moment of the flow shown behind the card, so the thing is at work. */
  when: z.object({ station: idSchema, t: z.number().min(0) }).strict(),
  camera: shotSchema,
  labels: z.array(idSchema).default([]),
}

export const journeySchema = z
  .object({
    schemaVersion: z.literal(1),
    kind: z.literal("journey"),
    id: idSchema,
    title: localizedSchema,
    /** Short name in the header, usually the technology. */
    brand: z.string(),
    summary: localizedSchema,
    mode: z.enum(["batch", "stream"]),
    /** The parcel the reader follows, and the tour step that explains it. */
    hero: z.object({ parcel: idSchema, card: idSchema }).strict(),
    world: worldSchema,
    parcels: z.array(parcelSchema).min(1),
    meter: z.array(localizedSchema).min(1).max(6),
    brief: z.array(z.object({ ...stepBase, blocks: z.array(blockSchema).min(1), /** The reader's guess is asked here. */ guess: z.boolean().default(false) }).strict()).min(1),
    tour: z
      .array(z.object({ ...stepBase, what: localizedSchema, role: localizedSchema, why: localizedSchema, not: localizedSchema.optional(), facts: z.array(localizedSchema).default([]), /** Draws a ring on the ground around it. */ ring: z.tuple([z.number(), z.number(), z.number()]).optional() }).strict())
      .min(1),
    guess: z.object({ options: z.array(localizedSchema).min(2).max(4), answer: z.number().int().min(0), /** Said at the end: without a guess, then one line per option. */ silent: localizedSchema, replies: z.array(localizedSchema) }).strict().optional(),
    /** First = opening, last = ending, between them 4 to 8 stations. */
    stations: z.array(stationSchema).min(3),
    profile: sheetSchema,
  })
  .strict()

export type JourneyInput = z.input<typeof journeySchema>
export type Journey = z.output<typeof journeySchema>
