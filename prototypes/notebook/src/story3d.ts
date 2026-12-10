import * as THREE from "three"
import { calm, type Book } from "./book3d"
import { paint, DISPLAY } from "./kit"
import type { At, Prop, Role, StoryPage } from "./types"

const COAT: Record<Role, string> = { chief: "#1f6b58", worker: "#3f7df6", desks: "#7a5be0", boss: "#24443a" }
const HAIR: Record<Role, string> = { chief: "#cfd6d1", worker: "#3a2a20", desks: "#5a3a22", boss: "#20302b" }
const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()
const spring = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2

/** Story scenes: things that stand up from the open pages, like a pop-up book. */
export function createStory(book: Book) {
  const { kit: k, scene } = book
  const { add, box, cyl, ball, cap, sign } = k
  const root = new THREE.Group()
  root.visible = false
  scene.add(root)

  const name = (text: string, g: THREE.Object3D, z: number) => {
    const m = sign(text, Math.max(0.9, text.length * 0.17), 0.36, css("--ink"))
    m.rotation.x = -Math.PI / 2
    m.position.set(0, 0.02, z)
    g.add(m)
  }
  const faces = new Map<string, THREE.Texture>()
  const face = (hero: boolean) => {
    const key = String(hero)
    const old = faces.get(key)
    if (old) return old
    const map = paint(240, 320, (c) => {
      c.fillStyle = "#ffffff"
      c.fillRect(0, 0, 240, 320)
      c.fillStyle = hero ? "#ff5533" : "#c6dfd3"
      c.fillRect(0, 0, 240, 76)
      c.fillStyle = "#b9c4bf"
      for (const [y, w] of [[230, 180], [262, 180], [294, 110]] as const) c.fillRect(30, y - 14, w, 10)
      c.fillStyle = "#0f2e27"
      if (hero) {
        c.font = `800 120px ${DISPLAY}`
        c.textAlign = "center"
        c.fillText("7", 120, 188)
      } else for (const [y, w] of [[130, 180], [162, 140]] as const) c.fillRect(30, y - 14, w, 10)
    })
    faces.set(key, map)
    return map
  }
  const paper = (hero: boolean, size: number) => {
    const g = new THREE.Group()
    add(g, box(0.75 * size, 0.03, size, 0.01), hero ? "#ff5533" : "#fffdf6", 0, 0.016, 0)
    const top = new THREE.Mesh(new THREE.PlaneGeometry(0.71 * size, 0.96 * size), new THREE.MeshStandardMaterial({ map: face(hero), roughness: 0.9 }))
    top.rotation.x = -Math.PI / 2
    top.position.y = 0.034
    top.receiveShadow = true
    g.add(top)
    return g
  }

  /** Something in flight goes a few times, then stays where it belongs. */
  type Flight = { g: THREE.Object3D; from: At; to: At; delay: number }
  let flights: Flight[] = []
  let started = 0
  const LAP = 1.9
  const LAPS = 3

  const draw = (p: Prop, i: number): THREE.Group => {
    const g = new THREE.Group()
    if (p.is !== "fly") g.position.set(p.at[0], 0, p.at[1])
    switch (p.is) {
      case "person": {
        if (p.gone) return g
        const coat = COAT[p.role]
        add(g, cyl(0.17, 0.27, 0.66), coat, 0, 0.33, 0)
        add(g, ball(0.17), coat, 0, 0.66, 0)
        add(g, ball(0.185), "#f0c7a2", 0, 0.94, 0)
        const hair = add(g, cap(0.2), HAIR[p.role], 0, 0.965, -0.015)
        hair.rotation.x = -0.32
        for (const side of [-1, 1]) {
          const arm = add(g, cyl(0.055, 0.055, 0.36, 12), coat, side * 0.2, 0.52, 0.12)
          arm.rotation.set(-0.95, 0, side * 0.25)
        }
        if (p.role === "boss") add(g, box(0.09, 0.26, 0.04, 0.015), "#ff5533", 0, 0.55, 0.2).rotation.x = -0.14
        if (p.hold === "sheet" || p.hold === "hero") {
          const s = paper(p.hold === "hero", 0.42)
          s.rotation.x = 1.15
          s.position.set(0, 0.56, 0.36)
          g.add(s)
        }
        if (p.hold === "board") {
          add(g, box(0.36, 0.46, 0.04, 0.02), "#bd8449", 0, 0.55, 0.34).rotation.x = -0.35
          add(g, box(0.29, 0.37, 0.03, 0.01), "#fffdf6", 0, 0.555, 0.362).rotation.x = -0.35
        }
        if (p.name) name(p.name, g, 0.62)
        return g
      }
      case "desk": {
        const s = p.size ?? 1
        add(g, box(1.35 * s, 0.09, 0.72, 0.03), "#e9b988", 0, 0.48, 0)
        for (const x of [-1, 1]) add(g, box(0.09, 0.46, 0.62, 0.02), "#cf9560", x * 0.58 * s, 0.23, 0)
        for (let j = 0; j < (p.sheets ?? 0); j++) {
          const sheet = paper(Boolean(p.hero) && j === 0, 0.36)
          const col = j % Math.max(3, Math.round(3 * s))
          sheet.position.set((col - (Math.min(p.sheets!, Math.max(3, Math.round(3 * s))) - 1) / 2) * 0.38, 0.525 + Math.floor(j / (3 * s)) * 0.035, 0.05)
          sheet.rotation.y = ((j * 7) % 5) * 0.07 - 0.14
          g.add(sheet)
        }
        return g
      }
      case "crate": {
        for (let j = 0; j < (p.high ?? 1); j++) {
          const c = new THREE.Group()
          c.position.y = j * 0.5
          c.rotation.y = (((i + j) * 5) % 4) * 0.05 - 0.07
          g.add(c)
          const top = j === (p.high ?? 1) - 1
          add(c, box(0.76, 0.48, 0.6, 0.03), "#d39a5f", 0, 0.24, 0)
          add(c, box(0.66, 0.04, 0.5, 0.01), "#8a5a30", 0, 0.475, 0)
          add(c, box(0.24, 0.07, 0.03, 0.01), "#8a5a30", 0, 0.32, 0.3)
          if (top) for (let n = 0; n < 4; n++) {
            const hero = Boolean(p.hero) && n === 2
            const s = add(c, box(0.5, hero ? 0.5 : 0.28, 0.035, 0.01), hero ? "#ff5533" : n % 2 ? "#fffdf6" : "#f1ecdf", 0, hero ? 0.56 : 0.47, -0.17 + n * 0.115)
            s.rotation.x = -0.06
            if (hero) {
              const seven = sign("7", 0.3, 0.26, "#ffffff")
              seven.position.set(0, 0.11, 0.022)
              s.add(seven)
            }
          }
        }
        if (p.name) name(p.name, g, 0.56)
        return g
      }
      case "bin": {
        add(g, box(1.15, 0.36, 0.8, 0.04), "#1f6b58", 0, 0.18, 0)
        add(g, box(0.99, 0.04, 0.64, 0.01), "#14493c", 0, 0.352, 0)
        const label = sign(p.name, 0.95, 0.3, "#ffffff")
        label.position.set(0, 0.18, 0.403)
        g.add(label)
        return g
      }
      case "label":
        name(p.name, g, 0)
        return g
      case "sheet":
        g.add(paper(Boolean(p.hero), p.size ?? 1))
        return g
      case "board": {
        const w = p.wide ?? 2.6
        const h = 0.4 + p.lines.length * 0.4
        for (const x of [-1, 1]) add(g, box(0.09, 0.5, 0.09, 0.02), "#14493c", x * (w / 2 - 0.3), 0.25, 0)
        add(g, box(w, h, 0.1, 0.04), "#1f6b58", 0, 0.4 + h / 2, 0)
        add(g, box(w - 0.14, h - 0.14, 0.03, 0.01), "#fffdf6", 0, 0.4 + h / 2, 0.05)
        // one size for all lines: as large as the longest one allows
        const each = Math.min(0.36, (w - 0.4) / (Math.max(...p.lines.map((l) => l.length)) * 0.47))
        p.lines.forEach((line, j) => {
          const t = sign(line, Math.min(w - 0.3, line.length * each * 0.52), each, "#0f2e27")
          t.position.set(0, 0.4 + h - 0.4 - j * 0.4, 0.075)
          g.add(t)
        })
        return g
      }
      case "shop": {
        g.scale.setScalar(p.size ?? 1)
        add(g, box(2, 1.15, 1.2, 0.05), "#fffdf6", 0, 0.575, 0)
        add(g, box(2.14, 0.16, 1.34, 0.05), "#f0a388", 0, 1.2, 0)
        for (let j = 0; j < 7; j++) add(g, box(0.28, 0.05, 0.42, 0.015), j % 2 ? "#fffdf6" : "#f0a388", -0.86 + j * 0.286, 0.78, 0.76).rotation.x = 0.42
        for (const x of [-0.62, 0.62]) add(g, box(0.55, 0.4, 0.04, 0.015), "#8fd0ee", x, 0.4, 0.6)
        add(g, box(0.36, 0.6, 0.04, 0.015), "#0f2e27", 0, 0.3, 0.6)
        if (p.name) {
          const s = sign(p.name, 1.5, 0.26, "#0f2e27")
          s.position.set(0, 1, 0.61)
          g.add(s)
        }
        return g
      }
      case "fly": {
        g.add(paper(Boolean(p.hero), 0.5))
        flights.push({ g, from: p.from, to: p.to, delay: flights.length * 0.35 })
        return g
      }
    }
  }

  const fly = (clock: number) => {
    if (!flights.length) return
    started ||= clock
    let busy = false
    for (const { g, from, to, delay } of flights) {
      const t = clock - started - delay
      const over = calm() || t >= LAP * LAPS
      busy ||= !over
      const at = over ? 1 : Math.max(0, t % LAP) / LAP
      const e = at < 0.5 ? 2 * at * at : 1 - (2 - 2 * at) ** 2 / 2
      g.position.set(from[0] + (to[0] - from[0]) * e, (0.55 - 0.15 * e) + Math.sin(Math.PI * e) * 1.15, from[1] + (to[1] - from[1]) * e)
      g.rotation.y = Math.sin(Math.PI * e) * 0.5
    }
    if (!busy) (flights = [], book.keep(false))
  }
  book.ticks.add(fly)

  const clear = () => {
    root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      // shared shapes stay; signs and paper tops are made per scene
      if (o.geometry instanceof THREE.PlaneGeometry) {
        o.geometry.dispose()
        const m = o.material as THREE.MeshBasicMaterial
        if (![...faces.values()].includes(m.map!)) m.map?.dispose()
        m.dispose()
      }
    })
    root.clear()
    flights = []
    book.keep(false)
  }
  let current: StoryPage | null = null
  const build = (page: StoryPage) => {
    const props = page.scene
    clear()
    current = page
    root.position.y = book.heights().left + 0.01
    root.visible = true
    root.position.z = 0.25
    props.forEach((p, i) => {
      const g = draw(p, i)
      g.scale.multiplyScalar(page.size ?? 1.25)
      root.add(g)
    })
    if (flights.length) {
      started = 0
      book.keep(true)
    }
  }
  const raise = (up: boolean) => {
    const parts = root.children.map((g) => ({ g, size: g.scale.x }))
    const n = Math.max(1, parts.length)
    return book.tween(up ? 560 : 170, (t) => parts.forEach(({ g, size }, i) => {
      const own = Math.min(1, Math.max(0, up ? (t * (1 + 0.6) - (i / n) * 0.6) : t))
      g.scale.y = Math.max(0.001, size * (up ? spring(own) : 1 - own))
    }))
  }
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => current && build(current))

  return {
    async show(page: StoryPage) {
      build(page)
      for (const g of root.children) g.scale.y = 0.001
      // keep x and z sizes; only the height grows
      await raise(true)
    },
    async fold() {
      if (!root.children.length) return
      await raise(false)
      clear()
      current = null
      root.visible = false
    },
  }
}
export type Story = ReturnType<typeof createStory>
