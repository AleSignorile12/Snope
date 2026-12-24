import type * as THREE from 'three'
import type { PlaceId } from '../look/places'
import { FINDS, type Find } from './finds'
import { seeded } from './random'
import { CHUNK, EDGE, height, LENGTH, mountain, offRun, onLake, pathX, setMountain, sideX } from './terrain'
import { plant, PLANTED, wildAt, type Solid } from './wild'

/** What stands where on a mountain. Drawing it is up to open.ts. */
export interface House { x: number; z: number; w: number }
export interface Layout {
  gates: { x: number; z: number; blue: boolean }[]
  ramps: { x: number; z: number; main: boolean }[]
  houses: House[]
  finds: Find[]
  /** Lift towers from top to bottom, with the height of the rope at each. */
  towers: { x: number; z: number; y: number }[]
  trees: THREE.Matrix4[][]
  solid: Map<number, Solid[]>
}

/** Parts of the mountain, by the metres below the summit where they begin. */
export const REGIONS: { from: number; name: string }[] = [
  { from: 0, name: 'Above the trees' },
  { from: 620, name: 'The upper woods' },
  { from: 1330, name: 'The jump park' },
  { from: 1720, name: 'The deep forest' },
  { from: 2370, name: 'The frozen lake' },
  { from: 2640, name: 'The lower woods' },
  { from: 3170, name: 'The village' },
]
export const regionAt = (z: number) => REGIONS.reduce((at, r, i) => (-z >= r.from ? i : at), 0)

const ROW = 20
const GATE_BANDS = [[210, 1320], [1710, 2340], [2640, 3140]]
const MAIN_RAMPS = [300, 480, 720, 900, 1140, 1350, 1440, 1530, 1620, 1830, 2010, 2220, 2730, 2910, 3060]
/** The easiest ground near a spot: level from side to side, and not hidden behind a bump as you ride up. */
function settle(x0: number, z0: number) {
  let best = { x: x0, z: z0 }
  let least = 1e9
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
    const [x, z] = [Math.max(-EDGE + 40, Math.min(EDGE - 40, x0 + i * 8)), z0 + j * 8]
    if (offRun(x, z) < 20 || onLake(x, z, 2)) continue
    const y = height(x, z)
    let bad = Math.hypot(i, j) * 0.25 + Math.abs(height(x + 8, z) - height(x - 8, z))
    for (const up of [8, 16, 24, 32]) bad += Math.abs(height(x, z + up) - y - up * 0.2)
    if (bad < least) [least, best] = [bad, { x, z }]
  }
  return best
}

function plan(place: PlaceId): Layout {
  setMountain(place)
  const rand = seeded(place.length * 97 + place.charCodeAt(0))
  const ramps = MAIN_RAMPS.map((d) => ({ x: pathX(-d), z: -d, main: true }))
  for (const d of [1395, 1485, 1575]) for (const s of [-11, 11]) ramps.push({ x: pathX(-d) + s, z: -d, main: false })
  for (const run of mountain.runs)
    for (const k of [0.3, 0.45, 0.6, 0.72]) {
      const z = -Math.round(run[0] + (run[1] - run[0]) * k)
      ramps.push({ x: sideX(run, z)!, z, main: false })
    }
  const dry = <T extends { x: number; z: number }>(list: T[]) => list.filter((p) => !onLake(p.x, p.z, 2.4))

  const gates: Layout['gates'] = []
  for (const [a, b] of GATE_BANDS)
    for (let d = a + 15; d < b; d += 30) {
      const n = gates.length
      gates.push({ x: pathX(-d) + (n % 2 ? 3 : -3), z: -d, blue: n % 2 === 1 })
    }

  const finds = FINDS[place].map((f, i): Find => {
    const lake = mountain.lake
    if (f.kind === 'lake') return { ...f, x: lake.x + 34, z: lake.z + 4 }
    const run = f.run === undefined ? undefined : mountain.runs[f.run]
    const z = -(run ? run[0] + (run[1] - run[0]) * f.at : f.at)
    const x = (run ? sideX(run, z)! : pathX(z)) + f.off
    return { ...f, ...(f.off && f.kind !== 'station' ? settle(x, z - (i % 3) * 7) : { x, z }) }
  })

  const houses: House[] = []
  const free = (x: number, z: number, w: number) =>
    offRun(x, z) > w * 0.6 + 8 && !onLake(x, z, 1.5) && houses.every((h) => Math.hypot(h.x - x, h.z - z) > (h.w + w) * 0.95) &&
    finds.every((f) => Math.hypot(f.x - x, f.z - z) > 18 + w)
  const build = (x: number, z: number, w: number) => free(x, z, w) && houses.push({ x, z, w })
  for (let d = 560; d < 3100; d += 120 + rand() * 70) build(pathX(-d) + (rand() < 0.5 ? -1 : 1) * (16 + rand() * 12), -d, 6 + rand() * 3)
  for (const run of mountain.runs) for (const k of [0.35, 0.7]) {
    const z = -(run[0] + (run[1] - run[0]) * k)
    build(sideX(run, z)! + (rand() < 0.5 ? -17 : 17), z, 6 + rand() * 2)
  }
  // The village: two loose rows on each side of the street.
  for (let d = 3200; d < 3560; d += 21) for (const s of [-1, 1]) for (const far of [15, 34, 56])
    if (rand() < 0.72) build(pathX(-d) + s * (far + rand() * 5), -d - rand() * 7, 6 + rand() * 3.5)

  // The lift runs straight down the mountain, over whatever is in the way.
  const lx = -Math.sign(mountain.runs[0][2]) * 46
  const towers: Layout['towers'] = []
  for (let d = 40; d <= 3420; d += 95) {
    const z = -d
    if (d > 40 && d < 3420 && (offRun(lx, z) < 7 || onLake(lx, z, 1.3))) continue
    let y = -1e9
    for (let k = -95; k <= 95; k += 9.5) y = Math.max(y, height(lx, z + k))
    towers.push({ x: lx, z, y: y + 11 })
  }

  const trees: THREE.Matrix4[][] = [[], [], []]
  const solid: Layout['solid'] = new Map()
  const block = (x: number, z: number, r: number) => {
    const row = Math.floor(-z / ROW)
    if (!solid.has(row)) solid.set(row, [])
    solid.get(row)!.push({ x, z, r })
  }
  houses.forEach((h) => block(h.x, h.z, h.w * 0.58))
  finds.forEach((f) => f.solid && block(f.x, f.z, f.solid))
  towers.forEach((t) => block(t.x, t.z, 0.6))

  const open = (x: number, z: number) =>
    offRun(x, z) >= 8.5 && !onLake(x, z, 1.15) && Math.abs(x - lx) >= 5 &&
    !houses.some((h) => Math.hypot(h.x - x, h.z - z) < h.w) &&
    !finds.some((f) => Math.hypot(f.x - x, f.z - z) < 15 || (Math.abs(f.x - x) < 9 && z > f.z && z < f.z + 34)) &&
    !ramps.some((r) => Math.abs(r.x - x) < 6 && z < r.z + 8 && z > r.z - 30)
  for (let d = 0; d < LENGTH + 700; d += 40) for (let x0 = -PLANTED; x0 < PLANTED; x0 += 40) plant(rand, x0, d, open, trees, block)
  return { gates: dry(gates), ramps: dry(ramps), houses, finds, towers, trees, solid }
}

const known = new Map<PlaceId, Layout>()
/** The mountain in use. Changed only by useMountain. */
export let layout: Layout = plan('alps')
known.set('alps', layout)
export function useMountain(place: PlaceId) {
  setMountain(place)
  layout = known.get(place) ?? plan(place)
  known.set(place, layout)
}

/** Everything hard within reach of a point. */
export function* solidsNear(x: number, z: number) {
  const row = Math.floor(-z / ROW)
  for (let r = row - 1; r <= row + 1; r++) yield* layout.solid.get(r) ?? []
  yield* wildAt(Math.floor(x / CHUNK), Math.floor(-z / CHUNK)).solid
}
