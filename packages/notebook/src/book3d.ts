import * as THREE from "three"
import { kit, paint, wrap } from "./kit"
import type { COVER_OBJECTS } from "./schema"
import { DISPLAY, isDark, solid, type Tone } from "./skin"

/** One page is W by H. The spine lies on x = 0, pages face up. */
export const W = 5
export const H = 6.5
const THICK = 0.56
const BOARD = 0.08
const RIM = 0.13
const FOV = 26

export type Cover = { title: string; /** Left out: the name stands alone, larger. */ question?: string; object: (typeof COVER_OBJECTS)[number]; /** Printed on the hero. */ mark: string }
export type Chapter = { title: string; color: string }
export type Pose = { az: number; el: number; tx: number; ty: number; tz: number; /** Half of the area that must fit. */ hw: number; hh: number; /** Moves the picture, as a share of the window. */ sx: number; sy: number }
export type PoseName = "cover" | "contents" | "turn" | "read" | "story"
type State = Pose & { open: number; pos: number }

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2)
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches

export function createBook(canvas: HTMLCanvasElement, cover: Cover, chapters: Chapter[], toneOf: (dark: boolean) => Tone) {
  const tone = () => toneOf(isDark())
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 200)
  camera.rotation.order = "YXZ"
  scene.add(new THREE.HemisphereLight(solid.white, "#cfe0d6", 1.9))
  const sun = new THREE.DirectionalLight("#fff3e0", 1.75)
  sun.position.set(-7, 15, 5)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 6
  sun.shadow.normalBias = 0.03
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 })
  scene.add(sun)

  const k = kit()
  const flat = () => new THREE.MeshStandardMaterial({ roughness: 0.92 })
  const [boardMat, blockMat] = [flat(), flat()]
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.16 }))
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -BOARD - 0.01
  ground.receiveShadow = true
  scene.add(ground)

  // ---- what is printed on the paper while a page turns
  const printPage = (side: "left" | "right", chapter?: Chapter) =>
    paint(640, Math.round((640 * H) / W), (c) => {
      const [w, h] = [c.canvas.width, c.canvas.height]
      c.fillStyle = tone().paper
      c.fillRect(0, 0, w, h)
      if (chapter) {
        c.fillStyle = tone().ink
        c.font = `800 58px ${DISPLAY}`
        c.fillText(chapter.title, 80, 130)
        c.fillStyle = tone().line
        const bar = (y: number, len: number) => (c.beginPath(), c.roundRect(80, y, len, 12, 6), c.fill())
        ;[480, 450, 300].forEach((n, i) => bar(185 + i * 34, n))
        c.beginPath()
        c.roundRect(80, 320, 480, 240, 18)
        c.fill()
        ;[470, 490, 440, 220].forEach((n, i) => bar(610 + i * 34, n))
      }
      // the paper dips towards the spine
      const g = side === "right" ? c.createLinearGradient(0, 0, 70, 0) : c.createLinearGradient(w, 0, w - 70, 0)
      g.addColorStop(0, "rgba(40,60,52,0.20)")
      g.addColorStop(0.35, "rgba(40,60,52,0.06)")
      g.addColorStop(1, "rgba(40,60,52,0)")
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
    })
  const pageMat = () => new THREE.MeshStandardMaterial({ roughness: 0.95 })

  const printCover = () =>
    paint(1000, Math.round((1000 * (H + RIM * 2)) / (W + RIM)), (c) => {
      c.fillStyle = tone().cover
      c.fillRect(0, 0, c.canvas.width, c.canvas.height)
      c.fillStyle = "rgba(0,0,0,0.10)"
      c.fillRect(46, 0, 7, c.canvas.height)
      c.fillStyle = tone().coverInk
      const alone = !cover.question
      c.font = `800 ${alone ? 270 : 190}px ${DISPLAY}`
      // a long name still fits beside the edge
      const wide = c.measureText(cover.title).width
      if (wide > 800) c.font = `800 ${((alone ? 270 : 190) * 800) / wide}px ${DISPLAY}`
      c.fillText(cover.title, 112, alone ? 330 : 250)
      c.font = `600 50px ${DISPLAY}`
      if (cover.question) wrap(c, cover.question, 640).forEach((line, i) => c.fillText(line, 118, 350 + i * 64))
      drawObject(c, cover.object, cover.mark)
    })

  // ---- the book itself
  const book = new THREE.Group()
  scene.add(book)
  const boardGeo = k.box(W + RIM, BOARD, H + RIM * 2, 0.03)
  const back = k.add(book, boardGeo, boardMat, 0, -BOARD / 2, 0)
  const spine = new THREE.Group()
  book.add(spine)
  k.add(spine, k.box(THICK + BOARD, BOARD, H + RIM * 2, 0.03), boardMat, THICK / 2, BOARD / 2, 0)
  const front = new THREE.Group()
  book.add(front)
  const frontBoard = k.add(front, boardGeo, boardMat, 0, BOARD / 2, 0)
  const printed = new THREE.Mesh(new THREE.PlaneGeometry(W + RIM - 0.04, H + RIM * 2 - 0.04), pageMat())
  printed.rotation.x = -Math.PI / 2
  printed.position.y = BOARD / 2 + 0.003
  printed.receiveShadow = true
  frontBoard.add(printed)

  const unit = k.box(1, 1, 1, 0)
  const blockL = k.add(front, unit, blockMat, 0, 0, 0)
  const blockR = k.add(book, unit, blockMat, W / 2, 0, 0)
  const sheetGeo = new THREE.PlaneGeometry(W, H)
  const topL = new THREE.Mesh(sheetGeo, pageMat())
  topL.rotation.set(Math.PI / 2, 0, Math.PI)
  const topR = new THREE.Mesh(sheetGeo, pageMat())
  topR.rotation.x = -Math.PI / 2
  topL.receiveShadow = topR.receiveShadow = true
  front.add(topL)
  book.add(topR)
  const tabStep = Math.min(0.78, (H - 1.3) / Math.max(1, chapters.length - 1))
  const tabs = chapters.map((chapter, i) => {
    const m = k.add(book, k.box(0.9, 0.035, Math.min(0.62, tabStep - 0.08), 0.015), new THREE.MeshStandardMaterial({ color: chapter.color, roughness: 0.9 }), W - 0.06, 0.2, -H / 2 + (tabStep < 0.78 ? 0.65 : 0.75) + i * tabStep)
    const n = k.sign(String(i + 1), 0.3, 0.3, solid.tabInk)
    n.rotation.x = -Math.PI / 2
    n.position.set(0.31, 0.022, 0)
    m.add(n)
    return m
  })

  // ---- a sheet in the air: the far edge follows the near edge, so the paper bends
  const N = 26
  type Leaf = { group: THREE.Group; place(t: number): void; dispose(): void }
  const makeLeaf = (frontMap: THREE.Texture, backMap: THREE.Texture): Leaf => {
    const g = new THREE.PlaneGeometry(1, H, N, 1)
    const pos = g.attributes.position as THREE.BufferAttribute
    backMap.wrapS = THREE.RepeatWrapping
    backMap.repeat.x = -1
    const a = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: frontMap, roughness: 0.95, side: THREE.FrontSide }))
    const b = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: backMap, roughness: 0.95, side: THREE.BackSide }))
    a.castShadow = b.castShadow = true
    const group = new THREE.Group()
    group.add(a, b)
    book.add(group)
    return {
      group,
      place(t) {
        const base = mix(right(), left(), t) + 0.012
        const curl = 0.85 * Math.sin(Math.PI * t)
        let x = 0
        let y = base
        for (let i = 0; i <= N; i++) {
          for (const row of [0, 1]) pos.setXYZ(row * (N + 1) + i, x, y, row ? H / 2 : -H / 2)
          const at = Math.PI * t - curl * ((i + 0.5) / N)
          x += (Math.cos(at) * W) / N
          y += (Math.sin(at) * W) / N
        }
        pos.needsUpdate = true
        g.computeVertexNormals()
      },
      dispose() {
        book.remove(group)
        g.dispose()
        for (const m of [a, b]) (m.material.map?.dispose(), m.material.dispose())
      },
    }
  }

  // ---- poses. `fit` picks the distance so the book fills the window the same way everywhere.
  const narrow = () => canvas.clientWidth <= 760
  const poses: Record<PoseName, () => Pose> = {
    cover: () => ({ az: -0.24, el: 1.02, tx: W / 2 + 0.02, ty: 0.2, tz: 0.05, hw: narrow() ? 3.75 : 4.55, hh: 4.55, sx: 0, sy: 0.055 }),
    contents: () => ({ az: 0, el: Math.PI / 2, tx: 0, ty: 0.28, tz: 0, hw: W + 0.85, hh: H / 2 + 0.5, sx: 0, sy: 0 }),
    turn: () => ({ az: -0.1, el: 1.16, tx: 0, ty: 0.3, tz: 0, hw: W + 0.9, hh: H / 2 + 0.9, sx: 0, sy: 0 }),
    read: () => ({ az: 0, el: Math.PI / 2, tx: W * 0.5, ty: 0.28, tz: 0, hw: 1.2, hh: 1.45, sx: 0, sy: 0 }),
    story: () => (narrow() ? { az: -0.12, el: 0.72, tx: 0, ty: 0.75, tz: 0, hw: W + 0.75, hh: 3.2, sx: 0, sy: 0.2 } : { az: -0.22, el: 0.66, tx: 0, ty: 0.75, tz: 0, hw: 8.6, hh: 3.9, sx: -0.13, sy: 0 }),
  }
  const state: State = { ...poses.cover(), open: 0, pos: 0 }
  let pose: PoseName = "cover"
  const left = () => 0.07 + state.pos * (THICK - 0.14)
  const right = () => THICK - left()

  let w = 0
  let h = 0
  const aim = (p: Pose) => {
    const t = Math.tan((FOV * Math.PI) / 360)
    const d = Math.max(p.hh / t, p.hw / (t * (w / h)))
    camera.aspect = w / h
    camera.position.set(p.tx + d * Math.sin(p.az) * Math.cos(p.el), p.ty + d * Math.sin(p.el), p.tz + d * Math.cos(p.az) * Math.cos(p.el))
    camera.rotation.set(-p.el, p.az, 0)
    camera.setViewOffset(w, h, p.sx * w, p.sy * h, w, h)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }

  const layout = () => {
    const { open } = state
    const e = (THICK / 2) * open
    const turn = Math.PI * open
    for (const tab of tabs) tab.children[0]!.visible = open > 0.6
    back.position.x = e + (W + RIM) / 2
    spine.position.set(e, 0, 0)
    spine.rotation.z = Math.PI / 2 + turn / 2
    front.position.set(e + THICK * Math.cos(spine.rotation.z), THICK * Math.sin(spine.rotation.z), 0)
    front.rotation.z = turn
    frontBoard.position.x = (W + RIM) / 2
    const l = left()
    const r = right()
    const slide = -e
    blockL.scale.set(W, l, H)
    blockL.position.set(W / 2 + slide, -l / 2, 0)
    topL.position.set(W / 2 + slide, -l - 0.004, 0)
    blockR.scale.set(W, r, H)
    blockR.position.set(W / 2, r / 2, 0)
    topR.position.set(W / 2, r + 0.004, 0)
  }

  // ---- time. Everything is a tween; `rush` ends them all, so the reader never waits.
  type Tween = { t0: number; ms: number; step(t: number): void; done(): void }
  let tweens: Tween[] = []
  let live = 0
  let queued = false
  const run = (ms: number, step: (t: number) => void, delay = 0) =>
    new Promise<void>((done) => {
      if (calm() || fast || ms === 0 || document.hidden) return (step(1), wake(), done())
      tweens.push({ t0: performance.now() + delay, ms, step, done })
      wake()
    })
  const frame = (now: number) => {
    queued = false
    if (gone) return
    const ended: Tween[] = []
    tweens = tweens.filter((x) => {
      const t = Math.min(1, Math.max(0, (now - x.t0) / x.ms))
      if (now >= x.t0) x.step(t)
      if (t < 1) return true
      ended.push(x)
      return false
    })
    for (const tick of ticks) tick(now / 1000)
    layout()
    aim(state)
    renderer.render(scene, camera)
    for (const x of ended) x.done()
    if (tweens.length || live) wake()
  }
  const wake = () => {
    if (queued) return
    queued = true
    requestAnimationFrame(frame)
  }
  /** Set by `rush`, cleared by `begin`: the rest of the same trip is skipped too. */
  let fast = false
  const rush = () => {
    fast = true
    const all = tweens
    tweens = []
    for (const x of all) (x.step(1), x.done())
    wake()
  }
  const ticks = new Set<(clock: number) => void>()

  const theme = () => {
    scene.background = new THREE.Color(tone().bg)
    boardMat.color.set(tone().cover)
    blockMat.color.set(tone().paperEdge)
    for (const [m, map] of [[topL, printPage("left")], [topR, printPage("right")], [printed, printCover()]] as const) {
      const material = m.material as THREE.MeshStandardMaterial
      material.map?.dispose()
      material.map = map
      material.needsUpdate = true
    }
    wake()
  }
  const resize = () => {
    w = canvas.clientWidth
    h = canvas.clientHeight
    renderer.setSize(w, h, false)
    if (!tweens.length) Object.assign(state, poses[pose]())
    wake()
  }
  const sizes = new ResizeObserver(resize)
  sizes.observe(canvas)
  w = canvas.clientWidth
  h = canvas.clientHeight
  theme()
  // the site switches its theme with a class on <html>
  const repaint = new Set([theme])
  let dark = isDark()
  const themes = new MutationObserver(() => {
    if (isDark() === dark) return
    dark = !dark
    for (const fn of repaint) fn()
  })
  themes.observe(document.documentElement, { attributeFilter: ["class"] })
  let gone = false

  return {
    scene, kit: k, ticks, wake, rush, tone, repaint, cover,
    dispose() {
      gone = true
      rush()
      sizes.disconnect()
      themes.disconnect()
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return
        o.geometry.dispose()
        for (const m of [o.material].flat() as THREE.MeshStandardMaterial[]) (m.map?.dispose(), m.dispose())
      })
      renderer.dispose()
    },
    begin: () => void (fast = false),
    /** Moves camera, cover and thickness to a new state. */
    move(to: { pose?: PoseName; open?: number; pos?: number }, ms: number, delay = 0) {
      if (to.pose) pose = to.pose
      let a: State | null = null
      const b = { ...(to.pose ? poses[to.pose]() : {}), ...(to.open === undefined ? {} : { open: to.open }), ...(to.pos === undefined ? {} : { pos: to.pos }) } as Partial<State>
      return run(ms, (t) => {
        a ??= { ...state }
        const e = ease(t)
        for (const key of Object.keys(b) as (keyof State)[]) state[key] = mix(a[key], b[key]!, e)
      }, delay)
    },
    /** Turns `count` sheets. The last one shows the chapter the reader is going to. */
    async turn(dir: 1 | -1, count: number, to?: Chapter, ms = 600, delay = 0) {
      if (calm() || fast) return
      const gap = 85
      await Promise.all(Array.from({ length: count }, async (_, i) => {
        const last = i === count - 1
        const leaf = makeLeaf(printPage("right", dir < 0 && last ? to : undefined), printPage("left"))
        leaf.group.visible = false
        // while going forward, the target page waits underneath the last sheet
        await run(ms, (t) => {
          leaf.group.visible = true
          const e = ease(t)
          leaf.place(dir > 0 ? e : 1 - e)
          leaf.group.position.y = 0.004 * (dir > 0 ? i : count - i)
        }, delay + i * gap)
        leaf.dispose()
      }))
    },
    show(chapter?: Chapter) {
      const m = topR.material as THREE.MeshStandardMaterial
      m.map?.dispose()
      m.map = printPage("right", chapter)
      wake()
    },
    mark(i: number) {
      const from = tabs.map((t) => t.position.x)
      void run(180, (t) => tabs.forEach((tab, j) => (tab.position.x = mix(from[j]!, W - (j === i ? -0.1 : 0.06), ease(t)))))
    },
    /** Where the open pages are on screen, so the words can lie on the paper. */
    spread() {
      const was = { ...state }
      aim(poses.contents())
      const at = (x: number, z: number) => {
        const v = new THREE.Vector3(x, 0.28, z).project(camera)
        return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h] as const
      }
      const [x0, y0] = at(-W, -H / 2)
      const [x1, y1] = at(W, H / 2)
      aim(was)
      return { left: x0, top: y0, width: x1 - x0, height: y1 - y0 }
    },
    tween: run,
    /** Keep drawing while something in the scene moves. */
    keep(on: boolean) {
      live = on ? 1 : 0
      wake()
    },
    heights: () => ({ left: left(), right: right() }),
  }
}
export type Book = ReturnType<typeof createBook>

type Pt = [number, number]
/** The one picture on the cover: a thing from the book's everyday world, with the hero in it. */
function drawObject(c: CanvasRenderingContext2D, object: Cover["object"], mark: string) {
  const [x, y, s] = [520, 1010, 150]
  const p = (u: number, v: number, up: number): Pt => [x + (u - v) * 0.87 * s, y + (u + v) * 0.46 * s - up * s]
  const face = (color: string, ...pts: Pt[]) => {
    c.fillStyle = color
    c.beginPath()
    pts.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b)))
    c.closePath()
    c.fill()
  }
  /** Writing on a face that looks to the lower left. */
  const write = (at: Pt, size: number, dx: number, dy: number) => {
    c.save()
    c.transform(0.87, 0.46, 0, 1, ...at)
    c.fillStyle = solid.white
    c.font = `800 ${s * size}px ${DISPLAY}`
    c.textAlign = "center"
    c.fillText(mark, s * dx, s * dy)
    c.restore()
  }
  const block = (a: number, b: number, t: number, left: string, right: string, top: string) => {
    face(top, p(-a, -b, t), p(a, -b, t), p(a, b, t), p(-a, b, t))
    face(left, p(-a, b, 0), p(a, b, 0), p(a, b, t), p(-a, b, t))
    face(right, p(a, b, 0), p(a, -b, 0), p(a, -b, t), p(a, b, t))
  }
  const [a, b, t] = [1.35, 1.05, 1.05]
  const shadow = (a: number, b: number) => face("rgba(0,0,0,0.13)", p(-a, b + 0.55, 0), p(a + 0.1, b + 0.55, 0), p(a + 0.1, -b, 0), p(a, b, 0))
  if (object === "ticket") {
    // one sheet standing up, the hero itself
    shadow(1.15, 0.1)
    block(1.15, 0.1, 2.9, solid.paper, solid.grey, solid.paperShade)
    const strip = (from: number, to: number, w: number, color: string) => face(color, p(-1.15, 0.1, from), p(-1.15 + w, 0.1, from), p(-1.15 + w, 0.1, to), p(-1.15, 0.1, to))
    strip(1.5, 2.9, 2.3, solid.hero)
    for (const [z, w] of [[1.05, 1.7], [0.72, 1.7], [0.39, 1.1]] as const) face(solid.grey, p(-0.85, 0.1, z), p(-0.85 + w, 0.1, z), p(-0.85 + w, 0.1, z + 0.13), p(-0.85, 0.1, z + 0.13))
    return write(p(-1.15, 0.1, 2.9), 1.2, 1.15, 1.12)
  }
  shadow(a, b)
  if (object === "box") {
    // closed, with the hero's label on the front
    block(a, b, 1.9, solid.crate, solid.crateSide, solid.desk)
    face(solid.paperShade, p(-0.2, -b, 1.9), p(0.2, -b, 1.9), p(0.2, b, 1.9), p(-0.2, b, 1.9))
    face(solid.hero, p(-0.75, b, 0.45), p(0.75, b, 0.45), p(0.75, b, 1.5), p(-0.75, b, 1.5))
    return write(p(-0.75, b, 1.5), 0.9, 0.75, 0.83)
  }
  face(solid.crateIn, p(-a, -b, t), p(a, -b, t), p(a, b, t), p(-a, b, t))
  for (const [z, color] of [[-0.72, solid.paper], [-0.36, solid.paperShade], [0, solid.paper], [0.36, solid.hero], [0.72, solid.paperShade]] as const) {
    const hero = color === solid.hero
    const up = hero ? 2.35 : 1.62 + ((z * 10) % 3) * 0.05
    face(color, p(-0.95, z, 0.7), p(0.95, z, 0.7), p(0.95, z, up), p(-0.95, z, up))
    if (hero) write(p(-0.95, z, up), 0.9, 0.95, 0.83)
  }
  face(solid.crate, p(-a, b, 0), p(a, b, 0), p(a, b, t), p(-a, b, t))
  face(solid.crateSide, p(a, b, 0), p(a, -b, 0), p(a, -b, t), p(a, b, t))
  face(solid.crateIn, p(-0.42, b, 0.62), p(0.42, b, 0.62), p(0.42, b, 0.78), p(-0.42, b, 0.78))
}
