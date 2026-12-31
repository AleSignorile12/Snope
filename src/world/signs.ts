import { RAMP } from '../look/palettes'
import { box } from './buildings'
import type { Facets } from './facets'
import { layout } from './layout'
import { height, mountain, onLake, pathX, sideX } from './terrain'

/** An arrow on a sign. angle: 0 is straight on down the mountain, plus is to the right. */
interface Arrow { angle: number; kind: number }
export interface Sign { x: number; z: number; arrows: Arrow[] }

/** Metres between two runs where the sign stands in the wedge: they have really parted, and no tree fits in yet. */
const PARTED = 15
/** Closer together than this it would stand in the way. */
const TIGHT = 9
/** How far along a run an arrow points. */
const ALONG = 45
/** Arrows lean at least and at most this much, so left and right are never in doubt. */
const [FORK, BACK] = [[0.7, 1.05], [0.95, 1.5]]
/** From a find: metres towards the run, and past it. */
const PAST = [[5, 10], [6.5, 7], [5, 14], [8, 11], [3.5, 17]]

const lean = (dx: number, [least, most]: number[], way: number) => way * Math.max(least, Math.min(most, Math.atan2(dx * way, ALONG)))
const taken = (x: number, z: number, r: number) =>
  [...layout.ramps, ...layout.rails, ...layout.details, ...layout.houses, ...layout.towers].some((o) => Math.hypot(o.x - x, o.z - z) < r) || onLake(x, z, 1.1)

/** Where every run is at this height. */
const runsAt = (z: number) => [pathX(z), ...mountain.runs.flatMap((r) => sideX(r, z) ?? [])]

/** Signs lead along the runs, never away from them: both ways where a run splits, and back to the nearest run from everything there is to find. */
export function signs(): Sign[] {
  const all: Sign[] = []
  mountain.runs.forEach((run, i) => {
    const way = Math.sign(run[2])
    const spots: { d: number; x: number; gap: number }[] = []
    for (let d = run[0]; d < (run[0] + run[1]) / 2; d += 2) {
      const main = pathX(-d)
      const side = sideX(run, -d) ?? main
      const [x, gap] = [(main + side) / 2, Math.abs(side - main)]
      if (gap > PARTED * 2.4) break
      // Not behind a jump, where nobody sees it in time.
      const hidden = layout.ramps.some((r) => r.z > -d && r.z < -d + 38 && Math.abs(r.x - pathX(r.z)) < 10)
      if (gap > TIGHT && !hidden && !taken(x, -d, 4)) spots.push({ d, x, gap })
    }
    const best = spots.sort((a, b) => Math.abs(a.gap - PARTED) - Math.abs(b.gap - PARTED))[0]
    if (!best) return
    const { d, x } = best
    const kinds = i % 2 ? [RAMP.flagBlue, RAMP.flagRed] : [RAMP.flagRed, RAMP.flagBlue]
    all.push({ x, z: -d, arrows: [
      { angle: lean(pathX(-d - ALONG) - x, FORK, -way), kind: kinds[0] },
      { angle: lean((sideX(run, -d - ALONG) ?? x) - x, FORK, way), kind: kinds[1] },
    ] })
  })
  for (const f of layout.finds) {
    const near = (x: number, z: number) => runsAt(z).reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a))
    const way = Math.sign(near(f.x, f.z - ALONG) - f.x) || 1
    const [aside, past] = PAST.find(([a, p]) => !taken(f.x + way * a, f.z - p, 3)) ?? PAST[0]
    const [x, z] = [f.x + way * aside, f.z - past]
    // Beside a run you see where to go.
    if (runsAt(z).some((r) => Math.abs(r - x) < 16)) continue
    all.push({ x, z, arrows: [{ angle: lean(near(x, z - ALONG) - x, BACK, way), kind: RAMP.flagRed }] })
  }
  return all
}

/** One arrow, flat towards whoever comes down, dark round the edge. */
function arrow(f: Facets, x: number, y: number, z: number, angle: number, long: number, kind: number) {
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)]
  const flat = (edge: number, at: number, colour: number) => {
    const p = (along: number, out: number): [number, number, number] => [x + sin * along + cos * out, y + cos * along - sin * out, z + at]
    const [w, h, neck] = [0.27 + edge, 0.68 + edge * 1.7, long - 0.95]
    const [a, b, c, d] = [p(-edge, -w), p(-edge, w), p(neck, w), p(neck, -w)]
    const [l, r, tip] = [p(neck - edge, -h), p(neck - edge, h), p(long + edge * 1.6, 0)]
    for (const [i, j, k] of [[a, b, c], [a, c, d], [l, r, tip]]) {
      f.tri(i, j, k, colour)
      f.tri(i, k, j, colour)
    }
  }
  flat(0.13, 0, RAMP.bark)
  flat(0, 0.05, kind)
  flat(0, -0.05, kind)
}

export function buildSign(f: Facets, { x, z, arrows }: Sign) {
  const y = height(x, z)
  const two = arrows.length > 1
  box(f, [x, y + (two ? 0.95 : 1.25), z - 0.12], [0.2, two ? 2.7 : 3.3, 0.16], RAMP.bark)
  for (const { angle, kind } of arrows) {
    const long = two ? 2.3 : 2.5
    // Two start at the post like a fork. One lies across it.
    const from = two ? 0.32 : -long / 2
    arrow(f, x + Math.sin(angle) * from, y + (two ? 2.15 : 2.55) + Math.cos(angle) * from, z + 0.05, angle, long, kind)
  }
}
