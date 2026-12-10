import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
import {
  CUT_AT, DRIVE, DRIVE_2, FILE, HERO, MERGE, ORDERS, PRODUCT_COLOR, RANK_AT, REPORT_AT, SUMS, ease, execOfLane, fetchAt, fileAt, gateAt, landAt, mergeAt, mix, overNetwork,
  span, stampAt, sumOf, type Order, type Sum,
} from "./story"

export const C = {
  sky: "#dcebe4", ink: "#0f2e27", belt: "#1c5a4b", beltStripe: "#2b7461", cream: "#fffdf6", shade: "#cfe0d8",
  accent: "#ff5533", roof: "#f0a388", wood: "#e9b988", woodDark: "#cf9560", leaf: "#58ad83", leafDark: "#3d9270", bin: "#1f6b58", glass: "#8fd0ee",
}

/** Lanes sit by machine, not by number: E0 works on file 1, E1 on files 0 and 2. The gap between them is the network. */
const LANE_Z = [0, -6, 4]
const CORNER_X = 34
const R = 2.6
const BELT_FROM = 1.9
const GATE_X = 14
const ARCH_X = 22.5
const BELT_END_Z = -11
const RACK_Z = -13.4
const BIN_Z = -25
/** Bins 1 and 2 are worked on by E0, bins 0 and 3 by E1. */
const BIN_X = [34.6, 22.6, 27, 39]
const RANK_X = [34.2, 37, 39.8]
const RANK_Z = { Bắc: -33.6, Nam: -37 }
const BOARD = new THREE.Vector3(37, 0, -47)
const TOWER = new THREE.Vector3(11, 0, -14.5)
const BELT_Y = 0.8
const TOKEN = { w: 1.3, h: 0.26, d: 0.98 }
const OUT_BIN = new THREE.Vector3(16.6, 0.75, -10)
const OUT_RANK = new THREE.Vector3(45, 0.75, -37)
const STORES = new THREE.Vector3(4, 0.75, -11)

/** tilt: 0 lies flat, 1 stands upright facing the reader. */
type Pose = { p: THREE.Vector3; yaw: number; tilt?: number; k?: number }

/** Each file has its own belt: straight along x, a quarter turn, then straight along -z. */
function lane(z: number) {
  const x1 = CORNER_X + z - R
  const straight = x1 - BELT_FROM
  const arc = (R * Math.PI) / 2
  const z1 = z - R
  const length = straight + arc + (z1 - BELT_END_Z)
  const at = (d: number): Pose => {
    if (d <= straight) return { p: new THREE.Vector3(BELT_FROM + d, BELT_Y, z), yaw: 0 }
    if (d <= straight + arc) {
      const a = (d - straight) / R
      return { p: new THREE.Vector3(x1 + R * Math.sin(a), BELT_Y, z1 + R * Math.cos(a)), yaw: a }
    }
    return { p: new THREE.Vector3(CORNER_X + z, BELT_Y, z1 - (d - straight - arc)), yaw: Math.PI / 2 }
  }
  return { length, at, z }
}
const LANES = LANE_Z.map(lane)
const GATE_D = GATE_X - BELT_FROM
const ARCH_D = ARCH_X - BELT_FROM

export type Anchor = { id: string; at: THREE.Vector3 }

export function buildWorld(scene: THREE.Scene) {
  const materials = new Map<string, THREE.MeshStandardMaterial>()
  const mat = (color: string, rough = 0.85) => {
    let m = materials.get(color)
    if (!m) materials.set(color, (m = new THREE.MeshStandardMaterial({ color, roughness: rough })))
    return m
  }
  const geos = new Map<string, THREE.BufferGeometry>()
  const geo = (key: string, make: () => THREE.BufferGeometry) => {
    let g = geos.get(key)
    if (!g) geos.set(key, (g = make()))
    return g
  }
  const add = (g: THREE.BufferGeometry, color: string | THREE.Material | THREE.Material[], x: number, y: number, z: number, parent: THREE.Object3D = scene) => {
    const mesh = new THREE.Mesh(g, typeof color === "string" ? mat(color) : color)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  const box = (w: number, h: number, d: number, r = 0.12) =>
    geo(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)))
  const cyl = (a: number, b: number, h: number, n = 28) => geo(`c${a},${b},${h},${n}`, () => new THREE.CylinderGeometry(a, b, h, n))
  const ball = (r: number) => geo(`s${r}`, () => new THREE.SphereGeometry(r, 24, 18))

  const paint = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
    const canvas = document.createElement("canvas")
    canvas.width = w
    canvas.height = h
    draw(canvas.getContext("2d")!)
    const t = new THREE.CanvasTexture(canvas)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }
  /** Text painted on a flat surface. */
  const decal = (text: string, w: number, h: number, color: string, weight = 800) => {
    const map = paint(Math.round(w * 110), Math.round(h * 110), (c) => {
      c.fillStyle = color
      c.textAlign = "center"
      c.textBaseline = "middle"
      let size = h * 110 * 0.82
      c.font = `${weight} ${size}px "Bricolage Grotesque Variable"`
      size *= Math.min(1, (w * 110 * 0.94) / c.measureText(text).width)
      c.font = `${weight} ${size}px "Bricolage Grotesque Variable"`
      c.fillText(text, (w * 110) / 2, (h * 110) / 2 + size * 0.04)
    })
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  }
  const floorText = (text: string, size: number, x: number, z: number, color = "#ffffff") => {
    const m = decal(text, size, size, color)
    m.rotation.x = -Math.PI / 2
    m.position.set(x, 0.03, z)
    scene.add(m)
  }
  const pad = (w: number, d: number, x: number, z: number, color = "#c8ddd3") => {
    const m = add(box(w, 0.16, d, 0.08), color, x, -0.05, z)
    m.castShadow = false
  }

  // ground: shows only shadows, so the page background and the scene are the same colour
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ color: "#0c4a3a", opacity: 0.2 }))
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)

  // ---- belts
  const beltMap = paint(64, 128, (c) => {
    c.fillStyle = C.belt
    c.fillRect(0, 0, 64, 128)
    c.fillStyle = C.beltStripe
    c.fillRect(0, 0, 64, 18)
  })
  beltMap.wrapS = beltMap.wrapT = THREE.RepeatWrapping
  const beltMat = new THREE.MeshStandardMaterial({ map: beltMap, roughness: 0.9 })
  const ribbon = (l: (typeof LANES)[number], half: number, top: number, bottom: number | null) => {
    const n = 160
    const pos: number[] = []
    const uv: number[] = []
    const idx: number[] = []
    const ring = bottom === null ? [[-half, top], [half, top]] : [[-half, bottom], [-half, top], [half, top], [half, bottom]]
    for (let i = 0; i <= n; i++) {
      const d = (i / n) * l.length
      const { p, yaw } = l.at(d)
      ring.forEach(([o, y], k) => {
        pos.push(p.x + Math.sin(yaw) * o!, y!, p.z + Math.cos(yaw) * o!)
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
    g.computeVertexNormals()
    return bottom === null ? g : g.toNonIndexed()
  }
  const sideMat = new THREE.MeshStandardMaterial({ color: C.cream, roughness: 0.8, side: THREE.DoubleSide })
  for (const l of LANES) {
    const body = ribbon(l, 0.82, BELT_Y - 0.06, 0.3)
    body.computeVertexNormals()
    add(body, sideMat, 0, 0, 0)
    const top = add(ribbon(l, 0.66, BELT_Y, null), beltMat, 0, 0, 0)
    top.castShadow = false
    for (let d = 1; d < l.length; d += 2.6) {
      const { p, yaw } = l.at(d)
      for (const o of [-0.62, 0.62]) add(cyl(0.09, 0.09, 0.4, 10), C.ink, p.x + Math.sin(yaw) * o, 0.2, p.z + Math.cos(yaw) * o)
    }
  }

  // ---- stop 1: the shop and three crates
  pad(8.4, 12.4, -0.6, 0)
  const crate = (x: number, z: number, w: number, d: number, h: number, color: string, dark: string) => {
    const g = new THREE.Group()
    g.position.set(x, 0, z)
    scene.add(g)
    add(box(w - 0.2, 0.5, d - 0.2, 0.04), dark, 0, 0.35, 0, g)
    for (const s of [-1, 1]) {
      add(box(0.16, h, d, 0.06), color, (s * (w - 0.16)) / 2, 0.1 + h / 2, 0, g)
      add(box(w, h, 0.16, 0.06), color, 0, 0.1 + h / 2, (s * (d - 0.16)) / 2, g)
    }
    return g
  }
  LANE_Z.forEach((z, i) => {
    const g = crate(-0.2, z, 3.3, 2.6, 1.05, C.wood, C.woodDark)
    const n = decal(String(i), 0.8, 0.8, "#8a5423")
    n.position.set(-1.1, 0.64, 1.32)
    g.add(n)
  })
  const shop = new THREE.Group()
  shop.position.set(-3.5, 0, -11)
  scene.add(shop)
  add(box(9, 4.4, 5, 0.2), C.cream, 0, 2.2, 0, shop)
  add(box(9.4, 0.5, 5.4, 0.2), C.roof, 0, 4.5, 0, shop)
  for (let i = 0; i < 9; i++) {
    const a = add(box(0.98, 0.16, 1.7, 0.06), i % 2 ? C.cream : C.roof, -3.9 + i * 0.98, 2.95, 3.1, shop)
    a.rotation.x = 0.42
  }
  add(box(2.6, 1.5, 0.12, 0.05), C.glass, -2.6, 1.25, 2.5, shop)
  add(box(2.6, 1.5, 0.12, 0.05), C.glass, 2.6, 1.25, 2.5, shop)
  add(box(1.5, 2.1, 0.12, 0.05), C.ink, 0, 1.05, 2.5, shop)
  const sign = decal("SuperMart", 6, 1, C.ink)
  sign.position.set(0, 3.72, 2.53)
  shop.add(sign)
  floorText("1", 5.6, -1.2, 9.6)

  // ---- stop 2: three gates, the reject box, the control tower
  // one floor per executor, from the first task to the last; nothing but trucks crosses the gap
  const slab = (x0: number, x1: number, z0: number, z1: number) => pad(x1 - x0, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2, "#b9d6c8")
  slab(9, 29.4, -7.7, -4.3)
  slab(20.2, 29.4, -28, -7.6)
  slab(9, 41.8, -1.7, 6.6)
  slab(32.2, 41.8, -39.4, -1.6)
  const floorName = (name: string, x: number, z: number) => {
    const t = decal(name, 2, 1.3, "#2b7461")
    t.rotation.x = -Math.PI / 2
    t.position.set(x, 0.05, z)
    scene.add(t)
  }
  floorName("E0", 10.4, -6.9)
  floorName("E1", 18, 5.8)
  floorName("E0", 21.6, -10)
  floorName("E1", 40.6, -9.6)
  floorName("E0", 21.6, -27.2)
  floorName("E1", 33.6, -30.4)
  const gates = LANE_Z.map((z) => {
    const g = new THREE.Group()
    g.position.set(GATE_X, 0, z)
    scene.add(g)
    add(box(3, 2.5, 2.5, 0.3), C.cream, 0, 1.35, 0, g)
    add(box(0.1, 0.95, 1.6, 0.04), C.ink, 1.49, 1.18, 0, g)
    add(box(3.1, 0.34, 2.6, 0.15), C.roof, 0, 2.5, 0, g)
    add(box(1.5, 0.8, 0.08, 0.04), C.ink, -0.2, 1.55, 1.25, g)
    const bar = add(box(1.2, 0.18, 0.06, 0.03), "#7be0b5", -0.2, 1.55, 1.31, g)
    const press = add(cyl(0.5, 0.5, 0.9), C.belt, -0.4, 3, 0, g)
    add(cyl(0.72, 0.72, 0.2), C.ink, 0, 0.45, 0, press)
    const lampMat = new THREE.MeshStandardMaterial({ color: "#bcd6cb", emissive: "#ffcf4a", emissiveIntensity: 0 })
    add(ball(0.2), lampMat, 1, 2.85, 0.7, g)
    return { press, lampMat, bar }
  })
  crate(OUT_BIN.x, OUT_BIN.z, 3.1, 1.7, 1, "#a9b8b1", "#8b9c94")
  const tower = new THREE.Group()
  tower.position.copy(TOWER)
  scene.add(tower)
  add(cyl(1.9, 2.2, 0.5), C.shade, 0, 0.25, 0, tower)
  add(cyl(0.85, 1.15, 5), C.cream, 0, 2.9, 0, tower)
  add(cyl(1.75, 1.2, 0.5), C.ink, 0, 5.5, 0, tower)
  add(cyl(1.75, 1.75, 1.15), C.glass, 0, 6.3, 0, tower)
  add(cyl(2, 2, 0.35), C.roof, 0, 7, 0, tower)
  const dish = new THREE.Group()
  dish.position.y = 7.6
  tower.add(dish)
  add(cyl(0.07, 0.07, 1.1, 10), C.ink, 0, 0, 0, dish)
  add(box(1.7, 0.34, 0.12, 0.05), C.ink, 0, 0.55, 0, dish)
  const signals = LANE_Z.flatMap((z) => [0, 1, 2].map((k) => {
    const m = add(ball(0.13), new THREE.MeshBasicMaterial({ color: C.ink }), 0, 0, 0)
    m.castShadow = m.receiveShadow = false
    return { m, k, to: new THREE.Vector3(GATE_X - 0.4, 3.6, z) }
  }))
  const towerTop = TOWER.clone().setY(6.4)
  floorText("2", 5.6, GATE_X - 1, 10.6)
  floorText("3", 5.6, ARCH_X, 10.6)
  floorText("4", 5, 45.6, -11.5)
  floorText("5", 5, 45.6, -18.8)
  floorText("6", 5, 45.6, -25.4)
  floorText("7", 5, 45.6, -32.2)

  // ---- stop 3: four bins
  BIN_X.forEach((x, i) => {
    const g = crate(x, BIN_Z, 3.3, 3.5, 0.92, C.bin, "#14493c")
    const n = decal(String(i), 0.85, 0.85, "#ffffff")
    n.position.set(0, 0.56, 1.77)
    g.add(n)
  })

  // ---- the small table of shops: one original, then one copy in the memory of each executor
  crate(STORES.x, STORES.z, 2.5, 2.1, 0.8, C.wood, C.woodDark)
  const storeFace = paint(390, 294, (c) => {
    c.fillStyle = "#ffffff"
    c.fillRect(0, 0, 390, 294)
    c.fillStyle = C.belt
    c.fillRect(0, 0, 390, 84)
    c.textBaseline = "middle"
    c.fillStyle = "#ffffff"
    c.font = '700 54px "Bricolage Grotesque Variable"'
    c.fillText("Cửa hàng", 24, 45)
    c.fillStyle = C.ink
    c.font = '700 52px "Bricolage Grotesque Variable"'
    ;["S1 Bắc", "S2 Bắc", "S3 Nam", "S4 Nam"].forEach((t, i) => c.fillText(t, 20 + (i % 2) * 190, 138 + Math.floor(i / 2) * 84))
  })
  const storeCard = (k: number, tint = "#ffffff") => {
    const g = new THREE.Group()
    add(box(TOKEN.w, 0.16, TOKEN.d, 0.05), tint, 0, 0, 0, g)
    const top = new THREE.Mesh(new THREE.PlaneGeometry(TOKEN.w - 0.06, TOKEN.d - 0.06), new THREE.MeshStandardMaterial({ map: storeFace, color: tint, roughness: 0.75 }))
    top.rotation.x = -Math.PI / 2
    top.position.y = 0.085
    g.add(top)
    g.scale.setScalar(k)
    scene.add(g)
    return g
  }
  storeCard(1.5, "#e6e0d0").position.copy(STORES)
  const storeFlying = storeCard(1.5)
  const storeCopies = [storeCard(1.5), storeCard(1.5)]
  const trays = [{ z: -6, d: 2.9 }, { z: 2, d: 6.9 }].map(({ z, d }) => {
    for (const side of [-1, 1]) add(box(0.9, 2.3, 0.22, 0.08), C.cream, ARCH_X, 1.15, z + (side * (d - 0.22)) / 2)
    add(box(2.3, 0.22, d, 0.1), C.cream, ARCH_X, 2.35, z)
    for (const side of [-1, 1]) add(box(2.3, 0.34, 0.12, 0.05), C.glass, ARCH_X, 2.6, z + side * 0.95)
    for (const side of [-1, 1]) add(box(0.12, 0.34, 2, 0.05), C.glass, ARCH_X + side * 1.1, 2.6, z)
    return new THREE.Vector3(ARCH_X, 2.62, z)
  })

  // ---- local disks: one shuffle file per task, four compartments each
  const hole = (laneIndex: number, bin: number) =>
    new THREE.Vector3(CORNER_X + LANE_Z[laneIndex]! + (bin % 2 ? 0.86 : -0.86), bin < 2 ? 2.12 : 0.86, RACK_Z + 0.5)
  LANE_Z.forEach((z) => {
    const g = new THREE.Group()
    g.position.set(CORNER_X + z, 0, RACK_Z)
    scene.add(g)
    add(box(3.6, 2.8, 0.14, 0.05), "#2b7461", 0, 1.45, -0.7, g)
    for (const x of [-1.78, 0, 1.78]) add(box(0.14, 2.8, 1.5, 0.05), C.shade, x, 1.45, 0, g)
    for (const y of [0.16, 1.42, 2.78]) add(box(3.7, 0.14, 1.5, 0.05), C.shade, 0, y, 0, g)
    add(box(4, 0.3, 1.9, 0.12), C.bin, 0, 3, 0, g)
    for (let i = 0; i < 4; i++) {
      const n = decal(String(i), 0.95, 0.95, "#a9d3c2")
      n.position.set(i % 2 ? 0.86 : -0.86, i < 2 ? 2.1 : 0.8, -0.61)
      g.add(n)
    }
  })

  // ---- the network: the only way from one floor to the other
  const road = (z: number, d: number) => {
    const m = add(box(20, 0.1, d, 0.04), "#8fa39a", 31, 0.02, z)
    m.castShadow = false
    for (let x = 22.4; x < 41; x += 2.2) add(box(1, 0.02, 0.12, 0.01), C.cream, x, 0.09, z).castShadow = false
  }
  road(-18.6, 4.8)
  road(-29.6, 2.4)
  const makeTruck = (z: number, dir: 1 | -1) => {
    const g = new THREE.Group()
    g.position.z = z
    g.rotation.y = dir === 1 ? 0 : Math.PI
    scene.add(g)
    add(box(4.5, 0.24, 1.7, 0.08), C.cream, 0, 0.72, 0, g)
    for (const side of [-1, 1]) add(box(4.5, 0.3, 0.1, 0.04), C.shade, 0, 0.92, side * 0.82, g)
    add(box(1.2, 1.5, 1.7, 0.2), C.belt, 2.95, 1.15, 0, g)
    add(box(0.1, 0.55, 1.35, 0.04), C.glass, 3.53, 1.42, 0, g)
    for (const x of [-1.4, 2.7]) for (const side of [-0.8, 0.8]) add(cyl(0.36, 0.36, 0.26), C.ink, x, 0.38, side, g).rotation.x = Math.PI / 2
    return g
  }
  const TRIPS = [
    { z: -17.4, x: [25, 37.6], when: DRIVE },
    { z: -19.9, x: [37, 25], when: DRIVE },
    { z: -29.6, x: [25, 32.4], when: DRIVE_2 },
  ] as const
  const trucks = TRIPS.map((trip) => makeTruck(trip.z, trip.x[1] > trip.x[0] ? 1 : -1))
  const truckX = (i: number, s: number) => {
    const { x, when } = TRIPS[i]!
    return mix(x[0], x[1], ease(span(s, when[0], when[1])))
  }
  /** Rows that ride: E0 sends 9, 10 and 12; E1 sends 2 and 6. */
  const seatOf = (o: Order, s: number) => {
    const i = execOfLane(o.lane)
    const riders = ORDERS.filter((x) => overNetwork(x) && execOfLane(x.lane) === i)
    return new THREE.Vector3(truckX(i, s) + (riders.indexOf(o) - (riders.length - 1) / 2) * 1.42, 0.85, TRIPS[i]!.z)
  }

  // ---- ranking: one row per region, then the report
  for (const [region, z] of Object.entries(RANK_Z)) {
    const bed = add(box(8.7, 0.16, 2.1, 0.08), "#d9eee3", RANK_X[1]!, 0.06, z)
    bed.castShadow = false
    const t = decal(region, 2.2, 1.2, "#2b7461")
    t.rotation.x = -Math.PI / 2
    t.position.set(RANK_X[1]!, 0.16, z + 1.75)
    t.position.y = 0.05
    scene.add(t)
    RANK_X.forEach((x, i) => {
      const n = decal(String(i + 1), 1.3, 1.3, "#8fbfab")
      n.rotation.x = -Math.PI / 2
      n.position.set(x, 0.16, z)
      scene.add(n)
    })
  }
  crate(OUT_RANK.x, OUT_RANK.z, 2.9, 2.4, 1, "#a9b8b1", "#8b9c94")
  pad(13, 6, BOARD.x, BOARD.z + 0.6)
  add(box(9.4, 5.9, 0.4, 0.16), C.belt, BOARD.x, 3.7, BOARD.z)
  add(box(8.9, 5.4, 0.1, 0.05), C.cream, BOARD.x, 3.7, BOARD.z + 0.2)
  for (const x of [-3.6, 3.6]) add(box(0.4, 1, 0.5, 0.1), C.ink, BOARD.x + x, 0.4, BOARD.z)
  const boardText = (text: string, width: number, height: number, x: number, y: number) => {
    const t = decal(text, width, height, C.ink)
    t.position.set(BOARD.x + x, y, BOARD.z + 0.27)
    scene.add(t)
  }
  boardText("Bán chạy nhất quý 4/2026", 7.6, 0.72, 0, 5.95)
  boardText("Bắc", 1.6, 0.62, -2.15, 5.15)
  boardText("Nam", 1.6, 0.62, 2.15, 5.15)

  // ---- scenery, kept off the route
  const tree = (x: number, z: number, k: number) => {
    const g = new THREE.Group()
    g.position.set(x, 0, z)
    g.scale.setScalar(k)
    scene.add(g)
    add(cyl(0.14, 0.18, 1, 10), C.woodDark, 0, 0.5, 0, g)
    add(ball(0.85), C.leaf, 0, 1.6, 0, g)
    add(ball(0.6), C.leafDark, 0.35, 2.25, -0.1, g)
    return g
  }
  const trees = (
    [[-9, -4, 1.2], [-9.5, 1, 0.9], [-8, 5, 1.1], [4.5, -7, 0.9], [7, -18, 1.2], [5, 8, 1], [7, 9, 0.8], [16, -16, 1.1], [17.5, -13.5, 0.9], [15.5, -23, 1.2],
      [47, -1, 1.2], [46, 3, 0.9], [44.5, -5, 1.1], [13.5, -33, 1.2], [18, -31, 0.9], [23, -33, 1.1], [26.5, -36, 1.2], [28, -42, 0.9], [30, 10, 1], [33, 11, 1.2], [49, -42, 1.1], [47, -45, 0.9]] as const
  ).map(([x, z, k]) => tree(x, z, k))
  const house = (x: number, z: number, w: number, h: number, d: number, roof: string) => {
    add(box(w, h, d, 0.18), C.cream, x, h / 2, z)
    add(box(w + 0.3, 0.36, d + 0.3, 0.15), roof, x, h + 0.1, z)
    for (let i = 0; i < Math.floor(w / 1.3); i++)
      for (let j = 0; j < Math.floor(h / 1.5); j++) {
        const win = add(box(0.6, 0.75, 0.08, 0.03), C.glass, x - w / 2 + 0.85 + i * 1.3, 1.05 + j * 1.4, z + d / 2)
        win.castShadow = false
      }
  }
  house(9, -27, 4.2, 5.4, 3.6, "#f2d08a")
  house(49, 9, 4.4, 4, 4, "#a9c4ea")
  house(17, -41, 5.6, 4.6, 4, C.roof)
  house(25, -50, 4.4, 6.2, 4, "#f2d08a")
  house(50, -52, 4, 3.6, 4, "#a9c4ea")

  // ---- tokens: one per order
  const face = (o: Order, stamped: boolean) =>
    paint(390, 294, (c) => {
      const color = PRODUCT_COLOR[o.product]
      c.fillStyle = "#ffffff"
      c.fillRect(0, 0, 390, 294)
      c.fillStyle = color
      c.fillRect(0, 0, 390, 100)
      c.fillStyle = o.product === "Bánh" ? C.ink : "#ffffff"
      c.font = '700 70px "Bricolage Grotesque Variable"'
      c.textBaseline = "middle"
      c.fillText(o.product, 26, 54)
      c.textAlign = "right"
      c.font = '700 50px "Bricolage Grotesque Variable"'
      c.fillText(`đơn ${o.id}`, 368, 55)
      c.textAlign = "left"
      c.fillStyle = C.ink
      c.font = '800 150px "Bricolage Grotesque Variable"'
      c.fillText(String(o.amount), 22, 206)
      c.textAlign = "right"
      c.font = '700 64px "Bricolage Grotesque Variable"'
      c.fillStyle = stamped ? C.belt : "#8aa39a"
      c.fillText(stamped ? o.region : o.store, 366, 210)
    })
  const homeOf = (o: Order) => new THREE.Vector3(-0.2 + (o.slot < 2 ? 0.72 : -0.72), 0.75, LANE_Z[o.lane]! + (o.slot % 2 ? -0.54 : 0.54))
  /** Two rows of one task can share a compartment: the second stands a little behind. */
  const holeOf = (o: Order) => {
    const same = ORDERS.filter((x) => x.lane === o.lane && x.bin === o.bin)
    const i = same.indexOf(o)
    return hole(o.lane, o.bin!).add(new THREE.Vector3(i * 0.14, i * 0.1, -i * 0.34))
  }
  const tokens = ORDERS.map((o) => {
    const side = mat("#ffffff", 0.7)
    const before = new THREE.MeshStandardMaterial({ map: face(o, false), roughness: 0.75 })
    const after = new THREE.MeshStandardMaterial({ map: face(o, true), roughness: 0.75 })
    const g = new THREE.Group()
    add(box(TOKEN.w, TOKEN.h, TOKEN.d, 0.05), side, 0, 0, 0, g)
    if (o.id === HERO) add(box(TOKEN.w + 0.16, 0.14, TOKEN.d + 0.16, 0.05), C.accent, 0, -0.05, 0, g)
    const top = new THREE.Mesh(new THREE.PlaneGeometry(TOKEN.w - 0.06, TOKEN.d - 0.06), before)
    top.rotation.x = -Math.PI / 2
    top.position.y = TOKEN.h / 2 + 0.004
    top.receiveShadow = true
    g.add(top)
    scene.add(g)
    // reading a file leaves the file as it was: a pale copy stays in the crate
    const left = new THREE.Group()
    left.position.copy(homeOf(o))
    left.position.y += TOKEN.h / 2 - 0.03
    add(box(TOKEN.w - 0.06, TOKEN.h, TOKEN.d - 0.06, 0.05), "#d9d3c4", 0, 0, 0, left)
    const print = new THREE.Mesh(new THREE.PlaneGeometry(TOKEN.w - 0.12, TOKEN.d - 0.12), new THREE.MeshStandardMaterial({ map: before.map, color: "#cfc8b8", roughness: 0.9 }))
    print.rotation.x = -Math.PI / 2
    print.position.y = TOKEN.h / 2 + 0.004
    left.add(print)
    scene.add(left)
    // the shuffle file also stays on disk after it was read
    let kept: THREE.Group | null = null
    if (o.bin !== null) {
      kept = new THREE.Group()
      add(box(TOKEN.w - 0.04, TOKEN.h, TOKEN.d - 0.04, 0.05), "#c9d6cf", 0, 0, 0, kept)
      const trace = new THREE.Mesh(new THREE.PlaneGeometry(TOKEN.w - 0.1, TOKEN.d - 0.1), new THREE.MeshStandardMaterial({ map: after.map, color: "#b9c9c1", roughness: 0.9 }))
      trace.rotation.x = -Math.PI / 2
      trace.position.y = TOKEN.h / 2 + 0.004
      kept.add(trace)
      kept.position.copy(holeOf(o))
      kept.rotation.x = Math.PI / 2
      scene.add(kept)
    }
    return { o, g, top, before, after, kept }
  })
  const inBin = new Map<number, THREE.Vector3>()
  const filled = [0, 0, 0, 0]
  for (const o of [...ORDERS].sort((a, b) => landAt(a) - landAt(b))) {
    if (o.bin === null) continue
    const n = filled[o.bin]!++
    inBin.set(o.id, new THREE.Vector3(BIN_X[o.bin]! + (n % 2 ? 0.72 : -0.72), 0.78, BIN_Z + (o.bin === 3 ? 1.08 : 0.3) - Math.floor(n / 2) * 1.08))
  }

  // one token per group after the sum
  const heroSum = sumOf(ORDERS.find((o) => o.id === HERO)!)
  const sumFace = (x: Sum) =>
    paint(390, 294, (c) => {
      c.fillStyle = "#ffffff"
      c.fillRect(0, 0, 390, 294)
      c.fillStyle = PRODUCT_COLOR[x.product]
      c.fillRect(0, 0, 390, 100)
      c.fillStyle = x.product === "Bánh" ? C.ink : "#ffffff"
      c.textBaseline = "middle"
      c.font = '700 60px "Bricolage Grotesque Variable"'
      c.fillText(x.product, 22, 54)
      c.textAlign = "right"
      c.fillText(x.region, 370, 54)
      c.textAlign = "center"
      c.fillStyle = C.ink
      c.font = '800 178px "Bricolage Grotesque Variable"'
      c.fillText(String(x.amount), 195, 204)
    })
  const sums = SUMS.map((x, i) => {
    const g = new THREE.Group()
    add(box(TOKEN.w, TOKEN.h, TOKEN.d, 0.05), mat("#ffffff", 0.7), 0, 0, 0, g)
    if (i === heroSum) add(box(TOKEN.w + 0.16, 0.14, TOKEN.d + 0.16, 0.05), C.accent, 0, -0.05, 0, g)
    const face = new THREE.MeshStandardMaterial({ map: sumFace(x), roughness: 0.75 })
    const top = new THREE.Mesh(new THREE.PlaneGeometry(TOKEN.w - 0.06, TOKEN.d - 0.06), face)
    top.rotation.x = -Math.PI / 2
    top.position.y = TOKEN.h / 2 + 0.004
    g.add(top)
    scene.add(g)
    const mates = SUMS.filter((y) => y.bin === x.bin)
    const j = mates.indexOf(x)
    const seat = new THREE.Vector3(BIN_X[x.bin]!, 0.78, BIN_Z)
    if (mates.length > 1) seat.add(new THREE.Vector3(j < 2 ? (j ? 0.78 : -0.78) : 0, 0, j < 2 ? 0.75 : -0.65))
    return { x, g, face, seat }
  })

  const pin = new THREE.Group()
  add(ball(0.24), C.accent, 0, 0.5, 0, pin)
  const cone = add(geo("cone", () => new THREE.ConeGeometry(0.17, 0.5, 20)), C.accent, 0, 0.16, 0, pin)
  cone.rotation.x = Math.PI
  scene.add(pin)

  const hop = (a: THREE.Vector3, b: THREE.Vector3, t: number, height: number) =>
    new THREE.Vector3().lerpVectors(a, b, t).setY(mix(a.y, b.y, t) + Math.sin(Math.PI * t) * height)

  /** Where an order is at story time s. Pure: scrolling back plays everything in reverse. */
  function pose(o: Order, s: number): Pose {
    const l = LANES[o.lane]!
    const lift = TOKEN.h / 2
    const home = homeOf(o)
    const out = 27 + o.slot * 2
    const start = l.at(0.7).p
    let p: THREE.Vector3
    let yaw = 0
    let tilt = 0
    let k = 1
    if (s < out + 2.6) {
      p = hop(home, start, ease(span(s, out, out + 2.6)), 1.6)
    } else {
      const kept = o.bin !== null
      const gate = gateAt(o)
      const stamp = stampAt(o)
      let d = mix(0.7, GATE_D - 2.6 - o.slot * 1.6, ease(span(s, out + 2.6, 43)))
      d = mix(d, GATE_D, ease(span(s, gate - 2.5, gate)))
      d = mix(d, kept ? ARCH_D - 1.9 - o.slot * 1.6 : GATE_D + 3.6, ease(span(s, gate, kept ? gate + 4 : gate + 2)))
      if (kept) {
        d = mix(d, ARCH_D, ease(span(s, stamp - 2, stamp)))
        d = mix(d, ARCH_D + 7.2 - o.slot * 1.6, ease(span(s, stamp, stamp + 3)))
        d = mix(d, l.length - 0.8 - o.slot * 1.6, ease(span(s, 87, 98)))
        // the line moves up as the ones in front leave
        d += 1.6 * o.slot * ease(span(s, 99, fileAt(o)))
      }
      ;({ p, yaw } = l.at(Math.min(d, l.length - 0.8)))
      if (!kept) {
        const seat = OUT_BIN.clone().setX(OUT_BIN.x + (o.lane ? 0.72 : -0.72))
        p = hop(p, seat, ease(span(s, gate + 2, gate + 5)), 3.4)
        yaw = 0
      } else if (s > fileAt(o)) {
        const t = ease(span(s, fileAt(o), fileAt(o) + FILE))
        p = hop(p, holeOf(o).setY(holeOf(o).y - lift), t, 1.1)
        yaw = mix(Math.PI / 2, 0, t)
        tilt = t
        const bin = inBin.get(o.id)!
        const leave = fetchAt(o)
        if (overNetwork(o)) {
          const on = ease(span(s, leave, leave + 3))
          p = hop(p, seatOf(o, s), on, 1.8)
          tilt *= 1 - on
          p = hop(p, bin, ease(span(s, DRIVE[1], landAt(o))), 2.6)
        } else {
          const t2 = ease(span(s, leave, landAt(o)))
          p = hop(p, bin, t2, 3)
          tilt *= 1 - t2
        }
        const i = sumOf(o)
        const m = ease(span(s, mergeAt(i), mergeAt(i) + MERGE))
        p = hop(p, sums[i]!.seat, m, 0.7)
        k = 1 - ease(span(m, 0.75, 1))
      }
    }
    p.y += lift
    return { p, yaw, tilt, k }
  }

  /** Where a group is: its bin, the ranking floor, then the report. */
  function sumPose(i: number, s: number): Pose {
    const { x, seat } = sums[i]!
    const born = ease(span(s, mergeAt(i) + MERGE * 0.55, mergeAt(i) + MERGE))
    const z = RANK_Z[x.region]
    const first = new THREE.Vector3(RANK_X[x.arrives]!, 0.14, z)
    let p = seat.clone()
    if (x.bin === 1) {
      p = hop(p, new THREE.Vector3(truckX(2, s), 0.85, TRIPS[2].z), ease(span(s, 153, 155.6)), 2)
      p = hop(p, first, ease(span(s, DRIVE_2[1], 162.5)), 1.8)
    } else p = hop(p, first, ease(span(s, 154 + i * 0.5, 159.5 + i * 0.5)), 2.6)
    const order = ease(span(s, RANK_AT, RANK_AT + 4.5))
    const place = new THREE.Vector3(RANK_X[x.rank - 1]!, 0.14, z)
    p = hop(p, place, order, x.arrives === x.rank - 1 ? 0 : 0.8 + x.arrives * 0.9)
    let k = born * mix(1.1, 1.55, ease(span(s, 154, 161)))
    let tilt = 0
    if (x.rank === 3) {
      const cut = ease(span(s, CUT_AT + 1, CUT_AT + 4.5))
      p = hop(p, OUT_RANK, cut, 2.2)
      k *= 1 - cut * 0.15
    } else {
      const t = ease(span(s, REPORT_AT + x.rank * 0.8, REPORT_AT + 5 + x.rank * 0.8))
      p = hop(p, new THREE.Vector3(BOARD.x + (x.region === "Bắc" ? -2.15 : 2.15), x.rank === 1 ? 3.75 : 2.05, BOARD.z + 0.42), t, 2)
      k = mix(k, x.rank === 1 ? 1.62 : 1.32, t)
      tilt = t
    }
    p.y += (TOKEN.h / 2) * k * (1 - tilt)
    return { p, yaw: 0, tilt, k }
  }

  // ring on the ground around the thing being explained
  const ringMat = new THREE.MeshBasicMaterial({ color: C.ink, transparent: true, opacity: 0, depthWrite: false })
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.965, 1, 96), ringMat)
  ring.rotation.x = -Math.PI / 2
  scene.add(ring)
  const mark = (at: readonly [number, number, number] | undefined, k: number) => {
    ringMat.opacity = at ? 0.55 * k : 0
    if (at) {
      ring.position.set(at[0], 0.07, at[1])
      ring.scale.setScalar(at[2] * mix(1.5, 1, k))
    }
  }

  const heroPos = new THREE.Vector3()
  const grey = new THREE.Color("#b9c4bf")
  const white = new THREE.Color("#ffffff")

  const place = (g: THREE.Group, { p, yaw, tilt = 0, k = 1 }: Pose) => {
    g.position.copy(p)
    g.rotation.set((tilt * Math.PI) / 2, yaw, 0, "YXZ")
    g.visible = k > 0.01
    g.scale.setScalar(Math.max(0.01, k))
  }

  function update(s: number, clock: number) {
    const inside = [0, 0, 0]
    for (const t of tokens) {
      const at = pose(t.o, s)
      place(t.g, at)
      const gate = gateAt(t.o)
      t.top.material = s > stampAt(t.o) && t.o.bin !== null ? t.after : t.before
      const dropped = t.o.bin === null ? span(s, gate, gate + 2) : 0
      t.before.color.copy(white).lerp(grey, dropped)
      inside[t.o.lane] = Math.max(inside[t.o.lane]!, 1 - Math.min(1, Math.abs(s - gate) / 1.3))
      if (t.kept) t.kept.visible = s > fetchAt(t.o)
      if (t.o.id === HERO) heroPos.copy(at.p)
    }
    sums.forEach(({ x, g, face }, i) => {
      const at = sumPose(i, s)
      place(g, at)
      face.color.copy(white).lerp(grey, x.rank === 3 ? span(s, CUT_AT, CUT_AT + 1.5) : 0)
      // order 7 lives on inside its group
      if (i === heroSum) heroPos.lerp(at.p, ease(span(s, mergeAt(i) + MERGE * 0.6, mergeAt(i) + MERGE)))
    })
    trucks.forEach((t, i) => (t.position.x = truckX(i, s)))
    // the shop table goes to the driver once, then one copy to each machine
    const up = ease(span(s, 64, 69))
    storeFlying.position.copy(hop(STORES, towerTop, up, 2.5))
    storeFlying.visible = s > 64 && s < 71
    storeFlying.scale.setScalar(1.5 * mix(1, 0.5, span(s, 68, 71)))
    storeCopies.forEach((g, i) => {
      const t = ease(span(s, 70.5 + i * 0.6, 75.5 + i * 0.6))
      g.visible = t > 0
      g.position.copy(hop(towerTop, trays[i]!, t, 2.5))
      g.scale.setScalar(1.5 * mix(0.5, 1, t))
    })
    gates.forEach((g, i) => {
      g.press.position.y = 3.1 - inside[i]! * 0.5
      g.lampMat.emissiveIntensity = inside[i]! * 1.8
      g.bar.scale.x = Math.max(0.05, span(s, 45, 58))
    })
    pin.position.copy(heroPos)
    // on the board the orange edge is enough; a pin would cover the numbers
    pin.visible = s < REPORT_AT + 3
    pin.position.y += 0.35 + Math.sin(clock * 2.4) * 0.07
    const talking = Math.min(span(s, 11, 14), 1 - span(s, 58, 62))
    for (const { m, k, to } of signals) {
      const t = (clock * 0.35 + k / 3) % 1
      m.position.copy(hop(towerTop, to, t, 1.4))
      m.scale.setScalar(Math.max(0.001, talking * Math.sin(Math.PI * t)))
    }
    dish.rotation.y = clock * 0.7
    beltMap.offset.y = -(s * 0.5 + clock * 0.12)
    trees.forEach((t, i) => (t.rotation.z = Math.sin(clock * 0.9 + i * 1.7) * 0.025))
    return heroPos
  }

  const anchors: Anchor[] = [
    ...LANE_Z.map((z, i) => ({ id: `file-${i}`, at: new THREE.Vector3(-2.5, 0.9, z + 1.1) })),
    ...LANE_Z.map((z, i) => ({ id: `task-${i}`, at: new THREE.Vector3(GATE_X - 0.4, 4.1, z) })),
    { id: "exec-0", at: new THREE.Vector3(10.4, 0.4, -6.9) },
    { id: "exec-1", at: new THREE.Vector3(18, 0.4, 5.8) },
    { id: "driver", at: TOWER.clone().setY(8.9) },
    { id: "stores", at: STORES.clone().setY(2) },
    { id: "ram-0", at: trays[0]!.clone().setY(3.7) },
    { id: "ram-1", at: trays[1]!.clone().setY(3.7) },
    ...LANE_Z.map((z, i) => ({ id: `disk-${i}`, at: new THREE.Vector3(CORNER_X + z, 3.6, RACK_Z) })),
    ...trucks.map((t, i) => ({ id: `truck-${i}`, at: t.position })),
    { id: "out", at: new THREE.Vector3(OUT_BIN.x, 1.9, OUT_BIN.z) },
    { id: "cut", at: new THREE.Vector3(OUT_RANK.x, 2, OUT_RANK.z) },
    ...BIN_X.map((x, i) => ({ id: `bin-${i}`, at: new THREE.Vector3(x, 1.9, BIN_Z - 1.8) })),
    { id: "hero", at: pin.position },
  ]
  return { update, mark, anchors }
}
