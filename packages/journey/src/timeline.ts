import type { Issue } from "@docframes/diagram/validate"
import type { Act, Face, Journey, Place, Shot } from "./schema"

/**
 * Turns a journey into tracks: where every parcel, truck, light and number is at story time s.
 * No three.js here, so the CLI and the tests can run it. Everything is a pure function of s,
 * which is what lets the reader scroll backwards.
 */

export type Vec = [number, number, number]
/** p: middle of the underside. tilt: 0 lies flat, 1 stands up facing the reader. k: size. */
export type Pose = { p: Vec; yaw: number; tilt: number; k: number }

export const BELT_Y = 0.8
export const PARCEL = { w: 1.3, h: 0.26, d: 0.98 }
const CORNER = 2.6
const GAP = 1.6

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
export const ease = (v: number) => {
  const t = clamp01(v)
  return t * t * t * (t * (t * 6 - 15) + 10)
}
export const span = (s: number, a: number, b: number) => (b <= a ? (s >= b ? 1 : 0) : clamp01((s - a) / (b - a)))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const mixVec = (a: Vec, b: Vec, t: number): Vec => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

// ---- belts

export type BeltPath = { id: string; length: number; at: (d: number) => Pose; nearest: (x: number, z: number) => number }

export function beltPath(id: string, points: readonly (readonly [number, number])[]): BeltPath {
  type Part = { length: number; at: (d: number) => [number, number, number, number] }
  const parts: Part[] = []
  let [px, pz] = points[0]!
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i]!
    const before = points[i - 1]!
    const full = Math.hypot(x - before[0], z - before[1])
    const dx = (x - before[0]) / full
    const dz = (z - before[1]) / full
    const after = points[i + 1]
    const cut = after ? CORNER : 0
    const [sx, sz] = [px, pz]
    const ex = x - dx * cut
    const ez = z - dz * cut
    const length = Math.hypot(ex - sx, ez - sz)
    parts.push({ length, at: (d) => [sx + dx * d, sz + dz * d, dx, dz] })
    if (after) {
      const n = Math.hypot(after[0] - x, after[1] - z)
      const ox = (after[0] - x) / n
      const oz = (after[1] - z) / n
      parts.push({
        length: (CORNER * Math.PI) / 2,
        at: (d) => {
          const a = d / CORNER
          const c = Math.cos(a)
          const s = Math.sin(a)
          return [ex + ox * CORNER * (1 - c) + dx * CORNER * s, ez + oz * CORNER * (1 - c) + dz * CORNER * s, dx * c + ox * s, dz * c + oz * s]
        },
      })
      px = x + ox * CORNER
      pz = z + oz * CORNER
    }
  }
  const length = parts.reduce((sum, p) => sum + p.length, 0)
  const at = (d: number): Pose => {
    let rest = Math.min(length, Math.max(0, d))
    const part = parts.find((p, i) => rest <= p.length || i === parts.length - 1 || ((rest -= p.length), false))!
    const [x, z, dx, dz] = part.at(rest)
    return { p: [x, BELT_Y, z], yaw: Math.atan2(-dz, dx), tilt: 0, k: 1 }
  }
  const nearest = (x: number, z: number) => {
    let best = 0
    let score = Infinity
    for (let d = 0; d <= length; d += 0.05) {
      const { p } = at(d)
      const far = Math.hypot(p[0] - x, p[2] - z)
      if (far < score) [best, score] = [d, far]
    }
    return best
  }
  return { id, length, at, nearest }
}

// ---- places and their slots

export function slotCount(place: Place): number {
  if (place.shape === "bin" || place.shape === "shelf") return place.grid[0] * place.grid[1]
  if (place.shape === "report") return place.columns.length * place.rows
  return place.shape === "panel" || place.shape === "lamp" ? 0 : 1
}

/** `again` counts earlier parcels in the same slot: the next one stands a little behind. */
export function slotPose(place: Place, slot: number | "center", again = 0): Pose {
  const [x, z] = place.at
  const flat = (p: Vec, k = 1): Pose => ({ p, yaw: 0, tilt: 0, k })
  if (place.shape === "bin") {
    const [cols, rows] = place.grid
    const c = slot === "center" ? (cols - 1) / 2 : slot % cols
    const r = slot === "center" ? (rows - 1) / 2 : Math.floor(slot / cols)
    if (place.flat) return flat([x + (c - (cols - 1) / 2) * 2.8, 0.14, z - (r - (rows - 1) / 2) * 2.1], 1.55)
    return flat([x + (c - (cols - 1) / 2) * 1.44, 0.75, z - (r - (rows - 1) / 2) * 1.08])
  }
  if (place.shape === "shelf") {
    const [cols, rows] = place.grid
    const i = slot === "center" ? 0 : slot
    return { p: [x + ((i % cols) - (cols - 1) / 2) * 1.72 + again * 0.14, 0.86 + (rows - 1 - Math.floor(i / cols)) * 1.26 + again * 0.1, z + 0.5 - again * 0.34], yaw: 0, tilt: 1, k: 1 }
  }
  if (place.shape === "report") {
    const i = slot === "center" ? 0 : slot
    const row = i % place.rows
    return { p: [x + (Math.floor(i / place.rows) - (place.columns.length - 1) / 2) * 4.3, 3.75 - row * 1.7, z + 0.42], yaw: 0, tilt: 1, k: row ? 1.32 : 1.62 }
  }
  if (place.shape === "tray") return flat([x, 2.62, z])
  if (place.shape === "tower") return flat([x, 6.3, z], 0.5)
  return flat([x, BELT_Y, z])
}

// ---- tracks

type Stop = { belt: string; d: number } | { belt?: undefined; place: string; pose: (s: number) => Pose }
type Seg = { a: number; b: number; to: Stop; lift: number; shrink?: boolean }
export type Track = {
  id: string
  home: Stop
  /** Story time it comes into being, or -Infinity. */
  born: [number, number] | null
  gone: number | null
  segs: Seg[]
  faces: { s: number; face: Face }[]
  grey: { a: number; b: number; until?: number }[]
  /** Pale prints left where it was read from. */
  ghosts: { s: number; pose: Pose; face: Face }[]
  copy: boolean
  color: Journey["parcels"][number]["color"]
  scale: number
  dropped: number | null
}

export type Trip = { truck: string; a: number; b: number }
export type Timeline = {
  end: number
  /** When each station starts, shows its words, rests and ends. */
  stops: { id: string; start: number; from: number; to: number; at: number }[]
  belts: Map<string, BeltPath>
  tracks: Map<string, Track>
  trips: Map<string, Trip>
  /** Moments a parcel is inside a gate. */
  visits: Map<string, number[]>
  signals: { from: string; to: string[]; a: number; b: number }[]
  notes: { panel: string; row: number; value: import("@docframes/i18n").Localized; s: number }[]
  lamps: { id: string; state: "ok" | "warn" | "error"; a: number; b: number }[]
  fails: { what: string; a: number; b: number; until?: number }[]
  leads: { id: string; a: number; b: number }[]
  issues: Issue[]
}

const hop = (from: Pose, to: Pose, t: number, lift: number): Pose => {
  const p = mixVec(from.p, to.p, t)
  p[1] += Math.sin(Math.PI * t) * lift
  return { p, yaw: mix(from.yaw, to.yaw, t), tilt: mix(from.tilt, to.tilt, t), k: mix(from.k, to.k, t) }
}

export function poseOf(tl: Timeline, track: Track, s: number): Pose {
  const read = (stop: Stop): Pose => (stop.belt !== undefined ? tl.belts.get(stop.belt)!.at(stop.d) : stop.pose(s))
  let stop = track.home
  let pose = read(stop)
  for (const seg of track.segs) {
    if (s <= seg.a) break
    const t = ease(span(s, seg.a, seg.b))
    if (stop.belt !== undefined && seg.to.belt === stop.belt) pose = tl.belts.get(stop.belt)!.at(mix(stop.d, seg.to.d, t))
    else pose = hop(pose, read(seg.to), t, seg.lift)
    if (seg.shrink) pose.k *= 1 - ease(span(t, 0.75, 1))
    stop = seg.to
  }
  const born = track.born ? ease(span(s, ...track.born)) : 1
  const gone = track.gone !== null && s >= track.gone ? 0 : 1
  return { ...pose, k: pose.k * born * gone }
}

/** Place a parcel rests in at s, or null while it travels. */
export function placeOf(track: Track, s: number): string | null {
  if ((track.born && s < track.born[1]) || (track.gone !== null && s >= track.gone)) return null
  let stop = track.home
  for (const seg of track.segs) {
    if (s <= seg.a) break
    if (s < seg.b - 0.4) return null
    stop = seg.to
  }
  return stop.belt === undefined ? stop.place : null
}

export const countAt = (tl: Timeline, place: string, s: number) => [...tl.tracks.values()].filter((t) => placeOf(t, s) === place).length
export const faceAt = (track: Track, s: number) => track.faces.reduce((i, f, j) => (s >= f.s ? j : i), 0)
const dim = (list: { a: number; b: number; until?: number }[], s: number) =>
  list.reduce((most, f) => Math.max(most, span(s, f.a, f.b) * (f.until === undefined ? 1 : 1 - span(s, f.until, f.until + 2))), 0)
export const greyOf = (track: Track, s: number) => dim(track.grey, s)
export const darkOf = (tl: Timeline, what: string, s: number) => dim(tl.fails.filter((f) => f.what === what), s)

export function truckAt(tl: Timeline, journey: Journey, id: string, s: number): Vec {
  const truck = journey.world.trucks.find((t) => t.id === id)!
  const trip = tl.trips.get(id)
  const t = trip ? ease(span(s, trip.a, trip.b)) : 0
  return [mix(truck.from[0], truck.to[0], t), 0, mix(truck.from[1], truck.to[1], t)]
}

/** The followed parcel: its position glides from one parcel to the next when the part is handed over. */
export function leadAt(tl: Timeline, s: number): { id: string; p: Vec; on: string | null } {
  let id = tl.leads[0]!.id
  let p = poseOf(tl, tl.tracks.get(id)!, s).p
  for (const lead of tl.leads.slice(1)) {
    if (s <= lead.a) break
    const t = ease(span(s, lead.a, lead.b))
    p = mixVec(p, poseOf(tl, tl.tracks.get(lead.id)!, s).p, t)
    if (t > 0.5) id = lead.id
  }
  return { id, p, on: placeOf(tl.tracks.get(id)!, s) }
}

export function compile(journey: Journey): Timeline {
  const { world } = journey
  const issues: Issue[] = []
  const places = new Map(world.places.map((p) => [p.id, p]))
  const belts = new Map(world.belts.map((b) => [b.id, beltPath(b.id, b.points)]))
  const trucks = new Map(world.trucks.map((t) => [t.id, t]))
  const tl: Timeline = {
    end: 0, stops: [], belts, tracks: new Map(), trips: new Map(), visits: new Map(), signals: [], notes: [], lamps: [], fails: [], leads: [{ id: journey.hero.parcel, a: -1, b: 0 }], issues,
  }
  const bad = (path: string, message: string, hint?: string) => void issues.push({ path, message, hint })
  const known = (map: ReadonlyMap<string, unknown>) => `Valid: ${[...map.keys()].join(", ") || "none"}.`

  const taken = new Map<string, number>()
  /** A slot of a place. Without a number: the next free one. */
  const settle = (ref: string, path: string): { stop: Stop; place?: Place } | null => {
    const [id, part] = ref.split("/") as [string, string | undefined]
    const belt = belts.get(id)
    if (belt) {
      if (part === "start") return { stop: { belt: id, d: 0.7 } }
      if (part === "end") return { stop: { belt: id, d: belt.length - 0.8 } }
      if (part && /^\d+$/.test(part)) return Number(part) < belt.length ? { stop: { belt: id, d: Number(part) } } : (bad(path, `Belt "${id}" is ${belt.length.toFixed(0)} m long.`), null)
      const gate = part ? places.get(part) : undefined
      if (!gate) return bad(path, `"${ref}" is not a spot on belt "${id}".`, `Use "${id}/start", "${id}/end", "${id}/<gate or tray>" or metres from the start: "${id}/12".`), null
      return { stop: { belt: id, d: belt.nearest(...gate.at) - (gate.shape === "tray" ? 1.9 : 2.6) } }
    }
    const place = places.get(id)
    if (!place) return bad(path, `Unknown place "${id}".`, `Valid: ${[...places.keys(), ...belts.keys()].join(", ")}.`), null
    const count = slotCount(place)
    let slot: number | "center" = part === "center" ? "center" : part === undefined ? -1 : Number(part)
    if (count === 0 || Number.isNaN(slot)) return bad(path, `"${ref}" cannot hold a parcel.`), null
    let again = 0
    if (slot === -1) {
      slot = taken.get(id) ?? 0
      taken.set(id, slot + 1)
      if (count === 1) slot = 0
    } else {
      const key = `${id}/${slot}`
      again = taken.get(key) ?? 0
      taken.set(key, again + 1)
    }
    if (slot !== "center" && slot >= count) return bad(path, `"${id}" has ${count} slot(s); this is parcel number ${slot + 1}.`, 'Make its "grid" larger, or send fewer parcels.'), null
    const pose = slotPose(place, slot, again)
    return { place, stop: { place: id, pose: () => pose } }
  }

  for (const [i, parcel] of journey.parcels.entries()) {
    const home = parcel.home ? settle(parcel.home, `parcels[${i}].home`) : null
    tl.tracks.set(parcel.id, {
      id: parcel.id,
      home: home?.stop ?? { place: "", pose: () => ({ p: [0, -9, 0], yaw: 0, tilt: 0, k: 1 }) },
      born: parcel.home ? null : [Infinity, Infinity],
      gone: null, segs: [], faces: [{ s: -Infinity, face: parcel.face }], grey: [], ghosts: [], copy: false, color: parcel.color, scale: parcel.scale, dropped: null,
    })
  }
  if (!tl.tracks.has(journey.hero.parcel)) bad("hero.parcel", `Unknown parcel "${journey.hero.parcel}".`, known(tl.tracks))

  const last = (track: Track) => track.segs.at(-1)?.to ?? track.home
  const floorOf = (stop: Stop) => {
    if (stop.belt === undefined) return places.get(stop.place)?.on
    const { p } = belts.get(stop.belt)!.at(stop.d)
    return world.floors.find((f) => f.rects.some(([x0, z0, x1, z1]) => p[0] >= x0 && p[0] <= x1 && p[2] >= z0 && p[2] <= z1))?.id
  }
  const add = (track: Track, seg: Seg, path: string) => {
    const before = track.segs.at(-1)
    if (before && seg.a < before.b - 1e-6) bad(path, `"${track.id}" is still moving: its last move ends at ${before.b.toFixed(1)}, this one starts at ${seg.a.toFixed(1)} (story time).`, "Start later, or make the earlier act shorter.")
    if (track.gone !== null && seg.a >= track.gone) bad(path, `"${track.id}" no longer exists here.`, "It was merged, split or copied with gone: true.")
    const from = last(track)
    // reading never empties a store
    if (from.belt === undefined) {
      const place = places.get(from.place)
      if (place && "keeps" in place && place.keeps) track.ghosts.push({ s: seg.a, pose: from.pose(0), face: track.faces.at(-1)!.face })
    }
    track.segs.push(seg)
  }
  /** Ride to the end of the belt first, or get on at its start, then hop. */
  const go = (track: Track, to: Stop, a: number, b: number, path: string, hopOff = false, lift = 2.2) => {
    const from = last(track)
    const len = b - a
    if (from.belt !== undefined && to.belt !== from.belt && !hopOff) {
      const end = belts.get(from.belt)!.length - 0.8
      if (end - from.d > 0.1) {
        const turn = a + len * 0.45
        add(track, { a, b: turn, to: { belt: from.belt, d: end }, lift: 0 }, path)
        a = turn
      }
    }
    if (to.belt !== undefined && from.belt !== to.belt) {
      const on = a + (b - a) * 0.3
      add(track, { a, b: on, to: { belt: to.belt, d: 0.7 }, lift: 1.6 }, path)
      a = on
    }
    const fa = floorOf(from)
    const fb = floorOf(to)
    if (fa && fb && fa !== fb) bad(path, `"${track.id}" goes from floor "${fa}" to floor "${fb}" without a truck.`, 'Use { do: "ship", truck: ... }. Two floors are two machines; only trucks cross the network.')
    add(track, { a, b, to, lift }, path)
  }
  const ride = (riders: { track: Track; to: Stop }[], truckId: string, a: number, b: number, path: string) => {
    const truck = trucks.get(truckId)
    if (!truck) return bad(`${path}.truck`, `Unknown truck "${truckId}".`, known(trucks))
    if (tl.trips.has(truckId)) return bad(`${path}.truck`, `Truck "${truckId}" already made its trip.`, "Add another truck to world.trucks.")
    if (riders.length > 3) bad(path, `Truck "${truckId}" carries ${riders.length} parcels; 3 fit.`, "Use two trucks.")
    const len = b - a
    const trip = { truck: truckId, a: a + len * 0.28, b: a + len * 0.7 }
    tl.trips.set(truckId, trip)
    const n = Math.hypot(truck.to[0] - truck.from[0], truck.to[1] - truck.from[1])
    const dir = [(truck.to[0] - truck.from[0]) / n, (truck.to[1] - truck.from[1]) / n] as const
    riders.forEach(({ track, to }, i) => {
      const off = (i - (riders.length - 1) / 2) * 1.42
      const seat = (s: number): Pose => {
        const [x, , z] = truckAt(tl, journey, truckId, s)
        return { p: [x + Math.abs(dir[0]) * off, 0.85, z + Math.abs(dir[1]) * off], yaw: 0, tilt: 0, k: 1 }
      }
      add(track, { a, b: a + len * 0.25, to: { place: truckId, pose: seat }, lift: 1.8 }, path)
      add(track, { a: trip.b, b, to, lift: 2.4 }, path)
    })
  }

  let start = 0
  journey.stations.forEach((station, n) => {
    const first = n === 0
    const isLast = n === journey.stations.length - 1
    const enter = first ? 0 : (station.enter ?? station.length * 0.4)
    const end = start + station.length
    const to = isLast ? end : end - 2
    if (enter >= station.length - 4 && !isLast) bad(`stations[${n}].enter`, `The words appear at ${enter} but the station is only ${station.length} long.`, "Leave at least 6 units to read.")
    tl.stops.push({ id: station.id, start, from: start + enter, to, at: first ? 0 : isLast ? end : to - 2 })

    const acts = station.acts.map((act, i) => ({ act, path: `stations[${n}].acts[${i}]` })).sort((x, y) => x.act.t[0] - y.act.t[0])
    for (const { act, path } of acts) run(act, path, start)
    start = end
  })
  tl.end = start

  function run(act: Act, path: string, zero: number) {
    const a = zero + act.t[0]
    const b = zero + act.t[1]
    const each = "each" in act ? act.each : 0
    const find = (id: string, field = "who") => {
      const track = tl.tracks.get(id)
      if (!track) bad(`${path}.${field}`, `Unknown parcel "${id}".`, known(tl.tracks))
      return track
    }
    const finish = b + each * (("who" in act && Array.isArray(act.who) ? act.who.length : 1) - 1)
    const stationEnd = tl.stops.at(-1)!.start + (journey.stations[tl.stops.length - 1]?.length ?? 0)
    if (finish > stationEnd + 1e-6) bad(`${path}.t`, `This act ends at ${(finish - zero).toFixed(1)}, after the station (${(stationEnd - zero).toFixed(1)}).`, "Make the station longer, or the act or its `each` shorter.")
    const target = (to: string | Record<string, string>, id: string) => (typeof to === "string" ? to : to[id])
    const queue = (stop: Stop, i: number): Stop => (stop.belt === undefined ? stop : { belt: stop.belt, d: Math.max(0.7, stop.d - i * GAP) })

    switch (act.do) {
      case "move":
        act.who.forEach((id, i) => {
          const track = find(id)
          const ref = target(act.to, id)
          if (!ref) return bad(`${path}.to`, `No destination for "${id}".`)
          const spot = settle(ref, `${path}.to`)
          if (track && spot) go(track, queue(spot.stop, i), a + i * each, b + i * each, path)
        })
        break
      case "pass": {
        const gate = places.get(act.through)
        if (!gate) return bad(`${path}.through`, `Unknown place "${act.through}".`, known(places))
        for (const id of act.drop) if (!act.who.includes(id)) bad(`${path}.drop`, `"${id}" is dropped but not listed in "who".`)
        if (act.drop.length && !act.out) return bad(`${path}.out`, "Dropped parcels need a bin to land in.", 'Add out: "<bin id>".')
        let line = 0
        act.who.forEach((id, i) => {
          const track = find(id)
          if (!track) return
          const t0 = a + i * each
          const len = b - a
          const inside = t0 + len * 0.4
          const from = last(track)
          const middle: Stop = from.belt !== undefined ? { belt: from.belt, d: belts.get(from.belt)!.nearest(...gate.at) } : { place: gate.id, pose: () => slotPose(gate, 0) }
          go(track, middle, t0, inside, path, true)
          tl.visits.set(gate.id, [...(tl.visits.get(gate.id) ?? []), inside])
          const stamp = act.stamp?.[id]
          if (stamp) track.faces.push({ s: inside, face: { ...track.faces.at(-1)!.face, ...stamp } })
          if (act.drop.includes(id)) {
            const spot = settle(act.out!, `${path}.out`)
            if (!spot) return
            track.dropped = inside
            track.grey.push({ a: inside, b: inside + 1.5 })
            const off = t0 + len * 0.65
            if (middle.belt !== undefined) add(track, { a: inside, b: off, to: { belt: middle.belt, d: middle.d + 3.6 }, lift: 0 }, path)
            go(track, spot.stop, middle.belt !== undefined ? off : inside, t0 + len * 1.1, path, true, 3.2)
          } else {
            const spot = settle(act.to, `${path}.to`)
            if (spot) go(track, queue(spot.stop, line++), inside, t0 + len, path)
          }
        })
        for (const id of Object.keys(act.stamp ?? {})) if (!act.who.includes(id)) bad(`${path}.stamp`, `"${id}" gets a stamp but is not listed in "who".`)
        break
      }
      case "ship": {
        const riders = act.who.flatMap((id) => {
          const track = find(id)
          const ref = target(act.to, id)
          const spot = ref ? settle(ref, `${path}.to`) : (bad(`${path}.to`, `No destination for "${id}".`), null)
          return track && spot ? [{ track, to: spot.stop }] : []
        })
        ride(riders, act.truck, a, b, path)
        break
      }
      case "copy": {
        const source = find(act.who)
        if (!source) return
        Object.entries(act.to).forEach(([id, ref], i) => {
          if (tl.tracks.has(id)) return bad(`${path}.to`, `Parcel "${id}" already exists.`, "A copy needs a new id.")
          const t0 = a + i * each
          const from = last(source)
          const spot = settle(ref, `${path}.to`)
          if (!spot) return
          const copy: Track = { id, home: from, born: [t0, t0 + 0.4], gone: null, segs: [], faces: [{ s: -Infinity, face: source.faces.at(-1)!.face }], grey: [], ghosts: [], copy: true, color: source.color, scale: source.scale, dropped: null }
          tl.tracks.set(id, copy)
          const truck = act.via?.[id]
          if (truck) ride([{ track: copy, to: spot.stop }], truck, t0, b + i * each, path)
          else go(copy, spot.stop, t0, b + i * each, path)
          copy.ghosts = []
        })
        if (act.gone) source.gone = a + 0.4
        if (act.lead) {
          if (!(act.lead in act.to)) bad(`${path}.lead`, `"${act.lead}" is not one of the copies.`)
          else tl.leads.push({ id: act.lead, a, b: a + 0.5 })
        }
        break
      }
      case "stamp":
        act.who.forEach((id, i) => {
          const track = find(id)
          if (track) track.faces.push({ s: a + i * each, face: { ...track.faces.at(-1)!.face, ...act.face } })
        })
        break
      case "merge": {
        const place = places.get(act.at)
        if (!place) return bad(`${path}.at`, `Unknown place "${act.at}".`, known(places))
        act.into.forEach((into, i) => {
          const result = find(into.id, `into[${i}].id`)
          if (!result) return
          const t0 = a + i * each
          const t1 = b + i * each
          const slot = into.slot ?? (act.into.length === 1 ? "center" : String(i))
          const pose = slotPose(place, slot === "center" ? "center" : Number(slot))
          const stop: Stop = { place: place.id, pose: () => pose }
          if (result.born?.[0] !== Infinity) bad(`${path}.into[${i}]`, `"${into.id}" already exists.`, 'Declare it in "parcels" without a "home".')
          result.home = stop
          result.born = [mix(t0, t1, 0.55), t1]
          let sum = 0
          for (const id of into.from) {
            const track = find(id, `into[${i}].from`)
            if (!track) continue
            const here = last(track)
            if (here.belt !== undefined || here.place !== place.id) bad(`${path}.into[${i}].from`, `"${id}" is not in "${place.id}" when the merge starts.`, "Only things in the same place can be combined.")
            add(track, { a: t0, b: t1, to: stop, lift: 0.7, shrink: true }, path)
            track.gone = t1
            sum += journey.parcels.find((p) => p.id === id)?.amount ?? NaN
            if (tl.leads.at(-1)!.id === id) tl.leads.push({ id: into.id, a: mix(t0, t1, 0.6), b: t1 })
          }
          const total = journey.parcels.find((p) => p.id === into.id)?.amount
          if (total !== undefined && !Number.isNaN(sum) && Math.abs(sum - total) > 1e-9) bad(`${path}.into[${i}]`, `"${into.id}" says ${total}, but its parts add up to ${sum}.`, "Nothing may appear or disappear in a merge. Check the amounts.")
        })
        break
      }
      case "split": {
        const source = find(act.who)
        if (!source) return
        const from = last(source)
        Object.entries(act.into).forEach(([id, ref], i) => {
          const part = find(id, "into")
          const spot = settle(ref, `${path}.into`)
          if (!part || !spot) return
          part.home = from
          part.born = [a, a + 0.5]
          go(part, spot.stop, a + i * each, b + i * each, path)
          if (tl.leads.at(-1)!.id === act.who && i === 0) tl.leads.push({ id, a, b: a + 0.5 })
        })
        source.gone = a + 0.5
        break
      }
      case "sort": {
        const place = places.get(act.at)
        if (!place) return bad(`${path}.at`, `Unknown place "${act.at}".`, known(places))
        act.order.forEach((id, i) => {
          const track = find(id, "order")
          if (!track) return
          const here = last(track)
          if (here.belt !== undefined || here.place !== place.id) bad(`${path}.order`, `"${id}" is not in "${place.id}".`)
          const pose = slotPose(place, i)
          const still = here.belt === undefined && here.pose(0).p.every((v, j) => Math.abs(v - pose.p[j]!) < 0.01)
          add(track, { a: a + i * each, b: b + i * each, to: { place: place.id, pose: () => pose }, lift: still ? 0 : 0.9 + i * 0.9 }, path)
        })
        break
      }
      case "drop":
        act.who.forEach((id, i) => {
          const track = find(id)
          const spot = settle(act.to, `${path}.to`)
          if (!track || !spot) return
          const t0 = a + i * each
          track.dropped = t0
          track.grey.push({ a: t0, b: t0 + 1.5 })
          go(track, spot.stop, t0 + 0.2, b + i * each, path, true)
        })
        break
      case "signal":
        for (const id of [act.from, ...act.to]) if (!places.has(id)) bad(path, `Unknown place "${id}".`, known(places))
        tl.signals.push({ from: act.from, to: act.to, a, b })
        break
      case "note": {
        const panel = places.get(act.panel)
        if (panel?.shape !== "panel") return bad(`${path}.panel`, `"${act.panel}" is not a panel.`)
        if (act.row >= panel.rows.length) return bad(`${path}.row`, `"${act.panel}" has ${panel.rows.length} row(s).`, "Rows are counted from 0.")
        tl.notes.push({ panel: act.panel, row: act.row, value: act.value, s: a })
        break
      }
      case "lamp":
        if (places.get(act.who)?.shape !== "lamp") return bad(`${path}.who`, `"${act.who}" is not a lamp.`)
        tl.lamps.push({ id: act.who, state: act.state, a, b })
        break
      case "fail": {
        const until = act.until === undefined ? undefined : zero + act.until
        const floor = world.floors.find((f) => f.id === act.what)
        if (!floor && !places.has(act.what)) return bad(`${path}.what`, `Unknown floor or place "${act.what}".`)
        const hit = new Set(floor ? world.places.filter((p) => p.on === floor.id).map((p) => p.id) : [])
        hit.add(act.what)
        for (const id of hit) {
          tl.fails.push({ what: id, a, b, until })
          if (places.get(id)?.shape === "lamp") tl.lamps.push({ id, state: "error", a, b: until ?? Infinity })
        }
        for (const track of tl.tracks.values()) {
          const stop = last(track)
          if (stop.belt === undefined && hit.has(stop.place)) track.grey.push({ a, b, until })
        }
        break
      }
      case "lead":
        if (find(act.who)) tl.leads.push({ id: act.who, a, b })
        break
    }
  }
  return tl
}

// ---- camera

/** Frame a list of places, floors, trucks or parcels, leaving room for the words on one side. */
export function frame(journey: Journey, shot: Shot): { at: Vec; w: number } {
  if (shot.at && shot.w) return { at: shot.at, w: shot.w }
  const box = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, u0: Infinity, u1: -Infinity, v0: Infinity, v1: -Infinity }
  const eat = (x: number, z: number, y = 0) => {
    const u = (x - z) / Math.SQRT2
    const v = y * 0.85 - ((x + z) / Math.SQRT2) * 0.52
    Object.assign(box, { x0: Math.min(box.x0, x), x1: Math.max(box.x1, x), z0: Math.min(box.z0, z), z1: Math.max(box.z1, z), u0: Math.min(box.u0, u), u1: Math.max(box.u1, u), v0: Math.min(box.v0, v), v1: Math.max(box.v1, v) })
  }
  const HEIGHT: Partial<Record<Place["shape"], number>> = { tower: 8.5, report: 6.6, panel: 4, gate: 3.4, shelf: 3.2, tray: 3 }
  for (const id of shot.see ?? []) {
    const place = journey.world.places.find((p) => p.id === id)
    if (place) {
      const half = place.shape === "bin" ? place.grid[0] * (place.flat ? 1.4 : 0.8) : place.shape === "shelf" ? place.grid[0] * 0.9 : place.shape === "report" ? 4.7 : 1.6
      for (const dx of [-half, half]) for (const dz of [-1.5, 1.5]) for (const y of [0, HEIGHT[place.shape] ?? 1]) eat(place.at[0] + dx, place.at[1] + dz, y)
    }
    for (const [x0, z0, x1, z1] of journey.world.floors.find((f) => f.id === id)?.rects ?? []) for (const x of [x0, x1]) for (const z of [z0, z1]) eat(x, z)
    const truck = journey.world.trucks.find((t) => t.id === id)
    if (truck) for (const [x, z] of [truck.from, truck.to]) for (const d of [-2.5, 2.5]) eat(x + d, z, 2)
    const belt = journey.world.belts.find((b) => b.id === id)
    if (belt) for (const [x, z] of belt.points) eat(x, z, 1)
  }
  const u = (box.u0 + box.u1) / 2
  const v = (box.v0 + box.v1) / 2
  // the ground point that projects to the middle of what must be seen
  const sum = -v / 0.52
  return { at: [(u + sum) / Math.SQRT2, 0, (sum - u) / Math.SQRT2], w: shot.w ?? Math.max(14, (box.u1 - box.u0 + 2) / 0.6, ((box.v1 - box.v0 + 2) * 1.6) / 0.66) }
}
