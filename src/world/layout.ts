import type * as THREE from 'three'
import type { PlaceId } from '../look/places'
import { hardOf, type Standing } from './details'
import { FINDS, type Find } from './finds'
import { IN_THE_WAY, linkRails } from './links'
import { makeRail, PARKS, SIZES, type Jump, type Rail, type RailKind, type Size } from './park'
import { seeded } from './random'
import { CHUNK, down, EDGE, height, mountain, offRun, onLake, pathX, setMountain, sideX, STRETCH } from './terrain'
import { wayside } from './wayside'
import { plant, PLANTED, wildAt, type Solid } from './wild'

/** What stands where on a mountain. Drawing it is up to open.ts. */
export interface House { x: number; z: number; w: number }
export interface Layout {
  gates: { x: number; z: number; blue: boolean }[]
  ramps: (Jump & { main: boolean })[]
  rails: Rail[]
  houses: House[]
  finds: Find[]
  /** Small things beside the runs. */
  details: Standing[]
  /** Lift towers from top to bottom, with the height of the rope at each. */
  towers: { x: number; z: number; y: number }[]
  trees: THREE.Matrix4[][]
  solid: Map<number, Solid[]>
}

/** Parts of the mountain, by the metres below the summit where they begin. */
const REGIONS: { from: number; name: string }[] = [
  { from: 0, name: 'Above the trees' },
  { from: 620, name: 'The upper woods' },
  { from: 1330, name: 'The jump park' },
  { from: 1720, name: 'The deep forest' },
  { from: 2370, name: 'The frozen lake' },
  { from: 2640, name: 'The lower woods' },
  { from: 3170, name: 'The village' },
]
const LONG = { from: STRETCH, name: 'The long clearing' }
/** The parts of the mountain in use, from top to bottom. */
export const regions = () => [...REGIONS.map((r) => ({ ...r, from: down(r.from) })), ...(mountain.extra ? [LONG] : [])].sort((a, b) => a.from - b.from)
export const regionAt = (z: number) => regions().reduce((at, r, i) => (-z >= r.from ? i : at), 0)

const ROW = 20
const GATE_BANDS = [[210, 1320], [1710, 2340], [2640, 3140]]
/** The last gates before the long clearing go on through it. */
const ON = 1
/** Jumps down the main run, by metres below the summit. The jump park grows from a hop to the biggest one there is. */
const MAIN_RAMPS: [number, Size][] = [
  [300, 'small'], [480, 'small'], [720, 'small'], [900, 'big'], [1140, 'small'], [1350, 'small'], [1430, 'big'], [1530, 'big'], [1640, 'huge'],
  [1830, 'small'], [2010, 'big'], [2220, 'small'], [2730, 'small'], [2900, 'big'], [3060, 'small'],
]
/** Between two rails side by side: near enough to jump across. */
export const APART = 2.3
/** Rails: where they start, metres beside the middle of the run, how long, and what. */
const MAIN_RAILS: [number, number, number, RailKind][] = [
  [215, 0, 8, 'box'], [255, 4, 14, 'box'], [345, -4, 30, 'rail'], [400, 5, 18, 'double'], [560, 5, 8, 'log'], [620, -5, 16, 'log'], [670, 4, 20, 'kink'],
  [790, -4, 20, 'rail'], [790, -4 - APART, 20, 'rail'], [835, 5, 18, 'box'], [1000, 5, 44, 'rail'], [1060, -5, 22, 'kink'], [1220, 5, 28, 'log'], [1285, 0, 9, 'double'], [1312, 0, 18, 'box'],
  [1390, -7, 22, 'double'], [1480, 7, 24, 'arch'], [1590, -7, 24, 'rail'], [1590, -7 - APART, 24, 'rail'],
  [1762, 0, 38, 'double'], [1880, -4, 9, 'rail'], [1930, -5, 24, 'kink'], [2085, 4, 9, 'box'], [2130, 5, 18, 'log'], [2270, -4, 42, 'box'],
  [2660, -5, 18, 'box'], [2775, -4, 8, 'log'], [2830, 5, 20, 'double'], [2830, 5 + APART, 20, 'rail'], [2990, -5, 28, 'kink'], [3110, 4, 10, 'rail'],
  [3190, 0, 46, 'rail'], [3260, 4, 20, 'box'], [3300, -4, 22, 'double'], [3345, 3, 22, 'arch'],
]
/** The long clearing, by metres from where it begins. A mountain has as much of this as it is longer. */
const LONG_RAMPS: [number, Size][] = [
  [40, 'small'], [170, 'big'], [330, 'small'], [480, 'big'], [650, 'small'], [800, 'huge'], [1010, 'small'], [1150, 'big'], [1310, 'small'], [1450, 'big'],
]
const LONG_RAILS: [number, number, number, RailKind][] = [
  [90, -5, 18, 'box'], [265, 0, 24, 'rail'], [375, 4, 20, 'kink'], [420, -5, 20, 'log'], [590, -4, 22, 'double'], [615, 4, 16, 'log'], [710, 5, 24, 'rail'], [710, 5 + APART, 24, 'rail'],
  [915, 0, 34, 'rail'], [965, -5, 20, 'arch'], [1070, 4, 20, 'kink'], [1255, 0, 40, 'double'], [1370, -5, 26, 'box'], [1555, 4, 20, 'log'],
]
/** A rail to land on after a jump: metres of snow in between, and how long it is. And how far beside the middle, on the main run. */
const LINK = { small: [9, 28], big: [24, 34] } as const
const LINK_SIDE = 3.4
/** Rails on each side run: how far down it, how long, and what. The kinds shift from run to run. */
const SIDE_RAILS: [number, number][] = [[0.2, 9], [0.26, 18], [0.38, 34], [0.53, 22], [0.66, 12], [0.8, 26]]
/** Jumps on each side run. A run longer than LONGISH has the others too. */
const SIDE_RAMPS = [0.3, 0.45, 0.6, 0.72]
const LONGISH = 1500
const MORE = { ramps: [0.17, 0.38, 0.52, 0.86], rails: [[0.1, 16], [0.32, 20], [0.48, 24], [0.58, 18], [0.73, 30], [0.92, 14]] as [number, number][] }
const SIDE_KINDS: RailKind[] = ['log', 'double', 'rail', 'kink', 'box', 'arch']
/** Where a run is straightest near a depth: a big jump has to land you on it. */
function straight(line: (z: number) => number | null, z0: number) {
  let [best, least] = [z0, 1e9]
  for (let z = z0 - 24; z <= z0 + 24; z += 3) {
    const x = line(z)
    if (x === null) continue
    const off = [8, 16, 30, 45, 60, 75].reduce((sum, d) => sum + Math.abs((line(z - d) ?? x + 20) - x), 0)
    if (off < least) [least, best] = [off, z]
  }
  return best
}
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
  const park = PARKS[place]
  const longer = <T extends [number, ...unknown[]]>(list: T[]) => list.filter(([d]) => d < mountain.extra - 60).map(([d, ...rest]) => [STRETCH + d, ...rest] as unknown as T)
  const ramps: Layout['ramps'] = [...MAIN_RAMPS.map(([d, size]): [number, Size] => [down(d), size]), ...longer(LONG_RAMPS)].map(([d, wanted]) => {
    const size = park.big ? wanted : 'small'
    const z = size === 'small' ? -d : straight(pathX, -d)
    return { x: pathX(z), z, main: true, size }
  })
  for (const d of [1395, 1485, 1575]) for (const s of [-13, 13]) ramps.push({ x: pathX(-d) + s, z: -d, main: false, size: 'small' })
  for (const run of mountain.runs)
    for (const k of [...SIDE_RAMPS, ...(run[1] - run[0] > LONGISH ? MORE.ramps : [])]) {
      const big = park.big && (k === 0.45 || k === 0.72 || k === 0.17)
      const z0 = -Math.round(run[0] + (run[1] - run[0]) * k)
      const z = big ? straight((at) => sideX(run, at), z0) : z0
      ramps.push({ x: sideX(run, z)!, z, main: false, size: big ? 'big' : 'small' })
    }
  const dry = <T extends { x: number; z: number }>(list: T[]) => list.filter((p) => !onLake(p.x, p.z, 2.4))

  /** On a jump, or where it lands you. */
  const inFlight = (x: number, z: number, wide: number, far = 1) => ramps.some((r) => {
    const { long, half } = SIZES[r.size]
    // Nobody flies perfectly straight: the way out gets wider.
    const spread = r.size === 'small' ? 0 : Math.max(0, r.z - long - z) * 0.14
    return Math.abs(r.x - x) < half + wide + spread && z < r.z + 8 && z > r.z - long - far * (r.size === 'small' ? 24 : r.size === 'big' ? 72 : 85)
  })
  const rails: Rail[] = []
  const lay = (line: (z: number) => number | null, z: number, side: number, long: number, kind: RailKind) => {
    if (park.rails === 'none') return
    if (park.rails === 'plain') {
      // Single rails of about the same length. The odd ones come later.
      if (Math.abs(side) > 7) return
      kind = kind === 'double' ? 'rail' : kind === 'kink' ? 'box' : kind
      long = Math.max(16, Math.min(22, long))
    }
    const [a, b] = [line(z), line(z - long)]
    if (a === null || b === null) return
    // Not on a jump, nor in the first metres after one.
    for (let k = -8; k <= long; k += 2) if (inFlight(a + side + ((b - a) * k) / long, z - k, 1, 0.12) || onLake(a + side, z - k, 1.6)) return
    rails.push(makeRail(kind, a + side, z, b - a, long))
  }
  for (const [d, side, long, kind] of [...MAIN_RAILS.map(([d, ...rest]): (typeof MAIN_RAILS)[number] => [down(d), ...rest]), ...longer(LONG_RAILS)]) lay(pathX, -d, side, long, kind)
  for (const [i, run] of mountain.runs.entries()) for (const [n, [k, long]] of [...SIDE_RAILS, ...(run[1] - run[0] > LONGISH ? MORE.rails : [])].entries())
    lay((z) => sideX(run, z), -(run[0] + (run[1] - run[0]) * k), n % 2 ? 3 : -3, long, SIDE_KINDS[(n + i) % 6])
  // Behind some jumps lies a rail to land on. On the main run it lies to one side, so you choose it: straight on is still free snow.
  if (park.rails !== 'none') ramps.forEach((r, i) => {
    if (r.size === 'huge' || (park.rails === 'plain' && i % 2)) return
    const run = mountain.runs.find((one) => Math.abs((sideX(one, r.z) ?? 1e9) - r.x) < 1)
    if (!r.main && !run) return
    const line = (z: number) => (r.main || !run ? pathX(z) : sideX(run, z))
    const [gap, long] = LINK[r.size === 'small' ? 'small' : 'big']
    const z = r.z - SIZES[r.size].long - gap
    for (const side of r.main ? [LINK_SIDE, -LINK_SIDE] : [0]) {
      const [a, b] = [line(z), line(z - long)]
      if (a === null || b === null || onLake(a, z, 1.8) || onLake(b, z - long, 1.8)) continue
      const [x, dx] = [a + side, b - a]
      const near = (px: number, pz: number, room: number) => { const k = (z - pz) / long; return k > -0.4 && k < 1.35 && Math.abs(x + dx * k - px) < room }
      if (rails.some((o) => [0, 0.5, 1].some((k) => near(o.x + o.dx * k, o.z - o.long * k, 2.6)))) continue
      if (ramps.some((o) => o !== r && [0, 1].some((k) => near(o.x, o.z - SIZES[o.size].long * k, SIZES[o.size].half + 2)))) continue
      rails.push({ ...makeRail((['rail', 'box', park.rails === 'all' ? 'double' : 'rail'] as const)[i % 3], x, z, dx, long), link: true })
      return
    }
  })
  if (park.rails !== 'none') rails.push(...linkRails(ramps, rails, park.rails === 'all' ? ['rail', 'box', 'double', 'kink'] : ['rail', 'box'], {
    line: (at) => {
      if (Math.abs(pathX(at.z) - at.x) < 9) return pathX
      const run = mountain.runs.find((one) => Math.abs((sideX(one, at.z) ?? 1e9) - at.x) < 6)
      return run ? (z) => sideX(run, z) : null
    },
    taken: (x, z, but) => onLake(x, z, 1.8) || ramps.some((r) => {
      const { long, half } = SIZES[r.size]
      return r !== but && Math.abs(r.x - x) < half + 1.4 && z < r.z + 8 && z > r.z - long - { small: 14, big: 50, huge: 62 }[r.size]
    }),
  }))
  for (const at of IN_THE_WAY[place] ?? []) {
    const i = rails.findIndex((r) => r.link && Math.round(-r.z) === at)
    if (i >= 0) rails.splice(i, 1)
  }
  /** Right next to a rail, or where you ride off it. */
  const byRail = (x: number, z: number, wide: number, far: number) => rails.some((r) => {
    const k = (r.z - z) / r.long
    return k > -8 / r.long && k < 1 + far / r.long && Math.abs(r.x + r.dx * k - x) < wide
  })

  const gates: Layout['gates'] = []
  for (const [i, [from, to]] of GATE_BANDS.entries())
    for (let d = down(from) + 15; d < down(to) + (i === ON ? mountain.extra : 0); d += 30) {
      const n = gates.length
      gates.push({ x: pathX(-d) + (n % 2 ? 3 : -3), z: -d, blue: n % 2 === 1 })
    }

  const finds = FINDS[place].map((f, i): Find => {
    const lake = mountain.lake
    if (f.kind === 'lake') return { ...f, x: lake.x + 34, z: lake.z + 4 }
    const run = f.run === undefined ? undefined : mountain.runs[f.run]
    const z = -(run ? run[0] + (run[1] - run[0]) * f.at : down(f.at))
    const x = (run ? sideX(run, z)! : pathX(z)) + f.off
    return { ...f, ...(f.off && f.kind !== 'station' ? settle(x, z - (i % 3) * 7) : { x, z }) }
  })

  const clear = gates.filter((g) => [-1, 1].every((s) => !byRail(g.x + s * 2.6, g.z, 1.6, 1)) && !ramps.some((r) => r.size !== 'small' && Math.abs(r.x - g.x) < 9 && g.z < r.z + 2 && g.z > r.z - SIZES[r.size].long - 1))

  const houses: House[] = []
  const free = (x: number, z: number, w: number) =>
    offRun(x, z) > w * 0.6 + 8 && !inFlight(x, z, w * 0.6 + 2) && !onLake(x, z, 1.5) && houses.every((h) => Math.hypot(h.x - x, h.z - z) > (h.w + w) * 0.95) &&
    finds.every((f) => Math.hypot(f.x - x, f.z - z) > 18 + w)
  const build = (x: number, z: number, w: number) => free(x, z, w) && houses.push({ x, z, w })
  for (let d = 560; d < down(3100); d += 120 + rand() * 70) build(pathX(-d) + (rand() < 0.5 ? -1 : 1) * (16 + rand() * 12), -d, 6 + rand() * 3)
  for (const run of mountain.runs) for (const k of [0.35, 0.7]) {
    const z = -(run[0] + (run[1] - run[0]) * k)
    build(sideX(run, z)! + (rand() < 0.5 ? -17 : 17), z, 6 + rand() * 2)
  }
  // The village: two loose rows on each side of the street.
  for (let d = down(3200); d < down(3560); d += 21) for (const s of [-1, 1]) for (const far of [15, 34, 56])
    if (rand() < 0.72) build(pathX(-d) + s * (far + rand() * 5), -d - rand() * 7, 6 + rand() * 3.5)

  // The lift runs straight down the mountain, over whatever is in the way.
  const lx = -Math.sign(mountain.runs[0][2]) * 46
  const towers: Layout['towers'] = []
  for (let d = 40; d <= down(3420); d += 95) {
    const z = -d
    if (d > 40 && d < down(3420) && (offRun(lx, z) < 7 || onLake(lx, z, 1.3))) continue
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
    !inFlight(x, z, 3.5) && !byRail(x, z, 3, 16)
  for (let d = 0; d < mountain.length + 700; d += 40) for (let x0 = -PLANTED; x0 < PLANTED; x0 += 40) plant(rand, x0, d, open, trees, block)
  const hit = (x: number, z: number, r: number) => [-1, 0, 1].some((i) => solid.get(Math.floor(-z / ROW) + i)?.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + r))
  /** On the way to a jump. */
  const runUp = (x: number, z: number) => ramps.some((r) => Math.abs(r.x - x) < 3.5 && z > r.z - 2 && z < r.z + 40)
  const details = wayside(place, (x, z) => open(x, z) && !runUp(x, z) && !inFlight(x, z, 8, 1.7) && !byRail(x, z, 7.5, 28), hit)
  details.flatMap(hardOf).forEach((t) => block(t.x, t.z, t.r))
  return { gates: dry(clear), ramps: dry(ramps), rails, houses, finds, details, towers, trees, solid }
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
