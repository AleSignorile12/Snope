import * as THREE from 'three'

type V3 = [number, number, number]
/** Puts four corners down as two triangles, seen from outside in the order given. */
const quad = (out: number[], a: V3, b: V3, c: V3, d: V3) => out.push(...a, ...b, ...c, ...a, ...c, ...d)
function solid(pos: number[], round = false) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  // On a ball the way out is the way from the middle: no facets.
  if (round) g.setAttribute('normal', new THREE.Float32BufferAttribute(pos, 3)), g.normalizeNormals()
  return g
}
const step = (a: number, b: number, x: number) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k) }

/** A part of a ball between two heights that change on the way round. Heights are shares of the radius; round is 0 at the face. */
export function shell(r: number, high: (round: number) => number, low: (round: number) => number, rows = 6, sides = 18) {
  const pos: number[] = []
  const at = (i: number, j: number): V3 => {
    const a = (i / sides) * Math.PI * 2
    const [top, bottom] = [high(a), low(a)].map((h) => Math.acos(Math.max(-1, Math.min(1, h))))
    const tilt = top + ((bottom - top) * j) / rows
    return [Math.sin(tilt) * Math.sin(a) * r, Math.cos(tilt) * r, -Math.sin(tilt) * Math.cos(a) * r]
  }
  for (let i = 0; i < sides; i++) for (let j = 0; j < rows; j++) quad(pos, at(i + 1, j + 1), at(i, j + 1), at(i, j), at(i + 1, j))
  return solid(pos, true)
}
/** Where a helmet ends: over the brow in front, over the ears and low at the back. */
export const brow = (round: number) => -0.46 + 0.72 * step(0.3, 0.75, Math.cos(round))

/** A goggle shape bent round the face: rounded ends and room for a nose. r: how far out, wide: how far round, tall: half its height. */
export function mask(r: number, thick: number, wide: number, tall: number, nose = 0.5, ends = 0.55) {
  const N = 18
  const pos: number[] = []
  const edge = (i: number, up: number): [a: number, y: number] => {
    const u = (i / N) * 2 - 1
    const h = tall * (1 - ends * Math.abs(u) ** 3.2)
    return [u * wide, up > 0 ? h : -h + tall * nose * (1 - step(0.06, 0.34, Math.abs(u)))]
  }
  const at = (i: number, up: number, far: number): V3 => { const [a, y] = edge(i, up); return [Math.sin(a) * far, y, -Math.cos(a) * far] }
  const [o, n] = [r, r - thick]
  for (let i = 0; i < N; i++) {
    quad(pos, at(i + 1, -1, o), at(i, -1, o), at(i, 1, o), at(i + 1, 1, o))
    quad(pos, at(i, 1, n), at(i + 1, 1, n), at(i + 1, 1, o), at(i, 1, o))
    quad(pos, at(i, -1, o), at(i + 1, -1, o), at(i + 1, -1, n), at(i, -1, n))
  }
  quad(pos, at(N, 1, o), at(N, 1, n), at(N, -1, n), at(N, -1, o))
  quad(pos, at(0, -1, o), at(0, -1, n), at(0, 1, n), at(0, 1, o))
  return solid(pos)
}

/** A lock of hair lying on the head: from a root to a tip, each as a way round (0 is the face) and a height. */
export interface Lock { from: [round: number, y: number]; to: [round: number, y: number]; wide: number; lift?: number; blunt?: boolean; flow?: number }
/** flat: under a hat, where nothing may stick out above the brow. flow: how far long hair swings out below the jaw. */
export function tuft(r: number, { from, to, wide, lift = 0.09, blunt, flow = 0 }: Lock, flat = false) {
  const N = 6
  const pos: number[] = []
  const at = (i: number, side: number): V3 => {
    const t = i / N
    const y = from[1] + (to[1] - from[1]) * t
    const round = y > 0 ? Math.max(0.3, Math.sqrt(Math.max(0, 1 - y * y))) : 1 - 0.12 * Math.min(1, y * y) + flow * Math.max(0, -y - 0.35)
    const w = wide * (blunt ? 1 - 0.18 * t : (0.55 + 0.45 * Math.sin(Math.min(1, t * 2.2) * 1.57)) * (1 - t ** 2.6))
    const a = from[0] + (to[0] - from[0]) * t ** 1.3 + (side * w) / 2 / round
    const out = side ? 0.965 : flat && y > 0.08 ? 0.995 : 1 + lift * Math.sin(Math.min(1, 0.25 + t) * 2.2)
    return [Math.sin(a) * round * out * r, y * r * (y > 0 ? out : 1), -Math.cos(a) * round * out * r]
  }
  for (let i = 0; i < N; i++) {
    quad(pos, at(i + 1, 0), at(i + 1, -1), at(i, -1), at(i, 0))
    quad(pos, at(i + 1, 1), at(i + 1, 0), at(i, 0), at(i, 1))
  }
  return solid(pos)
}
