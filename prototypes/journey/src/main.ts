import "@fontsource-variable/bricolage-grotesque"
import "@fontsource/be-vietnam-pro/400.css"
import "@fontsource/be-vietnam-pro/500.css"
import "@fontsource/be-vietnam-pro/600.css"
import "@fontsource/be-vietnam-pro/700.css"
import "./style.css"
import * as THREE from "three"
import { END, HERO, MERGE, ORDERS, STOPS, SUMS, clamp01, ease, gateAt, landAt, mergeAt, mix, span } from "./story"
import { C, buildWorld } from "./world"
import { BRIEF, CARD_OF, METERS, METER_FIELDS, TOUR, verdict, type Step } from "./guide"
import type { Product } from "./story"

const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!
const calm = matchMedia("(prefers-reduced-motion: reduce)")

/** Camera stops. w: world width in view. x: how far the scene sits from the middle, so the text has room. */
type Shot = { s: number; at: [number, number, number]; w: number; x: number; follow?: number }
const SHOTS: Shot[] = [
  { s: 0, at: [28, 0, -13], w: 90, x: 0.16 },
  { s: 7, at: [28, 0, -13], w: 87, x: 0.16 },
  { s: 15, at: [6.6, 4, -5.6], w: 43, x: 0.17 },
  { s: 26, at: [6.6, 4, -5.6], w: 42, x: 0.17 },
  { s: 36, at: [8, 0.6, 0], w: 22, x: 0, follow: 0.8 },
  { s: 45, at: [15.6, 1.2, -2.6], w: 31, x: -0.17 },
  { s: 62, at: [16, 1.2, -2.6], w: 30, x: -0.17 },
  { s: 69, at: [13.6, 4, -7.4], w: 40, x: 0.17 },
  { s: 77, at: [17, 3.2, -5.8], w: 37, x: 0.17 },
  { s: 87, at: [22.6, 1.2, -1.6], w: 28, x: 0.17 },
  { s: 93, at: [34, 0.6, -2], w: 24, x: 0, follow: 0.7 },
  { s: 99, at: [33.4, 1.4, -11.4], w: 27, x: -0.17 },
  { s: 113, at: [33.4, 1.4, -12], w: 26, x: -0.17 },
  { s: 120, at: [31.6, 2.4, -19.6], w: 36, x: 0.17 },
  { s: 136, at: [31.6, 2.4, -20.4], w: 35, x: 0.17 },
  { s: 143, at: [33.2, 1.6, -25], w: 25, x: -0.17 },
  { s: 152, at: [33.2, 1.6, -25], w: 25, x: -0.17 },
  { s: 158, at: [33, 0.6, -30], w: 28, x: 0.1 },
  { s: 164, at: [38.4, 0.4, -34.8], w: 22, x: 0.17 },
  { s: 178, at: [38.8, 0.4, -35], w: 21, x: 0.17 },
  { s: 189, at: [37, 3, -46.4], w: 20, x: 0.18 },
  { s: END, at: [37, 3, -46.4], w: 18.5, x: 0.18 },
]

const LABELS: { id: string; kind?: string; text: string; note?: string; from: number; to: number }[] = [
  ...[0, 1, 2].map((i) => ({ id: `file-${i}`, text: `Thùng ${i}`, note: "4 đơn", from: 12, to: 28 })),
  ...[0, 1, 2].map((i) => ({ id: `task-${i}`, text: `Task 1.${i}`, note: `đọc thùng ${i}`, from: 14, to: 62 })),
  { id: "driver", kind: "driver", text: "Driver", note: "Giao việc, không cầm hóa đơn nào", from: 12, to: 84 },
  ...[0, 1].map((i) => ({ id: `exec-${i}`, text: `Executor E${i}`, from: 999, to: 1000 })),
  { id: "stores", text: "Bảng cửa hàng", note: "4 dòng", from: 62, to: 80 },
  ...[0, 1].map((i) => ({ id: `ram-${i}`, text: `RAM của E${i}`, note: "bảng cửa hàng", from: 74, to: 89 })),
  ...["186 B", "186 B", "276 B"].map((size, i) => ({ id: `disk-${i}`, text: `Đĩa, task 1.${i}`, note: size, from: 97, to: 124 })),
  { id: "truck-0", text: "Qua mạng", note: "186 B", from: 122, to: 138 },
  { id: "truck-1", text: "Qua mạng", note: "172 B", from: 122, to: 138 },
  { id: "truck-2", text: "Qua mạng", note: "86 B", from: 153, to: 163 },
  { id: "out", text: "Ngoài quý 4", from: 52, to: 63 },
  { id: "cut", text: "Hạng 3, bị bỏ", from: 170, to: 180 },
  ...[0, 1, 2, 3].map((i) => ({ id: `bin-${i}`, text: `Thùng ${i}`, note: "0 đơn", from: 118, to: 155 })),
  { id: "hero", kind: "hero", text: "Đơn số 7", note: "Bánh, 9", from: 10, to: 185 },
]

async function start() {
  // canvas textures are drawn once, so the font has to be there first
  await Promise.all(['800 40px "Bricolage Grotesque Variable"', '700 40px "Bricolage Grotesque Variable"'].map((f) => document.fonts.load(f, "Đơn số 7 Sữa Bánh Nước Bắc")))

  const canvas = $<HTMLCanvasElement>("#scene")
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(C.sky)
  scene.add(new THREE.HemisphereLight("#ffffff", "#a9cfc0", 1.75))
  const sun = new THREE.DirectionalLight("#fff2dc", 2.3)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 5
  sun.shadow.normalBias = 0.04
  scene.add(sun, sun.target)
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 260)
  const world = buildWorld(scene)

  // ---- page parts
  const track = $("#track")
  const sections = STOPS.map((stop) => $(`#s-${stop.id}`))
  const rail = $(".rail ol")
  let buttons: HTMLButtonElement[] = []
  const fillRail = (names: readonly string[], onPick: (i: number) => void) => {
    buttons = names.map((name, i) => {
      const b = document.createElement("button")
      b.type = "button"
      b.textContent = name
      b.onclick = () => onPick(i)
      return b
    })
    rail.replaceChildren(
      ...buttons.map((b) => {
        const li = document.createElement("li")
        li.append(b)
        return li
      }),
    )
  }
  const pickRail = (i: number) => buttons.forEach((b, j) => (j === i ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current")))
  const anchors = new Map(world.anchors.map((a) => [a.id, a.at]))
  const labels = LABELS.map((l) => {
    const card = CARD_OF[l.id.split("-")[0]!]
    const el = document.createElement(card === undefined ? "div" : "button")
    el.className = "label"
    if (card !== undefined) {
      // the same cards are reachable from the "Thành phần" chapter, so these stay out of the tab order
      el.tabIndex = -1
      el.onclick = () => mode === "flow" && open("tour", card, true)
    }
    if (l.kind) el.dataset.kind = l.kind
    el.append(l.text)
    const note = document.createElement("small")
    if (l.note) el.append(note)
    note.textContent = l.note ?? ""
    $("#labels").append(el)
    return { ...l, el, note, at: anchors.get(l.id)! }
  })
  $("#rows").append(
    ...ORDERS.map((o) => {
      const tr = document.createElement("tr")
      if (o.id === HERO) tr.dataset.hero = ""
      if (o.bin === null) tr.dataset.out = ""
      for (const v of [o.lane, o.id, o.store, o.product, o.amount, o.date]) tr.insertCell().textContent = String(v)
      return tr
    }),
  )

  const dialog = $<HTMLDialogElement>("#more")
  for (const b of document.querySelectorAll<HTMLElement>("[data-more]"))
    b.onclick = () => {
      for (const sheet of dialog.querySelectorAll<HTMLElement>(".sheet")) {
        sheet.toggleAttribute("data-open", sheet.dataset.for === b.dataset.more)
        if (sheet.hasAttribute("data-open")) sheet.querySelector("h2")!.id = "more-title"
        else sheet.querySelector("h2")!.removeAttribute("id")
      }
      dialog.scrollTop = 0
      dialog.showModal()
    }
  dialog.onclick = (e) => e.target === dialog && dialog.close()
  for (const b of document.querySelectorAll<HTMLElement>("[data-go]")) b.onclick = () => {
    open("flow")
    go(Number(b.dataset.go))
  }

  // ---- scroll is the clock
  const room = () => track.offsetHeight - innerHeight
  const scrolled = () => clamp01(scrollY / room()) * END
  let travel = 0
  function go(i: number) {
    const to = (STOPS[i]!.at / END) * room()
    cancelAnimationFrame(travel)
    if (calm.matches) return scrollTo(0, to)
    const from = scrollY
    const ms = Math.min(6500, 1400 + (Math.abs(to - from) / room()) * 24000)
    const began = performance.now()
    const tick = (now: number) => {
      const t = clamp01((now - began) / ms)
      scrollTo(0, mix(from, to, t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2))
      if (t < 1) travel = requestAnimationFrame(tick)
    }
    travel = requestAnimationFrame(tick)
  }
  for (const type of ["wheel", "touchstart"]) addEventListener(type, () => cancelAnimationFrame(travel), { passive: true })
  const current = (s: number) => STOPS.reduce((best, stop, i) => (s >= stop.from - 5 ? i : best), 0)

  // ---- chapters: the problem, the parts, then the flow itself
  type Mode = "brief" | "tour" | "flow"
  const CHAPTERS: Record<"brief" | "tour", { name: string; steps: Step[] }> = {
    brief: { name: "Bài toán", steps: BRIEF },
    tour: { name: "Thành phần", steps: TOUR },
  }
  const guide = $("#guide")
  const prev = $<HTMLButtonElement>("#prev")
  const next = $<HTMLButtonElement>("#next")
  const auto = $<HTMLButtonElement>("#auto")
  const modeButtons = [...document.querySelectorAll<HTMLElement>(".chapters [data-mode]")]
  let mode: Mode = "flow"
  let at = 0
  /** Opened from a name in the flow: "next" goes back to where the reader was. */
  let visiting = false
  let guess: Product | null = null
  let timer = 0
  /** The flight between two camera poses; 1 means arrived. */
  let flight = 1
  let flightMs = 1
  const cam = { at: new THREE.Vector3(), w: 60, x: 0 }
  const from = { at: new THREE.Vector3(), w: 60, x: 0, s: 0 }
  const step = () => (mode === "flow" ? null : CHAPTERS[mode].steps[at]!)

  const stopAuto = () => {
    clearTimeout(timer)
    timer = 0
    auto.setAttribute("aria-pressed", "false")
    auto.textContent = "Tự chạy"
  }
  const queueAuto = () => {
    clearTimeout(timer)
    timer = window.setTimeout(() => (at < TOUR.length - 1 ? (open("tour", at + 1), queueAuto()) : stopAuto()), 14000)
  }
  auto.onclick = () => {
    if (timer) return stopAuto()
    auto.setAttribute("aria-pressed", "true")
    auto.textContent = "Dừng"
    queueAuto()
  }

  const showGuess = () => {
    for (const b of guide.querySelectorAll<HTMLElement>("[data-guess]")) {
      b.setAttribute("aria-pressed", String(b.dataset.guess === guess))
      b.onclick = () => {
        guess = b.dataset.guess as Product
        showGuess()
      }
    }
    const note = guide.querySelector("[data-guess-note]")
    if (note && guess) note.textContent = `Đã ghi lại: ${guess}. Cuối hành trình ta sẽ kiểm tra.`
    $("#verdict").textContent = verdict(guess)
  }

  function open(to: Mode, i = 0, visit = false) {
    cancelAnimationFrame(travel)
    const changed = to !== mode
    from.at.copy(cam.at)
    Object.assign(from, { w: cam.w, x: cam.x, s })
    mode = to
    at = i
    visiting = visit
    flight = calm.matches ? 1 : 0
    flightMs = 1900
    if (to !== "tour") stopAuto()
    // the page only scrolls in the flow; the scroll position is kept for the way back
    document.documentElement.classList.toggle("held", to !== "flow")
    document.body.dataset.mode = to
    for (const b of modeButtons) b.dataset.mode === to ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")
    if (to === "flow") {
      if (changed) fillRail(STOPS.map((stop) => stop.name), go)
      active = -1
      return
    }
    const { name, steps } = CHAPTERS[to]
    const now = steps[i]!
    if (changed) fillRail(steps.map((x) => x.name), (j) => (stopAuto(), open(to, j)))
    pickRail(i)
    guide.querySelector(".where")!.textContent = `${name}, ${i + 1}/${steps.length}`
    guide.querySelector("h2")!.textContent = now.title
    guide.querySelector(".body")!.innerHTML = now.html
    showGuess()
    prev.hidden = i === 0 || visit
    auto.hidden = to !== "tour" || visit
    next.textContent = visit ? "Về lại dòng dữ liệu" : i < steps.length - 1 ? "Tiếp" : to === "brief" ? "Làm quen các thành phần" : "Đi theo dữ liệu"
    history.replaceState(null, "", `#${now.id}`)
  }
  const forward = () => {
    if (mode === "flow") return
    if (visiting) return open("flow")
    if (at < CHAPTERS[mode].steps.length - 1) return open(mode, at + 1)
    if (mode === "brief") return open("tour")
    open("flow")
    scrollTo(0, 0)
    go(1)
  }
  const back = () => mode !== "flow" && (at > 0 && !visiting ? open(mode, at - 1) : visiting && open("flow"))
  next.onclick = () => (stopAuto(), forward())
  prev.onclick = () => (stopAuto(), back())
  for (const b of document.querySelectorAll<HTMLElement>("[data-mode]")) if (b !== document.body) b.onclick = () => open(b.dataset.mode as Mode)

  // scrolling also turns the pages of a chapter, one page per gesture
  let pushed = 0
  let restUntil = 0
  const push = (dy: number) => {
    if (mode === "flow" || dialog.open) return
    const now = performance.now()
    if (now < restUntil) return
    pushed += dy
    if (Math.abs(pushed) < 80) return
    stopAuto()
    pushed > 0 ? forward() : back()
    pushed = 0
    restUntil = now + 1300
  }
  addEventListener("wheel", (e) => push(e.deltaY), { passive: true })
  let touchY = 0
  addEventListener("touchstart", (e) => (touchY = e.touches[0]!.clientY), { passive: true })
  addEventListener("touchend", (e) => {
    const dy = touchY - e.changedTouches[0]!.clientY
    if (Math.abs(dy) > 60) push(dy * 2)
  }, { passive: true })

  // ---- metadata of the current stop
  const meter = $("#meter")
  const meterToggle = $<HTMLButtonElement>("#meter-toggle")
  const values = METER_FIELDS.map((name) => {
    const row = document.createElement("div")
    const dt = document.createElement("dt")
    const dd = document.createElement("dd")
    dt.textContent = name
    row.append(dt, dd)
    $("#meter dl").append(row)
    return dd
  })
  const showMeter = (on: boolean) => {
    meter.hidden = !on
    meterToggle.setAttribute("aria-expanded", String(on))
  }
  showMeter(innerWidth > 760)
  meterToggle.onclick = () => showMeter(meter.hidden)

  addEventListener("keydown", (e) => {
    if (dialog.open || e.metaKey || e.ctrlKey || e.altKey) return
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
    if (!dir) return
    e.preventDefault()
    if (mode !== "flow") return stopAuto(), dir > 0 ? forward() : back()
    go(Math.min(STOPS.length - 1, Math.max(0, current(scrolled()) + dir)))
  })
  const fromHash = () => {
    const id = location.hash.slice(1)
    for (const key of ["brief", "tour"] as const) {
      const j = CHAPTERS[key].steps.findIndex((x) => x.id === id)
      if (j >= 0) return open(key, j)
    }
    open("flow")
    const i = STOPS.findIndex((stop) => stop.id === id)
    if (i >= 0) scrollTo(0, (STOPS[i]!.at / END) * room())
  }

  let w = 0
  let h = 0
  const resize = () => {
    w = innerWidth
    h = innerHeight
    renderer.setSize(w, h, false)
  }
  addEventListener("resize", resize)
  resize()

  const target = new THREE.Vector3()
  const v = new THREE.Vector3()
  const eye = new THREE.Vector3(1, 0.86, 1).normalize().multiplyScalar(110)
  let s = scrolled()
  let active = -1
  fillRail(STOPS.map((stop) => stop.name), go)
  fromHash()
  flight = 1
  addEventListener("hashchange", fromHash)
  const left = $<HTMLOutputElement>("#left")

  function frame(now: number, dt: number) {
    const page = step()
    flight = Math.min(1, flight + (dt * 1000) / flightMs)
    const arrived = ease(flight)
    const goal = page ? page.s : scrolled()
    if (flight < 1) s = mix(from.s, goal, arrived)
    else s = calm.matches ? goal : mix(s, goal, 1 - Math.exp(-dt * 7))
    if (Math.abs(s - goal) < 0.002) s = goal
    const hero = world.update(s, calm.matches ? 0 : now / 1000)

    // camera
    const k = Math.max(0, SHOTS.findIndex((shot, i) => s <= (SHOTS[i + 1]?.s ?? Infinity) && s >= shot.s))
    const a = SHOTS[k]!
    const b = SHOTS[k + 1] ?? a
    const t = b === a ? 0 : ease(span(s, a.s, b.s))
    const narrow = w <= 760
    target.set(mix(a.at[0], b.at[0], t), mix(a.at[1], b.at[1], t), mix(a.at[2], b.at[2], t))
    target.lerp(hero, mix(a.follow ?? 0, b.follow ?? 0, t))
    if (page) target.set(...page.shot.at)
    let span0 = page ? page.shot.w : mix(a.w, b.w, t)
    let x = page ? page.shot.x : mix(a.x, b.x, t)
    if (flight < 1) {
      // pull back on the way, so the reader sees where the next thing stands
      const far = from.at.distanceTo(target)
      target.lerpVectors(from.at, target, arrived)
      span0 = mix(from.w, span0, arrived) + Math.sin(Math.PI * arrived) * Math.min(16, far * 0.7)
      x = mix(from.x, x, arrived)
    }
    cam.at.copy(target)
    cam.w = span0
    cam.x = x
    world.mark(page?.ring, ease(span(flight, 0.6, 1)))
    const width = span0 * (narrow ? (page ? 0.8 : 0.62) : Math.max(1, (1.5 * h) / w))
    const half = width / 2
    camera.left = -half
    camera.right = half
    camera.top = (half * h) / w
    camera.bottom = -camera.top
    camera.position.copy(target).add(eye)
    camera.lookAt(target)
    // on a phone the scene gets what the text leaves free, between the header and the card
    const free = page ? Math.max(h * 0.3, guide.offsetTop) : h * 0.58
    if (narrow) camera.setViewOffset(w, h, 0, mix(h * 0.21, h / 2 - (64 + free) / 2, page ? arrived : 0), w, h)
    else camera.setViewOffset(w, h, -x * w, 0, w, h)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()

    sun.target.position.copy(target)
    sun.position.copy(target).add(v.set(-14, 34, 16))
    const reach = Math.max(18, width * 0.72)
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 110 })
    sun.shadow.camera.updateProjectionMatrix()
    renderer.render(scene, camera)

    // words
    let l = 0
    let r = 0
    STOPS.forEach((stop, i) => {
      const inn = i === 0 ? 1 : ease(span(s, stop.from - 3, stop.from + 1))
      const out = i === STOPS.length - 1 ? 1 : 1 - ease(span(s, stop.to - 1, stop.to + 3))
      const o = page ? 0 : Math.min(inn, out, span(flight, 0.4, 1))
      const el = sections[i]!
      el.style.setProperty("--o", o.toFixed(3))
      el.style.setProperty("--y", calm.matches ? "0px" : `${((1 - inn) * 36 - (1 - out) * 36).toFixed(1)}px`)
      el.inert = o < 0.4
      if (el.dataset.side === "left") l = Math.max(l, o)
      else r = Math.max(r, o)
    })
    const shown = page ? span(flight, 0.45, 0.9) : 0
    guide.style.setProperty("--o", shown.toFixed(3))
    guide.style.setProperty("--y", calm.matches ? "0px" : `${((1 - shown) * 24).toFixed(1)}px`)
    guide.inert = !page
    if (page) l = Math.max(l, mix(0.4, 1, shown))
    const veil = $("#veil")
    veil.style.setProperty("--clear", `${Math.round(h - free)}px`)
    veil.style.setProperty("--l", l.toFixed(3))
    veil.style.setProperty("--r", r.toFixed(3))
    left.value = String(ORDERS.filter((o) => o.bin !== null || s < gateAt(o) + 2).length)

    // names on things; order 7 is placed first and nothing may cover it
    let keep: [number, number, number] | null = null
    for (const label of [...labels].reverse()) {
      const o = page
        ? page.labels?.includes(label.id) ? span(flight, 0.75, 1) : 0
        : Math.min(span(s, label.from, label.from + 2), 1 - span(s, label.to - 2, label.to), span(flight, 0.75, 1))
      label.el.style.pointerEvents = !page && o > 0.5 ? "auto" : "none"
      label.el.style.opacity = o.toFixed(2)
      if (o <= 0) continue
      v.copy(label.at)
      if (label.id === "hero") v.y += 0.95
      v.project(camera)
      if (label.id.startsWith("bin-")) {
        const bin = Number(label.id.slice(4))
        const mates = SUMS.map((x, i) => ({ x, i })).filter(({ x }) => x.bin === bin)
        const summed = mates.length > 0 && mates.every(({ i }) => s > mergeAt(i) + MERGE * 0.8)
        const n = ORDERS.filter((x) => x.bin === bin && s > landAt(x) - 0.6).length
        const text = summed ? `${mates.length} nhóm` : n || s < 134 ? `${n} đơn` : "trống"
        if (label.note.textContent !== text) label.note.textContent = text
      }
      if (label.id.startsWith("truck-")) v.copy(label.at).setY(2.9).project(camera)
      if (label.id === "hero") {
        const inside = s > mergeAt(0) + MERGE * 0.8
        const text = inside ? "Có đơn 7" : "Đơn số 7"
        if (label.el.firstChild!.textContent !== text) {
          label.el.firstChild!.textContent = text
          label.note.textContent = inside ? "Nam, Bánh, 20" : "Bánh, 9"
        }
      }
      const side = label.el.offsetWidth / 2
      const px = Math.min(w - side - 8, Math.max(side + 8, ((v.x + 1) / 2) * w))
      // labels stay clear of the header and the strip; a name whose owner is far above them is dropped
      const ceiling = (page || meter.hidden ? 64 : meter.offsetTop + meter.offsetHeight + 8) + label.el.offsetHeight
      const wanted = ((1 - v.y) / 2) * h
      const py = Math.max(ceiling, wanted)
      if (!page && wanted < ceiling - 50) label.el.style.opacity = "0"
      label.el.style.transform = `translate(-50%, -100%) translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`
      if (label.id === "hero") keep = [px, py, side]
      else if (keep && Math.abs(px - keep[0]) < side + keep[2] && Math.abs(py - keep[1]) < 26) label.el.style.opacity = "0"
    }
    const i = current(s)
    if (!page && flight === 1 && i !== active) {
      active = i
      pickRail(i)
      METERS[STOPS[i]!.id]!.forEach((value, j) => (values[j]!.textContent = value))
      history.replaceState(null, "", `#${STOPS[i]!.id}`)
    }
  }

  let last = performance.now()
  // a slow graphics card gets fewer pixels instead of a jerky ride
  const sharp = renderer.getPixelRatio()
  let ratio = sharp
  let before = 0
  let settled = false
  let frames = 0
  let spent = 0
  const loop = (now: number) => {
    const took = now - last
    if (took < 100) {
      frames++
      spent += took
    }
    if (frames === 45) {
      const cost = spent / frames
      const use = (next: number) => {
        ratio = next
        renderer.setPixelRatio(next)
        resize()
      }
      if (before && cost > before * 0.85) {
        // fewer pixels did not help, so the browser sets the pace: go back to sharp
        use(sharp)
        settled = true
      } else if (!settled && cost > 22 && ratio > 1) {
        before = cost
        use(Math.max(1, ratio - 0.5))
      } else settled ||= before > 0
      if (settled) before = 0
      frames = spent = 0
    }
    frame(now, Math.min(0.1, (now - last) / 1000))
    last = now
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
  // for checking frames and frame cost from the console
  Object.assign(window, { journey: { open: (to: Mode, i = 0) => { open(to, i); flight = 1; frame(performance.now(), 10) }, frame: (at: number) => { scrollTo(0, (at / END) * room()); s = at; frame(performance.now(), 10) }, renderer, info: renderer.info, ratio: () => ratio } })
}

start().catch((error) => {
  console.error(error)
  document.body.insertAdjacentHTML("afterbegin", '<p style="position:fixed;z-index:9;inset:auto 1rem 1rem;padding:1rem;background:#fff">Trình duyệt không vẽ được cảnh 3D. Nội dung từng trạm vẫn đọc được khi cuộn.</p>')
})
