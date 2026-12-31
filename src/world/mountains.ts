import * as THREE from 'three'
import { RAMP } from '../look/palettes'
import type { PlaceId } from '../look/places'
import { Facets } from './facets'
import { seeded } from './random'

type P = [number, number, number]

/** How far each ring reaches out, from the foot up, and how crooked it is. */
interface Form { reach: number[]; rough: number }
const SHARP: Form = { reach: [1, 0.6, 0.29, 0.11], rough: 1 }
const VOLCANO: Form = { reach: [1, 0.52, 0.24, 0.12], rough: 0.25 }
const CLIFF: Form = { reach: [1, 0.86, 0.74, 0.55], rough: 0.8 }
const TOWER: Form = { reach: [1, 0.7, 0.56, 0.36], rough: 0.55 }

/** One peak: a crooked, faceted cone whose ribs run down from an off-centre summit. */
function peak(f: Facets, rand: () => number, angle: number, dist: number, base: number, h: number, r: number, ramp: number, { reach, rough }: Form = SHARP) {
  const cx = Math.sin(angle) * dist
  const cz = -Math.cos(angle) * dist
  const sides = 11
  const levels = [0, 0.3, 0.62, 0.86]
  const rings = levels.map((l, k) =>
    Array.from({ length: sides }, (_, i): P => {
      const rib = 1 + (i % 2 === 0 ? 0.14 : -0.2) * rough
      const a = ((i + (rand() - 0.5) * 0.45 + k * 0.18) / sides) * Math.PI * 2
      const rr = r * reach[k] * (k ? rib : 1) * (1 + (rand() * 0.24 - 0.12) * rough)
      return [cx + Math.cos(a) * rr, base + h * (l + (k ? (rand() - 0.5) * 0.08 * rough : 0)), cz + Math.sin(a) * rr]
    }),
  )
  const top: P = [cx + (rand() - 0.5) * r * 0.08, base + h, cz]
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides
    for (let k = 0; k < rings.length - 1; k++) {
      f.tri(rings[k][i], rings[k + 1][i], rings[k][j], ramp)
      f.tri(rings[k][j], rings[k + 1][i], rings[k + 1][j], ramp)
    }
    f.tri(rings[3][i], top, rings[3][j], ramp)
  }
}

type Rand = () => number
const fan = (n: number, rand: Rand, jitter: number, each: (a: number, i: number) => void) => {
  for (let i = 0; i < n; i++) each(-1.3 + (i / (n - 1)) * 2.6 + (rand() - 0.5) * jitter, i)
}
/** The low hills in front, which every place has in some height. */
const hills = (f: Facets, rand: Rand, low: number, more: number, kind: number = RAMP.ridge) =>
  fan(15, rand, 0.1, (a) => peak(f, rand, a, 1350 + rand() * 200, -330, low + rand() * more, 430 + rand() * 160, kind))

const SKYLINES: Record<PlaceId, (f: Facets, rand: Rand) => void> = {
  alps(f, rand) {
    // Two clear giants, everything else supports them.
    fan(17, rand, 0.15, (a, i) => {
      const hero = i === 6 ? 1 : i === 11 ? 0.8 : 0.3 + rand() * 0.34
      peak(f, rand, a, 2300 + rand() * 500, -480, 560 + hero * 540, 600 + hero * 520, RAMP.mountain)
    })
    hills(f, rand, 190, 130)
  },
  japan(f, rand) {
    // One mountain, and everything else kneels.
    peak(f, rand, 0.16, 2700, -520, 1010, 1750, RAMP.mountain, VOLCANO)
    fan(11, rand, 0.2, (a) => peak(f, rand, a, 2100, -480, 300 + rand() * 90, 800, RAMP.ridge, VOLCANO))
    hills(f, rand, 150, 70)
  },
  norway(f, rand) {
    // Walls on both sides, growing towards you, with a gap where the fjord runs out.
    for (const side of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const a = side * (0.2 + i * 0.17) + 0.04
        peak(f, rand, a, 2700 - i * 130, -500, 700 + i * 75 + rand() * 170, 400 + i * 34, RAMP.mountain, CLIFF)
      }
    for (const a of [-0.07, 0.02, 0.12]) peak(f, rand, a, 3500, -480, 470 + rand() * 60, 460, RAMP.ridge)
    for (const side of [-1, 1]) for (let i = 0; i < 6; i++) peak(f, rand, side * (0.3 + i * 0.19), 1400, -330, 170 + i * 26, 420, RAMP.ridge)
  },
  patagonia(f, rand) {
    // Three granite towers standing on one shoulder.
    for (const [a, h, r] of [[-0.02, 690, 215], [0.12, 830, 240], [0.25, 620, 205]]) peak(f, rand, a, 2600, -300, h, r, RAMP.mountain, TOWER)
    peak(f, rand, 0.13, 2750, -480, 560, 1000, RAMP.mountain)
    fan(13, rand, 0.15, (a) => peak(f, rand, a, 2500 + rand() * 300, -480, 440 + rand() * 150, 640, RAMP.mountain))
    // A tongue of blue ice between the hills.
    for (const a of [-0.36, -0.27, -0.18, -0.09]) peak(f, rand, a, 1650, -330, 215 + rand() * 40, 260, RAMP.accent, CLIFF)
    hills(f, rand, 100, 90)
  },
}

/** The peaks to the far left and right: how high at least and at most, how far off, how wide, and their shape. */
const FLANKS: Record<PlaceId, [low: number, high: number, far: number, wide: number, form?: Form]> = {
  alps: [640, 860, 2300, 760],
  japan: [300, 390, 2100, 800, VOLCANO],
  norway: [900, 1200, 1900, 600, CLIFF],
  patagonia: [440, 620, 2500, 640],
}

/** Far peaks and nearer hills. Both follow the camera. */
export function buildMountains(place: PlaceId): THREE.BufferGeometry {
  const f = new Facets()
  SKYLINES[place](f, seeded(23))
  // Further round, where the view only goes when a run lies to the side.
  const rand = seeded(41)
  const [low, high, far, wide, form] = FLANKS[place]
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
    const a = side * (1.42 + i * 0.17)
    peak(f, rand, a, far + rand() * 300, -480, low + rand() * (high - low), wide, RAMP.mountain, form)
    peak(f, rand, a + 0.08, 1400, -330, 190 + rand() * 90, 440, RAMP.ridge)
  }
  return f.build()
}
