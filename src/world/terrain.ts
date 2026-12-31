import * as THREE from 'three'
import { RAMP } from '../look/palettes'
import type { PlaceId } from '../look/places'
import { seeded } from './random'

/** One mountain, from the summit at z = 0 down to the village. Downhill is -z. The shortest is this long. */
const LENGTH = 3600
/** Each mountain is longer than the one before: metres put in above the lake, STRETCH metres down. More room, more points. */
const EXTRA: Record<PlaceId, number> = { alps: 0, japan: 450, patagonia: 950, norway: 1600 }
export const STRETCH = 2345
/** How far to each side the runs, the finds and the map reach. You can keep riding past it, there is no end. */
export const EDGE = 400
export const SLOPE = 0.2
/** Side of one square piece of ground, and of the squares it is made of. */
export const CHUNK = 200
const CELL = 5

/** Side runs: where they leave the main run, where they come back, and how far out they swing. */
export type SideRun = [from: number, to: number, out: number]
export interface Mountain {
  place: PlaceId
  /** Metres from top to bottom, and how many of them the shortest mountain doesn't have. */
  length: number
  extra: number
  phase: [number, number, number]
  runs: SideRun[]
  lake: { x: number; z: number; rx: number; rz: number }
  /** Middle of the canyon, on the first side run. */
  canyon: number
}

const SEEDS: Record<PlaceId, number> = { alps: 11, japan: 24, norway: 37, patagonia: 58 }
const W = [(Math.PI * 2) / 1250, (Math.PI * 2) / 330, (Math.PI * 2) / 62]
const A = [62, 10, 3]
const smooth = (a: number, b: number, v: number) => {
  const k = Math.max(0, Math.min(1, (v - a) / (b - a)))
  return k * k * (3 - 2 * k)
}

function shape(place: PlaceId): Mountain {
  const rand = seeded(SEEDS[place])
  const turn = Math.PI * 2
  const phase: Mountain['phase'] = [rand() * turn, rand() * turn, rand() * turn]
  const s = rand() < 0.5 ? -1 : 1
  const extra = EXTRA[place]
  const runs: SideRun[] = [
    [380, 1640, s * (125 + rand() * 30)],
    [1480, 2860 + extra, -s * (135 + rand() * 30)],
    [2300 + extra, 3120 + extra, s * (90 + rand() * 25)],
  ]
  const z = -(2440 + extra + rand() * 120)
  const x = A[0] * Math.sin(W[0] * z + phase[0]) + A[1] * Math.sin(W[1] * z + phase[1])
  const canyon = 950 + rand() * 120
  // The longer ones have a fourth side run.
  if (extra) runs.push([1760, 2240 + extra, s * (100 + rand() * 40)])
  return { place, length: LENGTH + extra, extra, phase, runs, lake: { x, z, rx: 78, rz: 38 }, canyon }
}

/** The mountain everything is standing on right now. There is only ever one. */
export let mountain = shape('alps')
export function setMountain(place: PlaceId) {
  mountain = shape(place)
}

/** Where something d metres down the shortest mountain is on this one. */
export const down = (d: number) => (d < STRETCH ? d : d + mountain.extra)

/** Sideways position of the main run at a given z. */
export const pathX = (z: number) => {
  let x = 0
  for (let i = 0; i < 3; i++) x += A[i] * Math.sin(W[i] * z + mountain.phase[i])
  return x
}
export const pathSlope = (z: number) => {
  let s = 0
  for (let i = 0; i < 3; i++) s += A[i] * W[i] * Math.cos(W[i] * z + mountain.phase[i])
  return s
}
/** Sideways position of a side run, or null where it doesn't exist. */
export const sideX = ([from, to, out]: SideRun, z: number): number | null => {
  const k = (-z - from) / (to - from)
  return k <= 0 || k >= 1 ? null : pathX(z) + out * Math.sin(Math.PI * k) ** 2
}
/** Metres to the nearest run. */
export function offRun(x: number, z: number): number {
  const main = pathX(z)
  let d = Math.abs(x - main)
  for (const [from, to, out] of mountain.runs) {
    const k = (-z - from) / (to - from)
    if (k > 0 && k < 1) d = Math.min(d, Math.abs(x - main - out * Math.sin(Math.PI * k) ** 2))
  }
  return d
}

/** Same curves for the shader, which draws old tracks down every run. */
export const RUNS_GLSL = /* glsl */ `
uniform vec3 uPath;
uniform vec3 uRuns[4];
uniform vec4 uLake;
float pathX(float z) {
  return ${A.map((a, i) => `${a.toFixed(1)} * sin(${W[i].toFixed(8)} * z + uPath[${i}])`).join(' + ')};
}
`

/** Height the slope falls to, flattening out into the valley. */
function fall(z: number): number {
  const d = -z
  const [a, b, end] = [down(3180), down(3450), 0.03]
  if (d <= a) return -SLOPE * d
  const t = Math.min(d, b) - a
  return -SLOPE * a - SLOPE * t + ((SLOPE - end) * t * t) / (2 * (b - a)) - Math.max(0, d - b) * end
}

export function height(x: number, z: number): number {
  const { phase: p, lake, canyon } = mountain
  const side = Math.max(0, offRun(x, z) - 14)
  const rough = Math.min(1, side / 40)
  const valley = 1 - smooth(down(3150), down(3350), -z)
  const first = Math.sign(x - pathX(z)) === Math.sign(mountain.runs[0][2]) ? 1 : 0
  const gorge = first * smooth(190, 60, Math.abs(-z - canyon))
  const roll = 1.1 * Math.sin(0.0748 * z + 0.03 * x + p[1]) + 0.45 * Math.sin(0.194 * z - 0.05 * x + 2)
  const hills =
    7 * Math.sin(0.0598 * z + 0.045 * x + p[0]) * Math.sin(0.03 * x + 0.0449 * z) +
    1.1 * Math.sin(0.254 * z + 0.11 * x) + 0.8 * Math.sin(0.19 * x - 0.165 * z)
  const knolls = 10 * Math.sin(0.017 * x + p[2]) * Math.sin(0.011 * z + p[1]) * Math.min(1, side / 120)
  // Banks between the runs, which close in to walls in the canyon.
  const reach = 62 - 38 * gorge
  const bank = (13 + 24 * gorge) * (1 - Math.exp(-((side / reach) ** 2)))
  // Beyond the runs: long ridges and wide open bowls, for as far as you care to ride.
  const wild = smooth(300, 620, Math.abs(x)) * (15 * Math.sin(0.0083 * x + p[1]) * Math.sin(0.0051 * z + p[0]) + 9 * Math.sin(0.0037 * x - 0.0029 * z + p[2]))
  let y = fall(z) + 5 * Math.sin(0.00766 * z + p[2]) * valley + roll * (0.4 + 0.6 * valley) + (hills * rough + knolls + bank + wild) * (0.15 + 0.85 * valley)
  const e = Math.hypot((x - lake.x) / lake.rx, (z - lake.z) / lake.rz)
  if (e < 2.3) {
    const level = fall(lake.z - lake.rz * 0.6)
    y += (level - y) * (1 - smooth(1, 2.3, e))
  }
  return y
}

/** Height of the ground as it is drawn: flat triangles between points 5 m apart. Whoever stands on the snow uses this, or they sink in. */
export function surface(x: number, z: number, high = height): number {
  const [c, r] = [Math.floor(x / CELL), Math.floor(-z / CELL)]
  const [u, v] = [x / CELL - c, -z / CELL - r]
  const at = (i: number, j: number) => high((c + i) * CELL, -(r + j) * CELL)
  const [b, d] = [at(1, 0), at(0, 1)]
  if (u + v <= 1) {
    const a = at(0, 0)
    return a + u * (b - a) + v * (d - a)
  }
  const e = at(1, 1)
  return e + (1 - u) * (d - e) + (1 - v) * (b - e)
}

export const onLake = (x: number, z: number, wide = 1) =>
  Math.hypot((x - mountain.lake.x) / mountain.lake.rx, (z - mountain.lake.z) / mountain.lake.rz) < wide

/** A square patch of ground. x0 and z0 are its near left corner; it reaches away downhill. */
function patch(x0: number, z0: number, cols: number, rows: number, cell: number, drop: number, high = height): THREE.BufferGeometry {
  const w = cols + 3
  const h = new Float32Array(w * (rows + 3))
  for (let r = 0; r < rows + 3; r++) for (let c = 0; c < w; c++) h[r * w + c] = high(x0 + (c - 1) * cell, z0 - (r - 1) * cell)
  const count = (cols + 1) * (rows + 1)
  const pos = new Float32Array(count * 3)
  const nor = new Float32Array(count * 3)
  const index: number[] = []
  let i = 0
  for (let r = 0; r <= rows; r++)
    for (let c = 0; c <= cols; c++, i += 3) {
      const at = (r + 1) * w + c + 1
      pos.set([x0 + c * cell, h[at] - drop, z0 - r * cell], i)
      const nx = h[at - 1] - h[at + 1]
      const nz = h[at + w] - h[at - w]
      const n = Math.hypot(nx, 2 * cell, nz)
      nor.set([nx / n, (2 * cell) / n, nz / n], i)
      if (r < rows && c < cols) {
        const a = r * (cols + 1) + c
        const b = a + cols + 1
        index.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  g.setAttribute('ramp', new THREE.BufferAttribute(new Float32Array(count).fill(RAMP.snow), 1))
  g.setIndex(index)
  g.computeBoundingSphere()
  return g
}

export const buildGround = (cx: number, cz: number) => patch(cx * CHUNK, -cz * CHUNK, CHUNK / CELL, CHUNK / CELL, CELL, 0)
/** The mountain in one coarse sheet around x, for everything too far away to need detail. Moves in whole squares, so nothing shifts. */
export const FAR_STEP = 240
/** Where the sheet begins, how big its squares are, and how many lie side by side. */
export const [FAR_TOP, FAR_CELL, FAR_COLS] = [120, 30, 60]
export const buildFarGround = (x: number) => patch(Math.round(x / FAR_STEP) * FAR_STEP - 900, FAR_TOP, FAR_COLS, Math.ceil((mountain.length + 960) / FAR_CELL), FAR_CELL, 2.5, farHeight)
/** Heights already worked out, so moving the sheet only costs the new strip. */
const far = { of: mountain, known: new Map<number, number>() }
const farHeight = (x: number, z: number) => {
  if (far.of !== mountain || far.known.size > 60000) {
    far.of = mountain
    far.known.clear()
  }
  const key = Math.round(x / 30) * 1000 + Math.round(-z / 30)
  let y = far.known.get(key)
  if (y === undefined) far.known.set(key, (y = height(x, z)))
  return y
}
