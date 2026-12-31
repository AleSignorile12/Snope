import * as THREE from 'three'
import { PARKS, type Jump } from './park'
import { seeded } from './random'
import { CHUNK, EDGE, height, mountain, SLOPE, STRETCH } from './terrain'

/** Everything hard, and what grows. Shared by the planned mountain and the open country beside it. */
export interface Solid { x: number; z: number; r: number }
export interface Wild {
  trees: THREE.Matrix4[][]
  solid: Solid[]
  houses: { x: number; z: number; w: number }[]
  ramps: Jump[]
}

/** Thickness of the woods, by metres below the summit. */
const WOODS: [number, number][] = [[0, 0], [260, 0], [620, 0.5], [1000, 1], [1290, 0.9], [1350, 0.3], [1680, 0.35], [1780, 1.1], [2320, 1], [2400, 0.4], [2700, 0.9], [3120, 0.7], [3200, 0.25], [3600, 0.3], [4400, 0.5]]
/** And in the part only the longer mountains have. */
const CLEARING = 0.4
const woods = (below: number) => {
  if (below > STRETCH && below < STRETCH + mountain.extra) return CLEARING
  const d = below < STRETCH ? below : below - mountain.extra
  const i = Math.max(1, WOODS.findIndex(([at]) => at >= d))
  const [[a, u], [b, v]] = [WOODS[i - 1], WOODS[i]]
  return u + ((d - a) / (b - a)) * (v - u)
}

const q = new THREE.Quaternion()
const up = new THREE.Vector3(0, 1, 0)
const weights = [0.55, 0.85, 1]
/** Plants one 40 m square with its near corner at x0, d metres down. Woods come in clumps with clearings between. */
export function plant(rand: () => number, x0: number, d: number, free: (x: number, z: number) => boolean, trees: THREE.Matrix4[][], block: (x: number, z: number, r: number) => void) {
  const clump = 0.5 + 0.5 * Math.sin(x0 * 0.021 + d * 0.013) * Math.sin(d * 0.019 - x0 * 0.011 + 1)
  const many = woods(d) * (0.35 + 1.5 * clump) * 3.6
  for (let i = 0; i < many - rand(); i++) {
    const x = x0 + rand() * 40
    const z = -d - rand() * 40
    if (!free(x, z)) continue
    const pick = rand()
    const s = 0.65 + rand() * 0.75
    q.setFromAxisAngle(up, rand() * Math.PI * 2)
    trees[weights.findIndex((w) => pick < w)].push(
      new THREE.Matrix4().compose(new THREE.Vector3(x, height(x, z), z), q, new THREE.Vector3(s, s * (0.9 + rand() * 0.3), s)))
    block(x, z, 0.45 * s)
  }
}

/** The planned mountain is planted this far out. Beyond it, squares are made up as you get there, the same every time. */
export const PLANTED = EDGE + 80
const MOST = 400
const NONE: Wild = { trees: [[], [], []], solid: [], houses: [], ramps: [] }
let of = mountain
const known = new Map<string, Wild>()

export function wildAt(cx: number, cz: number): Wild {
  if (Math.max((cx + 1) * CHUNK, -cx * CHUNK) <= PLANTED || cz < 0 || cz * CHUNK >= mountain.length + 700) return NONE
  if (of !== mountain) {
    of = mountain
    known.clear()
  }
  const key = `${cx},${cz}`
  const have = known.get(key)
  if (have) return have
  const rand = seeded(cx * 7919 + cz * 104729 + Math.round(mountain.phase[0] * 1000))
  const wild: Wild = { trees: [[], [], []], solid: [], houses: [], ramps: [] }
  const out = (x: number) => Math.abs(x) > PLANTED
  const [x, z] = [(cx + 0.2 + rand() * 0.6) * CHUNK, -(cz + 0.2 + rand() * 0.6) * CHUNK]
  const kind = rand()
  if (out(x) && cz > 2 && kind < 0.14) {
    // Somebody lives out here.
    wild.houses.push({ x, z, w: 6 + rand() * 2 })
    wild.solid.push({ x, z, r: 4 })
  } else if (out(x) && kind < 0.42) {
    // A jump somebody built and left, where the ground falls away nicely.
    const drop = height(x, z) - height(x, z - 24)
    if (drop > 24 * SLOPE * 0.8) wild.ramps.push({ x, z, size: kind < 0.24 && PARKS[mountain.place].big ? 'big' : 'small' })
  }
  const free = (px: number, pz: number) => out(px) && Math.hypot(px - x, pz - z) > 9 && !wild.ramps.some((r) => Math.abs(r.x - px) < 7 && pz < r.z + 25 && pz > r.z - (r.size === 'big' ? 85 : 40))
  for (let i = 0; i < CHUNK; i += 40) for (let j = 0; j < CHUNK; j += 40)
    plant(rand, cx * CHUNK + i, cz * CHUNK + j, free, wild.trees, (px, pz, r) => wild.solid.push({ x: px, z: pz, r }))
  if (known.size > MOST) known.delete(known.keys().next().value!)
  known.set(key, wild)
  return wild
}
