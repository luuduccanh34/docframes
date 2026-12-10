import * as THREE from "three"
import type { Locale } from "@docframes/i18n"
import type { Journey, Shot } from "./schema"
import { DISPLAY_FONT, skin } from "./skin"
import { buildWorld, type World } from "./shapes"
import { compile, ease, frame as frameShot, leadAt, mix, span, type Timeline, type Vec } from "./timeline"

export type Page = { s: number; at: Vec; w: number; ring?: [number, number, number]; labels: string[] }
export type LabelEl = { id: string; el: HTMLElement; text: HTMLElement; note: HTMLElement }

/** What the loop needs from the page. The page answers; the stage never touches React. */
export type Host = {
  root: HTMLElement
  canvas: HTMLCanvasElement
  veil: HTMLElement
  guide: HTMLElement
  sections: HTMLElement[]
  labels: LabelEl[]
  /** Bottom edge of the header, or of the facts strip when it is open. */
  ceiling(): number
  /** Chapter card on screen, or null in the data flow. */
  page(): Page | null
  hero(id: string): { text: string; note?: string }
  note(id: string, station: number): string | undefined
  words: { empty: string }
  onStation(i: number): void
  onLeft(n: number): void
}

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches
const DROPPED_ZOOM = 16

type Key = { s: number; at: Vec; w: number; x: number; follow: number }
function cameraKeys(journey: Journey, tl: Timeline): Key[] {
  const keys: Key[] = []
  journey.stations.forEach((station, i) => {
    const stop = tl.stops[i]!
    const x = station.side === "left" ? 0.17 : -0.17
    const shots: { t: number; shot: Shot }[] = Array.isArray(station.camera) ? station.camera : [{ t: i ? Math.max(0, stop.from - stop.start - 3) : 0, shot: station.camera }]
    const key = (s: number, shot: Shot): Key => ({ s, ...frameShot(journey, shot), x, follow: 0 })
    const arrive = stop.start + shots[0]!.t
    if (i && station.follow && arrive - stop.start > 5) keys.push({ ...key(mix(stop.start, arrive, 0.45), shots[0]!.shot), w: 23, x: 0, follow: 0.75 })
    for (const { t, shot } of shots) keys.push(key(stop.start + t, shot))
    keys.push(key(Math.max(stop.to, keys.at(-1)!.s + 0.1), shots.at(-1)!.shot))
  })
  return keys
}

export async function createStage(host: Host, journey: Journey, locale: Locale) {
  const { root, canvas } = host
  // canvas textures are drawn once, so the font has to be there first
  await Promise.all([700, 800].map((w) => document.fonts.load(`${w} 40px ${DISPLAY_FONT}`, "Đơn số ữước 0123")))

  const tl = compile(journey)
  const keys = cameraKeys(journey, tl)
  const rowsIn = journey.parcels.filter((p) => p.home && p.counted).map((p) => tl.tracks.get(p.id)!)
  const track = () => root.scrollHeight - root.clientHeight
  const scrolled = () => Math.min(1, Math.max(0, root.scrollTop / Math.max(1, track()))) * tl.end

  let renderer: THREE.WebGLRenderer | null = null
  let world: World | null = null
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 300)
  const sun = new THREE.DirectionalLight("#fff2dc", 2.3)
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" })
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    scene.background = new THREE.Color(skin.sky)
    scene.add(new THREE.HemisphereLight("#ffffff", "#a9cfc0", 1.75))
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.radius = 5
    sun.shadow.normalBias = 0.04
    scene.add(sun, sun.target)
    world = buildWorld(scene, journey, tl, locale)
  } catch (error) {
    // no 3D here: the words still scroll, and they tell the whole story
    console.error(error)
    renderer = null
    world = null
    root.dataset.scene = "none"
  }

  let w = 0
  let h = 0
  const resize = () => {
    w = root.clientWidth
    h = root.clientHeight
    renderer?.setSize(w, h, false)
  }
  const watch = new ResizeObserver(resize)
  watch.observe(root)
  resize()

  const target = new THREE.Vector3()
  const v = new THREE.Vector3()
  const eye = new THREE.Vector3(1, 0.86, 1).normalize().multiplyScalar(120)
  const cam = { at: new THREE.Vector3(), w: 60, x: 0 }
  const from = { at: new THREE.Vector3(), w: 60, x: 0, s: 0 }
  let s = scrolled()
  /** The flight between two camera poses; 1 means arrived. */
  let flight = 1
  let active = -1
  let left = -1
  let travel = 0

  function frame(now: number, dt: number) {
    const page = host.page()
    flight = Math.min(1, flight + (dt * 1000) / 1900)
    const arrived = ease(flight)
    const goal = page ? page.s : scrolled()
    if (flight < 1) s = mix(from.s, goal, arrived)
    else s = calm() ? goal : mix(s, goal, 1 - Math.exp(-dt * 7))
    if (Math.abs(s - goal) < 0.002) s = goal
    const lead = world ? world.update(s, calm() ? 0 : now / 1000) : leadAt(tl, s)

    // ---- camera
    const k = Math.max(0, keys.findLastIndex((key) => s >= key.s))
    const a = keys[k]!
    const b = keys[k + 1] ?? a
    const t = a === b ? 0 : ease(span(s, a.s, b.s))
    const narrow = w <= 760
    target.set(mix(a.at[0], b.at[0], t), mix(a.at[1], b.at[1], t), mix(a.at[2], b.at[2], t))
    target.lerp(v.set(...lead.p), mix(a.follow, b.follow, t))
    if (page) target.set(...page.at)
    let wide = page ? page.w : mix(a.w, b.w, t)
    let x = page ? 0.18 : mix(a.x, b.x, t)
    if (flight < 1) {
      // pull back on the way, so the reader sees where the next thing stands
      const far = from.at.distanceTo(target)
      target.lerpVectors(from.at, target, arrived)
      wide = mix(from.w, wide, arrived) + Math.sin(Math.PI * arrived) * Math.min(DROPPED_ZOOM, far * 0.7)
      x = mix(from.x, x, arrived)
    }
    cam.at.copy(target)
    cam.w = wide
    cam.x = x
    const width = wide * (narrow ? (page ? 0.8 : 0.62) : Math.max(1, (1.5 * h) / w))
    const half = width / 2
    Object.assign(camera, { left: -half, right: half, top: (half * h) / w, bottom: (-half * h) / w })
    camera.position.copy(target).add(eye)
    camera.lookAt(target)
    // on a phone the scene gets what the words leave free, between the header and the card
    const free = page ? Math.max(h * 0.3, host.guide.offsetTop) : h * 0.58
    if (narrow) camera.setViewOffset(w, h, 0, mix(h * 0.21, h / 2 - (64 + free) / 2, page ? arrived : 0), w, h)
    else camera.setViewOffset(w, h, -x * w, 0, w, h)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    if (renderer && world) {
      world.mark(page?.ring, ease(span(flight, 0.6, 1)))
      sun.target.position.copy(target)
      sun.position.copy(target).add(v.set(-14, 34, 16))
      const reach = Math.max(18, width * 0.72)
      Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 120 })
      sun.shadow.camera.updateProjectionMatrix()
      renderer.render(scene, camera)
    }

    // ---- words
    let l = 0
    let r = 0
    tl.stops.forEach((stop, i) => {
      const inn = i === 0 ? 1 : ease(span(s, stop.from - 3, stop.from + 1))
      const out = i === tl.stops.length - 1 ? 1 : 1 - ease(span(s, stop.to - 1, stop.to + 3))
      const o = page ? 0 : Math.min(inn, out, span(flight, 0.4, 1))
      const el = host.sections[i]!
      el.style.setProperty("--o", o.toFixed(3))
      el.style.setProperty("--y", calm() ? "0px" : `${((1 - inn) * 36 - (1 - out) * 36).toFixed(1)}px`)
      el.inert = o < 0.4
      if (journey.stations[i]!.side === "left") l = Math.max(l, o)
      else r = Math.max(r, o)
    })
    const shown = page ? span(flight, 0.45, 0.9) : 0
    host.guide.style.setProperty("--o", shown.toFixed(3))
    host.guide.style.setProperty("--y", calm() ? "0px" : `${((1 - shown) * 24).toFixed(1)}px`)
    host.guide.inert = !page
    if (page) l = Math.max(l, mix(0.4, 1, shown))
    host.veil.style.setProperty("--clear", `${Math.round(h - free)}px`)
    host.veil.style.setProperty("--l", l.toFixed(3))
    host.veil.style.setProperty("--r", r.toFixed(3))

    // ---- names on things. The hero goes first and nothing may cover it.
    const now2 = tl.stops.reduce((best, stop, i) => (s >= stop.from - 5 ? i : best), 0)
    const ceiling = host.ceiling()
    let keep: [number, number, number] | null = null
    for (const label of host.labels) {
      const hero = label.id === "hero"
      let o = 0
      if (page) o = page.labels.includes(label.id) ? span(flight, 0.75, 1) : 0
      else {
        journey.stations.forEach((station, i) => {
          const stop = tl.stops[i]!
          if (station.labels.some((x) => (typeof x === "string" ? x : x.id) === label.id)) o = Math.max(o, Math.min(span(s, stop.from - 6, stop.from - 3), 1 - span(s, stop.to, stop.to + 2)))
        })
        if (hero) o = Math.min(span(s, tl.stops[1]!.start, tl.stops[1]!.start + 2), journey.world.places.find((p) => p.id === lead.on)?.shape === "report" ? 0 : 1)
        o = Math.min(o, span(flight, 0.75, 1))
      }
      if (!world) o = 0
      label.el.style.opacity = o.toFixed(2)
      label.el.style.pointerEvents = !page && o > 0.5 ? "auto" : "none"
      if (o <= 0 || !world) continue
      if (hero) v.set(lead.p[0], lead.p[1] + 1.5, lead.p[2])
      else v.set(...world.anchor(label.id, s))
      v.project(camera)
      const words = hero ? host.hero(lead.id) : { text: label.text.textContent!, note: host.note(label.id, now2) }
      const n = hero || !words.note?.includes("{n}") ? 0 : world.count(label.id, s)
      const note = words.note?.includes("{n}") ? (n ? words.note.replace("{n}", String(n)) : host.words.empty) : (words.note ?? "")
      if (label.text.textContent !== words.text) label.text.textContent = words.text
      if (label.note.textContent !== note) label.note.textContent = note
      const side = label.el.offsetWidth / 2
      const px = Math.min(w - side - 8, Math.max(side + 8, ((v.x + 1) / 2) * w))
      const wanted = ((1 - v.y) / 2) * h
      let py = Math.max(ceiling + label.el.offsetHeight, wanted)
      // next to the hero's label: step above it, or give way when there is no room
      const hit = !hero && keep && Math.abs(px - keep[0]) < side + keep[2] && Math.abs(py - keep[1]) < 26
      if (hit) py = keep![1] - label.el.offsetHeight - 4
      if (hit && py < ceiling + label.el.offsetHeight) label.el.style.opacity = "0"
      if (!page && wanted < ceiling - 30) label.el.style.opacity = "0"
      label.el.style.transform = `translate(-50%, -100%) translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`
      if (hero) keep = [px, py, side]
    }

    const rows = rowsIn.filter((x) => x.dropped === null || s < x.dropped).length
    if (rows !== left) host.onLeft((left = rows))
    if (!page && flight === 1 && now2 !== active) host.onStation((active = now2))
  }

  // a slow graphics card gets fewer pixels instead of a jerky ride
  const sharp = renderer?.getPixelRatio() ?? 1
  const pace = { ratio: sharp, before: 0, settled: false, frames: 0, spent: 0 }
  const tune = (took: number) => {
    if (!renderer || took >= 100) return
    pace.frames++
    pace.spent += took
    if (pace.frames < 45) return
    const cost = pace.spent / pace.frames
    const use = (next: number) => {
      pace.ratio = next
      renderer!.setPixelRatio(next)
      resize()
    }
    if (pace.before && cost > pace.before * 0.85) {
      // fewer pixels did not help, so the browser sets the pace: go back to sharp
      use(sharp)
      pace.settled = true
    } else if (!pace.settled && cost > 22 && pace.ratio > 1) {
      pace.before = cost
      use(Math.max(1, pace.ratio - 0.5))
    } else pace.settled ||= pace.before > 0
    if (pace.settled) pace.before = 0
    pace.frames = pace.spent = 0
  }
  let last = performance.now()
  let raf = 0
  const loop = (now: number) => {
    tune(now - last)
    frame(now, Math.min(0.1, (now - last) / 1000))
    last = now
    raf = requestAnimationFrame(loop)
  }
  raf = requestAnimationFrame(loop)

  const halt = () => cancelAnimationFrame(travel)
  for (const type of ["wheel", "touchstart"] as const) root.addEventListener(type, halt, { passive: true })

  return {
    tl,
    /** Call right before the page changes, so the camera flies from where it is now. */
    depart() {
      halt()
      from.at.copy(cam.at)
      Object.assign(from, { w: cam.w, x: cam.x, s })
      flight = calm() ? 1 : 0
      active = -1
    },
    arrive: () => (flight = 1),
    jump: (i: number) => (root.scrollTop = (tl.stops[i]!.at / tl.end) * track()),
    go(i: number) {
      const to = (tl.stops[i]!.at / tl.end) * track()
      halt()
      if (calm()) return void (root.scrollTop = to)
      const start = root.scrollTop
      const ms = Math.min(6500, 1400 + (Math.abs(to - start) / track()) * 24000)
      const began = performance.now()
      const tick = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - began) / ms))
        root.scrollTop = mix(start, to, t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)
        if (t < 1) travel = requestAnimationFrame(tick)
      }
      travel = requestAnimationFrame(tick)
    },
    station: () => tl.stops.reduce((best, stop, i) => (scrolled() >= stop.from - 5 ? i : best), 0),
    /** For tests and screenshots: show story time `at` at once. */
    show(at: number) {
      root.scrollTop = (at / tl.end) * track()
      s = at
      flight = 1
      frame(performance.now(), 10)
    },
    dispose() {
      cancelAnimationFrame(raf)
      halt()
      for (const type of ["wheel", "touchstart"] as const) root.removeEventListener(type, halt)
      watch.disconnect()
      world?.dispose()
      renderer?.dispose()
    },
  }
}
export type Stage = Awaited<ReturnType<typeof createStage>>
