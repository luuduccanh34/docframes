import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
import { t as tr, type Locale, type Localized } from "@docframes/i18n"
import type { Face, Journey, Place } from "./schema"
import { DISPLAY_FONT, PARCEL as PARCEL_SKIN, skin as C } from "./skin"
import { BELT_Y, PARCEL, countAt, darkOf, faceAt, greyOf, leadAt, mix, mixVec, poseOf, slotPose, span, truckAt, type BeltPath, type Timeline, type Vec } from "./timeline"

/** The fixed look of the ten shapes (SPEC section 5), built from a journey. One shape, one meaning. */
export function buildWorld(scene: THREE.Scene, journey: Journey, tl: Timeline, locale: Locale) {
  const { world } = journey
  const say = (v: Localized) => tr(v, locale)
  const trash: { dispose(): void }[] = []
  const own = <T extends { dispose(): void }>(x: T) => (trash.push(x), x)

  const materials = new Map<string, THREE.MeshStandardMaterial>()
  const mat = (color: string) => {
    let m = materials.get(color)
    if (!m) materials.set(color, (m = own(new THREE.MeshStandardMaterial({ color, roughness: 0.85 }))))
    return m
  }
  const geos = new Map<string, THREE.BufferGeometry>()
  const geo = (key: string, make: () => THREE.BufferGeometry) => {
    let g = geos.get(key)
    if (!g) geos.set(key, (g = own(make())))
    return g
  }
  const add = (g: THREE.BufferGeometry, color: string | THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = scene) => {
    const mesh = new THREE.Mesh(g, typeof color === "string" ? mat(color) : color)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  const box = (w: number, h: number, d: number, r = 0.12) => geo(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)))
  const cyl = (a: number, b: number, h: number, n = 28) => geo(`c${a},${b},${h},${n}`, () => new THREE.CylinderGeometry(a, b, h, n))
  const ball = (r: number) => geo(`s${r}`, () => new THREE.SphereGeometry(r, 24, 18))
  const plane = (w: number, h: number) => geo(`p${w},${h}`, () => new THREE.PlaneGeometry(w, h))

  const paint = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
    const canvas = document.createElement("canvas")
    canvas.width = w
    canvas.height = h
    draw(canvas.getContext("2d")!)
    const t = own(new THREE.CanvasTexture(canvas))
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }
  /** Sets the largest font that fits and returns the size. */
  const fit = (c: CanvasRenderingContext2D, text: string, weight: number, size: number, width: number) => {
    c.font = `${weight} ${size}px ${DISPLAY_FONT}`
    const k = Math.min(1, width / c.measureText(text).width)
    c.font = `${weight} ${size * k}px ${DISPLAY_FONT}`
    return size * k
  }
  const decal = (text: string, w: number, h: number, color: string) => {
    const map = paint(Math.round(w * 110), Math.round(h * 110), (c) => {
      c.fillStyle = color
      c.textAlign = "center"
      c.textBaseline = "middle"
      const size = fit(c, text, 800, h * 90, w * 103)
      c.fillText(text, w * 55, h * 55 + size * 0.04)
    })
    return new THREE.Mesh(plane(w, h), own(new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })))
  }
  const onFloor = (text: string, w: number, h: number, x: number, z: number, color: string, y = 0.05) => {
    const m = decal(text, w, h, color)
    m.rotation.x = -Math.PI / 2
    m.position.set(x, y, z)
    scene.add(m)
  }
  const pad = (w: number, d: number, x: number, z: number, color: string | THREE.Material) => (add(box(w, 0.16, d, 0.08), color, x, -0.05, z).castShadow = false)
  const group = (x: number, z: number) => {
    const g = new THREE.Group()
    g.position.set(x, 0, z)
    scene.add(g)
    return g
  }

  const ground = new THREE.Mesh(plane(500, 500), own(new THREE.ShadowMaterial({ color: "#0c4a3a", opacity: 0.2 })))
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)

  const white = new THREE.Color("#ffffff")
  const grey = new THREE.Color(C.grey)
  const ticks: ((s: number, clock: number) => void)[] = []

  // ---- floors: one material each, so a machine can go dark
  for (const floor of world.floors) {
    const m = own(new THREE.MeshStandardMaterial({ color: C.floor, roughness: 0.85 }))
    const [lit, off] = [new THREE.Color(C.floor), new THREE.Color(C.dark)]
    for (const [x0, z0, x1, z1] of floor.rects) pad(Math.abs(x1 - x0), Math.abs(z1 - z0), (x0 + x1) / 2, (z0 + z1) / 2, m)
    for (const [x, z] of floor.names) onFloor(floor.name, Math.max(2, floor.name.length * 0.85), 1.3, x, z, C.stripe)
    ticks.push((s) => m.color.copy(lit).lerp(off, darkOf(tl, floor.id, s)))
  }
  for (const [x0, z0, x1, z1] of world.scenery.pads) pad(Math.abs(x1 - x0), Math.abs(z1 - z0), (x0 + x1) / 2, (z0 + z1) / 2, C.pad)
  journey.stations.forEach((station, i) => station.mark && onFloor(String(i), 5, 5, ...station.mark, "#ffffff", 0.03))

  // ---- belts
  const beltMap = paint(64, 128, (c) => {
    c.fillStyle = C.belt
    c.fillRect(0, 0, 64, 128)
    c.fillStyle = C.stripe
    c.fillRect(0, 0, 64, 18)
  })
  beltMap.wrapS = beltMap.wrapT = THREE.RepeatWrapping
  const beltMat = own(new THREE.MeshStandardMaterial({ map: beltMap, roughness: 0.9 }))
  const sideMat = own(new THREE.MeshStandardMaterial({ color: C.paper, roughness: 0.8, side: THREE.DoubleSide }))
  const ribbon = (l: BeltPath, half: number, top: number, bottom: number | null) => {
    const n = Math.max(40, Math.round(l.length * 4))
    const pos: number[] = []
    const uv: number[] = []
    const idx: number[] = []
    const ring = bottom === null ? [[-half, top], [half, top]] : [[-half, bottom], [-half, top], [half, top], [half, bottom]]
    for (let i = 0; i <= n; i++) {
      const d = (i / n) * l.length
      const { p, yaw } = l.at(d)
      ring.forEach(([o, y], k) => {
        pos.push(p[0] + Math.sin(yaw) * o!, y!, p[2] + Math.cos(yaw) * o!)
        uv.push(k / (ring.length - 1), d / 0.9)
      })
      if (i < n)
        for (let k = 0; k < ring.length - 1; k++) {
          const a = i * ring.length + k
          const b = a + ring.length
          idx.push(a, a + 1, b, a + 1, b + 1, b)
        }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    const done = bottom === null ? g : g.toNonIndexed()
    done.computeVertexNormals()
    return own(done)
  }
  for (const l of tl.belts.values()) {
    add(ribbon(l, 0.82, BELT_Y - 0.06, 0.3), sideMat, 0, 0, 0)
    add(ribbon(l, 0.66, BELT_Y, null), beltMat, 0, 0, 0).castShadow = false
    for (let d = 1; d < l.length; d += 2.6) {
      const { p, yaw } = l.at(d)
      for (const o of [-0.62, 0.62]) add(cyl(0.09, 0.09, 0.4, 10), C.ink, p[0] + Math.sin(yaw) * o, 0.2, p[2] + Math.cos(yaw) * o)
    }
  }
  ticks.push((s, clock) => (beltMap.offset.y = -(s * 0.5 + clock * 0.12)))

  // ---- places
  const crate = (g: THREE.Group, w: number, d: number, h: number, color: string, dark: string) => {
    add(box(w - 0.2, 0.5, d - 0.2, 0.04), dark, 0, 0.35, 0, g)
    for (const s of [-1, 1]) {
      add(box(0.16, h, d, 0.06), color, (s * (w - 0.16)) / 2, 0.1 + h / 2, 0, g)
      add(box(w, h, 0.16, 0.06), color, 0, 0.1 + h / 2, (s * (d - 0.16)) / 2, g)
    }
  }
  const TONE = { raw: [C.wood, C.woodDark, C.woodInk], done: [C.bin, C.binDark, "#ffffff"], out: [C.out, C.outDark, "#ffffff"] } as const
  const tops = new Map<string, Vec>()
  const HEIGHT: Record<Place["shape"], number> = { bin: 1.9, shelf: 3.6, tray: 3.7, gate: 4.1, tower: 8.9, panel: 4.3, lamp: 2.9, report: 7 }
  const draw = (place: Place) => {
    const [x, z] = place.at
    const g = group(x, z)
    tops.set(place.id, [x, HEIGHT[place.shape], z])
    switch (place.shape) {
      case "bin": {
        const [cols, rows] = place.grid
        if (place.flat) {
          add(box(cols * 2.8 + 0.3, 0.16, rows * 2.1, 0.08), C.spot, 0, 0.06, 0, g).castShadow = false
          for (let i = 0; i < cols * rows; i++) {
            const at = slotPose(place, i).p
            onFloor(String(i + 1), 1.3, 1.3, at[0], at[2], C.spotInk, 0.16)
          }
          if (place.number) onFloor(place.number, 2.2, 1.2, x, z + rows * 1.05 + 0.7, C.stripe)
          tops.set(place.id, [x, 1, z - rows])
          return
        }
        const [w, d] = [cols * 1.44 + 0.42, rows * 1.08 + 0.44]
        const [color, dark, ink] = TONE[place.tone]
        crate(g, w, d, 1, color, dark)
        if (place.number) {
          const n = decal(place.number, Math.min(w - 0.5, Math.max(0.85, place.number.length * 0.55)), 0.85, ink)
          n.position.set(0, 0.6, d / 2 + 0.02)
          g.add(n)
        }
        tops.set(place.id, [x, 1.9, z - d / 2])
        return
      }
      case "shelf": {
        const [cols, rows] = place.grid
        const w = cols * 1.78
        const h = rows * 1.26
        add(box(w + 0.04, h + 0.28, 0.14, 0.05), C.stripe, 0, h / 2 + 0.2, -0.7, g)
        for (let i = 0; i <= cols; i++) add(box(0.14, h + 0.28, 1.5, 0.05), C.shade, (i - cols / 2) * 1.76, h / 2 + 0.2, 0, g)
        for (let i = 0; i <= rows; i++) add(box(w + 0.14, 0.14, 1.5, 0.05), C.shade, 0, 0.16 + i * 1.28, 0, g)
        add(box(w + 0.44, 0.3, 1.9, 0.12), C.bin, 0, h + 0.5, 0, g)
        for (let i = 0; i < cols * rows; i++) {
          const n = decal(place.marks?.[i] ?? String(i), 0.95, 0.95, "#a9d3c2")
          n.position.set(((i % cols) - (cols - 1) / 2) * 1.72, 0.86 + (rows - 1 - Math.floor(i / cols)) * 1.26, -0.61)
          g.add(n)
        }
        if (place.name) {
          const n = decal(place.name, Math.min(w, place.name.length * 0.42), 0.6, "#ffffff")
          n.rotation.x = -Math.PI / 2
          n.position.set(0, h + 0.66, 0.3)
          g.add(n)
        }
        tops.set(place.id, [x, h + 1.1, z])
        return
      }
      case "tray": {
        for (const side of [-1, 1]) add(box(0.9, 2.3, 0.22, 0.08), C.paper, 0, 1.15, (side * (place.depth - 0.22)) / 2, g)
        add(box(2.3, 0.22, place.depth, 0.1), C.paper, 0, 2.35, 0, g)
        for (const side of [-1, 1]) {
          add(box(2.3, 0.34, 0.12, 0.05), C.glass, 0, 2.6, side * 0.95, g)
          add(box(0.12, 0.34, 2, 0.05), C.glass, side * 1.1, 2.6, 0, g)
        }
        return
      }
      case "gate": {
        add(box(3, 2.5, 2.5, 0.3), C.paper, 0, 1.35, 0, g)
        add(box(0.1, 0.95, 1.6, 0.04), C.ink, 1.49, 1.18, 0, g)
        add(box(3.1, 0.34, 2.6, 0.15), C.roof, 0, 2.5, 0, g)
        add(box(1.5, 0.8, 0.08, 0.04), C.ink, -0.2, 1.55, 1.25, g)
        const bar = add(box(1.2, 0.18, 0.06, 0.03), C.ok, -0.2, 1.55, 1.31, g)
        const press = add(cyl(0.5, 0.5, 0.9), C.belt, -0.4, 3, 0, g)
        add(cyl(0.72, 0.72, 0.2), C.ink, 0, 0.45, 0, press)
        const lamp = own(new THREE.MeshStandardMaterial({ color: "#bcd6cb", emissive: C.warn, emissiveIntensity: 0 }))
        add(ball(0.2), lamp, 1, 2.85, 0.7, g)
        const visits = tl.visits.get(place.id) ?? []
        ticks.push((s) => {
          const inside = visits.reduce((most, at) => Math.max(most, 1 - Math.min(1, Math.abs(s - at) / 1.3)), 0)
          press.position.y = 3.1 - inside * 0.5
          lamp.emissiveIntensity = inside * 1.8
          bar.scale.x = Math.max(0.05, visits.length ? span(s, visits[0]! - 2, visits.at(-1)! + 2) : 0)
        })
        return
      }
      case "tower": {
        add(cyl(1.9, 2.2, 0.5), C.shade, 0, 0.25, 0, g)
        add(cyl(0.85, 1.15, 5), C.paper, 0, 2.9, 0, g)
        add(cyl(1.75, 1.2, 0.5), C.ink, 0, 5.5, 0, g)
        add(cyl(1.75, 1.75, 1.15), C.glass, 0, 6.3, 0, g)
        add(cyl(2, 2, 0.35), C.roof, 0, 7, 0, g)
        const dish = new THREE.Group()
        dish.position.y = 7.6
        g.add(dish)
        add(cyl(0.07, 0.07, 1.1, 10), C.ink, 0, 0, 0, dish)
        add(box(1.7, 0.34, 0.12, 0.05), C.ink, 0, 0.55, 0, dish)
        ticks.push((_, clock) => (dish.rotation.y = clock * 0.7))
        return
      }
      case "panel": {
        const h = 1.1 + place.rows.length * 0.85
        for (const side of [-1, 1]) add(box(0.22, 1.4, 0.22, 0.06), C.ink, side * 1.6, 0.6, 0, g)
        add(box(4.6, h, 0.3, 0.14), C.belt, 0, 1 + h / 2, 0, g)
        add(box(4.3, h - 0.3, 0.08, 0.04), C.paper, 0, 1 + h / 2, 0.15, g)
        const title = decal(say(place.title), 4, 0.6, C.stripe)
        title.position.set(0, 0.5 + h, 0.21)
        g.add(title)
        tops.set(place.id, [x, h + 1.5, z])
        place.rows.forEach(([key, first], i) => {
          const y = 0.5 + h - 0.8 - i * 0.82
          const name = decal(say(key), 2.15, 0.6, C.soft)
          name.position.set(-0.98, y, 0.21)
          g.add(name)
          const values = [{ s: -Infinity, value: first }, ...tl.notes.filter((n) => n.panel === place.id && n.row === i)].map((v) => {
            const m = decal(say(v.value), 1.9, 0.8, C.ink)
            m.position.set(1.12, y, 0.21)
            g.add(m)
            return { s: v.s, m }
          })
          ticks.push((s) => values.forEach((v, j) => {
            v.m.visible = s >= v.s && s < (values[j + 1]?.s ?? Infinity)
            v.m.scale.setScalar(1 + (v.s === -Infinity ? 0 : 0.5 * Math.sin(Math.PI * span(s, v.s, v.s + 2))))
          }))
        })
        return
      }
      case "lamp": {
        add(cyl(0.1, 0.14, 1.5, 12), C.ink, 0, 0.75, 0, g)
        const glow = own(new THREE.MeshStandardMaterial({ color: C.ok, roughness: 0.5 }))
        // shape changes too, so the state never depends on colour alone
        const round = add(ball(0.42), glow, 0, 1.8, 0, g)
        const cone = add(geo("warn", () => new THREE.ConeGeometry(0.55, 0.95, 3)), glow, 0, 1.9, 0, g)
        const cube = add(box(0.8, 0.8, 0.8, 0.06), glow, 0, 1.9, 0, g)
        cube.rotation.set(Math.PI / 4, 0, Math.PI / 4)
        ticks.push((s) => {
          const now = tl.lamps.filter((l) => l.id === place.id && s >= l.a && s <= l.b + 1.5).at(-1)?.state ?? "ok"
          glow.color.set(C[now])
          round.visible = now === "ok"
          cone.visible = now === "warn"
          cube.visible = now === "error"
        })
        return
      }
      case "report": {
        pad(13, 6, x, z + 0.6, C.pad)
        add(box(9.4, 5.9, 0.4, 0.16), C.belt, 0, 3.7, 0, g)
        add(box(8.9, 5.4, 0.1, 0.05), C.paper, 0, 3.7, 0.2, g)
        for (const side of [-3.6, 3.6]) add(box(0.4, 1, 0.5, 0.1), C.ink, side, 0.4, 0, g)
        const write = (text: string, w: number, h: number, dx: number, y: number) => {
          const m = decal(text, w, h, C.ink)
          m.position.set(dx, y, 0.27)
          g.add(m)
        }
        write(say(place.title), 7.6, 0.72, 0, 5.95)
        place.columns.forEach((name, i) => write(say(name), 2.6, 0.62, (i - (place.columns.length - 1) / 2) * 4.3, 5.15))
        return
      }
    }
  }
  world.places.forEach(draw)

  // ---- trucks, each on its own piece of road
  const trucks = world.trucks.map((truck) => {
    const dx = truck.to[0] - truck.from[0]
    const dz = truck.to[1] - truck.from[1]
    const n = Math.hypot(dx, dz)
    const yaw = Math.atan2(-dz, dx)
    const road = new THREE.Group()
    road.position.set((truck.from[0] + truck.to[0]) / 2, 0, (truck.from[1] + truck.to[1]) / 2)
    road.rotation.y = yaw
    scene.add(road)
    add(box(n + 7.6, 0.1, 2.5, 0.04), C.road, 0, 0.02, 0, road).castShadow = false
    for (let d = -n / 2 - 2.8; d < n / 2 + 3; d += 2.2) add(box(1, 0.02, 0.12, 0.01), C.paper, d, 0.09, 0, road).castShadow = false
    const g = new THREE.Group()
    g.rotation.y = yaw
    scene.add(g)
    add(box(4.5, 0.24, 1.7, 0.08), C.paper, 0, 0.72, 0, g)
    for (const side of [-1, 1]) add(box(4.5, 0.3, 0.1, 0.04), C.shade, 0, 0.92, side * 0.82, g)
    add(box(1.2, 1.5, 1.7, 0.2), C.belt, 2.95, 1.15, 0, g)
    add(box(0.1, 0.55, 1.35, 0.04), C.glass, 3.53, 1.42, 0, g)
    for (const x of [-1.4, 2.7]) for (const side of [-0.8, 0.8]) add(cyl(0.36, 0.36, 0.26), C.ink, x, 0.38, side, g).rotation.x = Math.PI / 2
    return { id: truck.id, g }
  })

  // ---- background: no labels, no meaning
  const { shop, trees, houses } = world.scenery
  if (shop) {
    const g = group(...shop.at)
    add(box(9, 4.4, 5, 0.2), C.paper, 0, 2.2, 0, g)
    add(box(9.4, 0.5, 5.4, 0.2), C.roof, 0, 4.5, 0, g)
    for (let i = 0; i < 9; i++) add(box(0.98, 0.16, 1.7, 0.06), i % 2 ? C.paper : C.roof, -3.9 + i * 0.98, 2.95, 3.1, g).rotation.x = 0.42
    for (const x of [-2.6, 2.6]) add(box(2.6, 1.5, 0.12, 0.05), C.glass, x, 1.25, 2.5, g)
    add(box(1.5, 2.1, 0.12, 0.05), C.ink, 0, 1.05, 2.5, g)
    const sign = decal(shop.text, 6, 1, C.ink)
    sign.position.set(0, 3.72, 2.53)
    g.add(sign)
  }
  trees.forEach(([x, z, k], i) => {
    const g = group(x, z)
    g.scale.setScalar(k)
    add(cyl(0.14, 0.18, 1, 10), C.woodDark, 0, 0.5, 0, g)
    add(ball(0.85), C.leaf, 0, 1.6, 0, g)
    add(ball(0.6), C.leafDark, 0.35, 2.25, -0.1, g)
    ticks.push((_, clock) => (g.rotation.z = Math.sin(clock * 0.9 + i * 1.7) * 0.025))
  })
  houses.forEach(([x, z, w, h, d], n) => {
    add(box(w, h, d, 0.18), C.paper, x, h / 2, z)
    add(box(w + 0.3, 0.36, d + 0.3, 0.15), C.houses[n % C.houses.length]!, x, h + 0.1, z)
    for (let i = 0; i < Math.floor(w / 1.3); i++) for (let j = 0; j < Math.floor(h / 1.5); j++) add(box(0.6, 0.75, 0.08, 0.03), C.glass, x - w / 2 + 0.85 + i * 1.3, 1.05 + j * 1.4, z + d / 2).castShadow = false
  })

  // ---- parcels
  const faces = new Map<string, THREE.Texture>()
  const print = (face: Face, color: keyof typeof PARCEL_SKIN) => {
    const key = JSON.stringify([face, color])
    const old = faces.get(key)
    if (old) return old
    const { fill, ink } = PARCEL_SKIN[color]
    const map = paint(390, 294, (c) => {
      c.fillStyle = "#ffffff"
      c.fillRect(0, 0, 390, 294)
      c.fillStyle = fill
      c.fillRect(0, 0, 390, 100)
      c.fillStyle = ink
      c.textBaseline = "middle"
      const tag = say(face.tag)
      const side = face.side && say(face.side)
      fit(c, tag, 700, 64, side ? 200 : 350)
      c.fillText(tag, 22, 54)
      if (side) {
        c.textAlign = "right"
        fit(c, side, 700, 54, 135)
        c.fillText(side, 370, 55)
      }
      c.fillStyle = C.ink
      if (face.lines) {
        c.textAlign = "left"
        face.lines.forEach((line, i) => (fit(c, say(line), 700, 52, 175), c.fillText(say(line), 20 + (i % 2) * 190, 148 + Math.floor(i / 2) * 84)))
      } else if (face.value) {
        const value = say(face.value)
        c.textAlign = face.note ? "left" : "center"
        fit(c, value, 800, face.note ? 150 : 178, face.note ? 205 : 350)
        c.fillText(value, face.note ? 22 : 195, 206)
        if (face.note) {
          c.textAlign = "right"
          c.fillStyle = C.belt
          fit(c, say(face.note), 700, 64, 140)
          c.fillText(say(face.note), 368, 212)
        }
      }
    })
    faces.set(key, map)
    return map
  }
  const bodyMat = own(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.7 }))
  const slab = (map: THREE.Texture, color: string, shrink = 0) => {
    const g = new THREE.Group()
    const side = shrink ? mat(color) : own(bodyMat.clone())
    add(box(PARCEL.w - shrink, PARCEL.h, PARCEL.d - shrink, 0.05), side, 0, PARCEL.h / 2, 0, g)
    const top = new THREE.Mesh(plane(PARCEL.w - 0.06 - shrink, PARCEL.d - 0.06 - shrink), own(new THREE.MeshStandardMaterial({ map, color, roughness: 0.78 })))
    top.rotation.x = -Math.PI / 2
    top.position.y = PARCEL.h + 0.004
    top.receiveShadow = true
    g.add(top)
    scene.add(g)
    return { g, side: side as THREE.MeshStandardMaterial, top: top.material as THREE.MeshStandardMaterial }
  }
  const put = (g: THREE.Object3D, { p, yaw, tilt, k }: ReturnType<typeof poseOf>, scale: number) => {
    g.visible = k > 0.01
    g.scale.setScalar(Math.max(0.001, k * scale))
    g.rotation.set((tilt * Math.PI) / 2, yaw, 0, "YXZ")
    // lying: p is under it. standing: p is its middle.
    g.position.set(p[0], p[1], p[2] - tilt * (PARCEL.h / 2) * k * scale)
  }
  const parcels = [...tl.tracks.values()].map((track) => {
    const { color, scale } = track
    const prints = track.faces.map((f) => print(f.face, color))
    const body = slab(prints[0]!, "#ffffff")
    const edge = add(box(PARCEL.w + 0.16, 0.14, PARCEL.d + 0.16, 0.05), C.hero, 0, 0.08, 0, body.g)
    for (const ghost of track.ghosts) {
      const { g } = slab(print(ghost.face, color), C.ghost, 0.05)
      put(g, ghost.pose, scale)
      ticks.push((s) => (g.visible = s >= ghost.s))
    }
    return { track, prints, body, edge, scale }
  })

  // ---- orders are light, data has a body
  const signals = tl.signals.flatMap((signal) =>
    signal.to.flatMap((to) =>
      [0, 1, 2].map((k) => {
        const m = add(ball(0.13), own(new THREE.MeshBasicMaterial({ color: C.ink })), 0, 0, 0)
        m.castShadow = m.receiveShadow = false
        const end = (id: string): Vec => {
          const [x, y, z] = tops.get(id)!
          return [x, world.places.find((p) => p.id === id)!.shape === "tower" ? 6.4 : y - 0.6, z]
        }
        return { m, k, a: end(signal.from), b: end(to), from: signal.a, until: signal.b }
      }),
    ),
  )

  const pin = new THREE.Group()
  add(ball(0.24), C.hero, 0, 0.5, 0, pin)
  add(geo("cone", () => new THREE.ConeGeometry(0.17, 0.5, 20)), C.hero, 0, 0.16, 0, pin).rotation.x = Math.PI
  scene.add(pin)

  const ringMat = own(new THREE.MeshBasicMaterial({ color: C.ink, transparent: true, opacity: 0, depthWrite: false }))
  const ring = new THREE.Mesh(geo("ring", () => new THREE.RingGeometry(0.965, 1, 96)), ringMat)
  ring.rotation.x = -Math.PI / 2
  scene.add(ring)

  return {
    /** Ring on the ground around the thing being explained. */
    mark(at: readonly [number, number, number] | undefined, k: number) {
      ringMat.opacity = at ? 0.55 * k : 0
      if (!at) return
      ring.position.set(at[0], 0.07, at[1])
      ring.scale.setScalar(at[2] * mix(1.5, 1, k))
    },
    update(s: number, clock: number) {
      for (const tick of ticks) tick(s, clock)
      const lead = leadAt(tl, s)
      for (const { track, prints, body, edge, scale } of parcels) {
        put(body.g, poseOf(tl, track, s), scale)
        body.top.map = prints[faceAt(track, s)]!
        body.top.color.copy(white).lerp(grey, greyOf(track, s))
        body.side.color.copy(body.top.color)
        edge.visible = track.id === lead.id
      }
      for (const { id, g } of trucks) g.position.set(...truckAt(tl, journey, id, s))
      for (const { m, k, a, b, from, until } of signals) {
        const t = (clock * 0.35 + k / 3) % 1
        const on = Math.min(span(s, from, from + 1.5), 1 - span(s, until - 1.5, until))
        const p = mixVec(a, b, t)
        m.position.set(p[0], p[1] + Math.sin(Math.PI * t) * 1.4, p[2])
        m.scale.setScalar(Math.max(0.001, on * Math.sin(Math.PI * t)))
      }
      // on the board the orange edge is enough; a pin would cover the numbers
      const board = world.places.find((p) => p.id === lead.on)?.shape === "report"
      const standing = world.places.find((p) => p.id === lead.on)?.shape === "shelf"
      pin.visible = !board
      pin.position.set(lead.p[0], lead.p[1] + (standing ? 0.75 : 0.5) + Math.sin(clock * 2.4) * 0.07, lead.p[2])
      return lead
    },
    /** Where the label of a thing hangs. */
    anchor(id: string, s: number): Vec {
      const top = tops.get(id)
      if (top) return top
      if (world.trucks.some((t) => t.id === id)) {
        const [x, , z] = truckAt(tl, journey, id, s)
        return [x, 2.9, z]
      }
      const [x, z] = world.floors.find((f) => f.id === id)?.names[0] ?? [0, 0]
      return [x, 0.4, z]
    },
    count: (id: string, s: number) => countAt(tl, id, s),
    dispose() {
      for (const x of trash) x.dispose()
    },
  }
}
export type World = ReturnType<typeof buildWorld>
