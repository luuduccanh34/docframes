import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

export const DISPLAY = '"Bricolage Grotesque Variable"'

/** Canvas texture at the size of a page or a sign. */
export function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext("2d")!)
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

export function wrap(c: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [""]
  for (const word of text.split(" ")) {
    const next = `${lines.at(-1)} ${word}`.trim()
    if (c.measureText(next).width > width) lines.push(word)
    else lines[lines.length - 1] = next
  }
  return lines
}

/** Small set of solid shapes, same look as frame 1. */
export function kit() {
  const mats = new Map<string, THREE.MeshStandardMaterial>()
  const mat = (color: string) => {
    let m = mats.get(color)
    if (!m) mats.set(color, (m = new THREE.MeshStandardMaterial({ color, roughness: 0.85 })))
    return m
  }
  const geos = new Map<string, THREE.BufferGeometry>()
  const geo = (key: string, make: () => THREE.BufferGeometry) => {
    let g = geos.get(key)
    if (!g) geos.set(key, (g = make()))
    return g
  }
  const add = (parent: THREE.Object3D, g: THREE.BufferGeometry, color: string | THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(g, typeof color === "string" ? mat(color) : color)
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = true
    parent.add(m)
    return m
  }
  const box = (w: number, h: number, d: number, r = 0.04) => geo(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)))
  const cyl = (a: number, b: number, h: number, n = 28) => geo(`c${a},${b},${h},${n}`, () => new THREE.CylinderGeometry(a, b, h, n))
  const ball = (r: number) => geo(`s${r}`, () => new THREE.SphereGeometry(r, 28, 20))
  const cap = (r: number) => geo(`h${r}`, () => new THREE.SphereGeometry(r, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.52))
  const sign = (text: string, w: number, h: number, color: string) => {
    const map = paint(Math.round(w * 220), Math.round(h * 220), (c) => {
      c.fillStyle = color
      c.textAlign = "center"
      c.textBaseline = "middle"
      c.font = `800 ${h * 180}px ${DISPLAY}`
      const k = Math.min(1, (w * 210) / c.measureText(text).width)
      c.font = `800 ${h * 180 * k}px ${DISPLAY}`
      c.fillText(text, w * 110, h * 118)
    })
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  }
  return { mat, add, box, cyl, ball, cap, sign }
}
export type Kit = ReturnType<typeof kit>
