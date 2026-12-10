import { DocframesValidationError } from "@docframes/diagram/schema"
import { closest, fromZod, type Issue } from "@docframes/diagram/validate"
import type { Localized } from "@docframes/i18n"
import { journeySchema, type Journey, type JourneyInput } from "./schema"
import { compile } from "./timeline"

const list = (ids: readonly string[]) => `${ids.slice(0, 14).join(", ")}${ids.length > 14 ? ", …" : ""}`
const texts = (value: Localized): string[] => (typeof value === "string" ? [value] : [value.vi, value.en])
const words = (value: Localized) => Math.max(...texts(value).map((x) => x.replace(/[`*]/g, "").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length))

/** Typed helper for `*.journey.ts` files. */
export function defineJourney(input: JourneyInput): Journey {
  const target = `journey "${(input as { id?: string }).id ?? "?"}"`
  const parsed = journeySchema.safeParse(input)
  if (!parsed.success) throw new DocframesValidationError(target, fromZod(parsed.error, input))
  const issues = checkJourney(parsed.data)
  if (issues.length) throw new DocframesValidationError(target, issues)
  return parsed.data
}

/** The list a site exports from src/visuals/journeys.ts. */
export function defineJourneys(journeys: readonly Journey[]): Record<string, Journey> {
  const out: Record<string, Journey> = {}
  for (const journey of journeys) {
    if (out[journey.id]) throw new DocframesValidationError(`journey "${journey.id}"`, [{ path: "id", message: "Two journeys share this id." }])
    out[journey.id] = journey
  }
  return out
}

/** Errors: the picture would be broken or say something false. */
export function checkJourney(journey: Journey): Issue[] {
  const { world } = journey
  const issues: Issue[] = []
  const bad = (path: string, message: string, hint?: string) => void issues.push({ path, message, hint })

  const things = new Map<string, { label?: unknown; card?: string }>()
  for (const [kind, items] of Object.entries({ floors: world.floors, places: world.places, belts: world.belts, trucks: world.trucks }) as [string, { id: string; label?: unknown; card?: string }[]][])
    items.forEach((x, i) => (things.has(x.id) ? bad(`world.${kind}[${i}].id`, `Duplicate id "${x.id}".`, "Floors, places, belts and trucks share one list of ids.") : things.set(x.id, x)))
  const unique = (path: string, ids: string[]) => ids.forEach((id, i) => ids.indexOf(id) !== i && bad(`${path}[${i}].id`, `Duplicate id "${id}".`))
  unique("parcels", journey.parcels.map((p) => p.id))
  unique("stations", [...journey.brief, ...journey.tour, ...journey.stations].map((s) => s.id))

  const floors = world.floors.map((f) => f.id)
  const cards = journey.tour.map((c) => c.id)
  const need = (path: string, id: string, ids: readonly string[], what: string) => {
    if (ids.includes(id)) return
    const guess = closest(id, ids)
    bad(path, `Unknown ${what} "${id}".`, `${guess ? `Did you mean "${guess}"? ` : ""}Valid: ${list(ids)}.`)
  }
  world.places.forEach((p, i) => p.on && need(`world.places[${i}].on`, p.on, floors, "floor"))
  for (const [id, thing] of things) if (thing.card) need(`world (${id}).card`, thing.card, cards, "tour step")
  need("hero.card", journey.hero.card, cards, "tour step")

  world.belts.forEach((belt, i) => {
    const path = `world.belts[${i}].points`
    belt.points.forEach(([x, z], j) => {
      const next = belt.points[j + 1]
      if (!next) return
      const len = Math.abs(next[0] - x) + Math.abs(next[1] - z)
      if (next[0] !== x && next[1] !== z) bad(path, `Belt "${belt.id}" runs diagonally between points ${j} and ${j + 1}.`, "Change x or z, not both.")
      else if (len < 2 + 2.6 * (Number(j > 0) + Number(j + 2 < belt.points.length))) bad(path, `Belt "${belt.id}" is too short between points ${j} and ${j + 1}.`, "Allow 2 m, plus 2.6 m for each corner at its ends.")
    })
    const crossed = world.floors.filter((f) => f.rects.some(([x0, z0, x1, z1]) => belt.points.some(([x, z], j) => {
      const [nx, nz] = belt.points[j + 1] ?? [x, z]
      return Math.max(x, nx) > x0 && Math.min(x, nx) < x1 && Math.max(z, nz) > z0 && Math.min(z, nz) < z1
    })))
    if (crossed.length > 1) bad(path, `Belt "${belt.id}" runs over ${crossed.map((f) => f.id).join(" and ")}.`, "A belt stays on one machine. Use a truck between machines.")
  })

  const known = [...things.keys()]
  const label = (path: string, id: string) => {
    if (id === "hero") return
    need(path, id, known, "thing to label")
    const thing = things.get(id)
    if (thing && !thing.label) bad(path, `"${id}" has no label.`, "Give it label: { text: ... } in world.")
    if (thing?.label && !thing.card) bad(path, `"${id}" is labelled but no card explains it.`, `Set its card to a tour step: ${list(cards)}.`)
  }
  const shot = (path: string, see: string[] | undefined) => see?.forEach((id) => need(`${path}.see`, id, known, "thing to frame"))
  const stationIds = journey.stations.map((s) => s.id)
  for (const [key, steps] of [["brief", journey.brief], ["tour", journey.tour]] as const)
    steps.forEach((step, i) => {
      need(`${key}[${i}].when.station`, step.when.station, stationIds, "station")
      step.labels.forEach((id) => label(`${key}[${i}].labels`, id))
      shot(`${key}[${i}].camera`, step.camera.see)
    })
  journey.stations.forEach((station, i) => {
    const path = `stations[${i}]`
    station.labels.forEach((x) => label(`${path}.labels`, typeof x === "string" ? x : x.id))
    if (Array.isArray(station.camera)) station.camera.forEach((c) => shot(`${path}.camera`, c.shot.see))
    else shot(`${path}.camera`, station.camera.see)
    if (station.meter.length !== journey.meter.length) bad(`${path}.meter`, `${station.meter.length} value(s) for ${journey.meter.length} field(s).`, 'Every station fills every field. Write "Chưa có" / "None yet" when there is nothing.')
    if (station.acts.some((act) => act.do === "fail") && !texts(station.title).every((x) => /^(Nếu|If)\b/i.test(x) || /^Nếu /.test(x))) bad(`${path}.title`, "Something fails here, but the title reads like a fact.", 'An incident is hypothetical: start the title with "Nếu" / "If".')
  })

  const { guess } = journey
  if (journey.brief.some((b) => b.guess) !== Boolean(guess)) bad("guess", "The question and the brief step that asks it go together.", "Set guess on the journey and guess: true on one brief step, or neither.")
  if (guess && (guess.answer >= guess.options.length || guess.replies.length !== guess.options.length)) bad("guess", "`answer` must be an option, and `replies` needs one line per option.")

  if (!issues.length) issues.push(...compile(journey).issues)
  return issues
}

/** Warnings: limits of the frame (SPEC section 9) and missing evidence. */
export function adviseJourney(journey: Journey): Issue[] {
  const notes: Issue[] = []
  const note = (path: string, message: string, hint?: string) => void notes.push({ path, message, hint })
  const middle = journey.stations.length - 2
  if (middle < 4 || middle > 8) note("stations", `${middle} stations between the opening and the ending.`, "Keep it between 4 and 8.")
  const drawn = journey.parcels.filter((p) => p.home && p.counted).length
  if (drawn < 6 || drawn > 15) note("parcels", `${drawn} parcels at the start.`, "6 to 15 are easy to follow.")
  if (journey.tour.length < 5 || journey.tour.length > 7) note("tour", `${journey.tour.length} components introduced.`, "Keep it between 5 and 7.")
  journey.stations.forEach((station, i) => {
    const path = `stations[${i}]`
    if (words(station.title) > 10) note(`${path}.title`, `${words(station.title)} words.`, "At most 10.")
    if (words(station.body) > 45) note(`${path}.body`, `${words(station.body)} words.`, 'At most 45. Move the rest to "more".')
    if (i && i < journey.stations.length - 1) {
      if (!station.more) note(`${path}.more`, "Nothing to read deeper.", "Explain the mechanism, the numbers and where the metaphor is wrong.")
      if (!station.acts.length) note(`${path}.acts`, "Nothing happens at this station.")
    }
    if (station.more && !station.more.claim) note(`${path}.more.claim`, "No claim level.", "Add measured, release-notes, illustration or background.")
    if (station.more && !station.more.sources) note(`${path}.more.sources`, "No source.", "Name the document or the lab.")
  })
  if (!journey.profile.sources) note("profile.sources", "No source.", "Name the document or the lab.")
  if (!JSON.stringify(journey.stations).includes('"limit"')) note("stations", "No station says where the metaphor is wrong.", "Add a { limit: ... } block to a \"more\" sheet.")
  const hero = journey.stations.flatMap((s) => s.acts).some((act) => (act.do === "drop" && act.who.includes(journey.hero.parcel)) || (act.do === "pass" && act.drop.includes(journey.hero.parcel)))
  if (hero) note("hero.parcel", "The followed parcel is rejected on the way.", "Pick one that reaches the ending.")
  return notes
}
