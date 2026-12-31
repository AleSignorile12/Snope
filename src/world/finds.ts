import type { PlaceId } from '../look/places'
import { RAMP } from '../look/palettes'
import { HOUSES, box, house, shrine } from './buildings'
import type { Facets } from './facets'
import { height } from './terrain'

type P = [number, number, number]
export type FindKind = 'cross' | 'snowman' | 'chapel' | 'plane' | 'lookout' | 'camp' | 'arch' | 'icearch' | 'stones' | 'lake' | 'station' | 'gates' | 'spring' | 'lanterns' | 'boat'
interface Entry {
  kind: FindKind
  name: string
  /** Metres below the summit, or 0 to 1 along a side run. */
  at: number
  run?: number
  /** Metres to the side of the run. */
  off: number
  /** Radius you can't ride through. */
  solid?: number
}
export interface Find extends Entry { x: number; z: number }

/** Ten things to find on every mountain. Order is top to bottom; saved finds go by name. */
export const FINDS: Record<PlaceId, Entry[]> = {
  alps: [
    { kind: 'cross', name: 'The summit cross', at: 70, off: 34, solid: 1 },
    { kind: 'lookout', name: 'The fire lookout', at: 540, off: -95, solid: 2 },
    { kind: 'arch', name: 'The rock window', at: 0.5, run: 0, off: 0 },
    { kind: 'snowman', name: 'A very large snowman', at: 1190, off: 70, solid: 2.4 },
    { kind: 'plane', name: 'The old ski plane', at: 1660, off: -120, solid: 2.4 },
    { kind: 'camp', name: 'Somebody’s camp', at: 0.4, run: 1, off: 24, solid: 1.6 },
    { kind: 'lake', name: 'The fishing hole', at: 0, off: 0 },
    { kind: 'chapel', name: 'The forest chapel', at: 0.55, run: 2, off: 25, solid: 3.4 },
    { kind: 'stones', name: 'The standing stones', at: 2960, off: -110 },
    { kind: 'station', name: 'The valley station', at: 3440, off: 26, solid: 6 },
  ],
  japan: [
    { kind: 'lanterns', name: 'The first lanterns', at: 70, off: -30 },
    { kind: 'lookout', name: 'The snow watchtower', at: 560, off: 100, solid: 2 },
    { kind: 'gates', name: 'The path of gates', at: 0.5, run: 0, off: 0 },
    { kind: 'spring', name: 'The hot spring', at: 1210, off: -80 },
    { kind: 'snowman', name: 'A very large snowman', at: 1650, off: 110, solid: 2.4 },
    { kind: 'stones', name: 'The quiet garden', at: 0.4, run: 1, off: -24 },
    { kind: 'lake', name: 'The fishing hole', at: 0, off: 0 },
    { kind: 'chapel', name: 'The mountain shrine', at: 0.55, run: 2, off: -25, solid: 3.4 },
    { kind: 'camp', name: 'Somebody’s camp', at: 2960, off: 110, solid: 1.6 },
    { kind: 'station', name: 'The valley station', at: 3440, off: -26, solid: 6 },
  ],
  norway: [
    { kind: 'stones', name: 'The sky stones', at: 80, off: 36 },
    { kind: 'boat', name: 'A boat, far from the sea', at: 550, off: 100, solid: 2 },
    { kind: 'icearch', name: 'The ice window', at: 0.5, run: 0, off: 0 },
    { kind: 'camp', name: 'The aurora camp', at: 1200, off: -85, solid: 1.6 },
    { kind: 'lookout', name: 'The wolf lookout', at: 1660, off: 115, solid: 2 },
    { kind: 'chapel', name: 'The stave church', at: 0.4, run: 1, off: 26, solid: 3.4 },
    { kind: 'lake', name: 'The fishing hole', at: 0, off: 0 },
    { kind: 'snowman', name: 'A very large snowman', at: 0.55, run: 2, off: 24, solid: 2.4 },
    { kind: 'plane', name: 'The post plane', at: 2960, off: 115, solid: 2.4 },
    { kind: 'station', name: 'The valley station', at: 3440, off: 26, solid: 6 },
  ],
  patagonia: [
    { kind: 'stones', name: 'The wind stones', at: 75, off: -36 },
    { kind: 'plane', name: 'The lost survey plane', at: 560, off: 95, solid: 2.4 },
    { kind: 'icearch', name: 'The blue window', at: 0.5, run: 0, off: 0 },
    { kind: 'camp', name: 'The climbers’ camp', at: 1200, off: 85, solid: 1.6 },
    { kind: 'boat', name: 'The boat that waited', at: 1660, off: -115, solid: 2 },
    { kind: 'lookout', name: 'The condor lookout', at: 0.4, run: 1, off: -25, solid: 2 },
    { kind: 'lake', name: 'The fishing hole', at: 0, off: 0 },
    { kind: 'chapel', name: 'The shepherds’ chapel', at: 0.55, run: 2, off: 25, solid: 3.4 },
    { kind: 'snowman', name: 'A very large snowman', at: 2960, off: -110, solid: 2.4 },
    { kind: 'station', name: 'The valley station', at: 3440, off: -26, solid: 6 },
  ],
}

/** A lump: two uneven rings between a foot and a top. */
export function lump(f: Facets, [x, y, z]: P, r: number, h: number, kind: number, turn = 0) {
  const n = 7
  const at = (i: number, rr: number, yy: number): P => {
    const a = (i / n) * Math.PI * 2 + turn
    const k = rr * (i % 2 ? 0.86 : 1)
    return [x + Math.cos(a) * k, y + yy, z + Math.sin(a) * k]
  }
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [at(i, r * 0.8, -0.5), at(i + 1, r * 0.8, -0.5), at(i, r, h * 0.45), at(i + 1, r, h * 0.45)]
    const [e, g] = [at(i, r * 0.6, h * 0.85), at(i + 1, r * 0.6, h * 0.85)]
    f.tri(a, c, b, kind); f.tri(b, c, d, kind)
    f.tri(c, e, d, kind); f.tri(d, e, g, kind)
    f.tri(e, [x, y + h, z], g, kind)
  }
}

type Build = (f: Facets, x: number, y: number, z: number, place: PlaceId) => void
const window = (rock: number, cap: number): Build => (f, x, y, z) => {
  // Two leaning stacks and a lintel, wide enough to ride through.
  for (const s of [-1, 1]) {
    lump(f, [x + s * 8.5, height(x + s * 8.5, z), z], 3.6, 7, rock, s)
    lump(f, [x + s * 7, y + 5, z - 0.5], 2.7, 5, rock, s * 2)
  }
  box(f, [x, y + 9.6, z - 0.4], [15, 2.6, 3.4], rock)
  box(f, [x - 0.6, y + 11.2, z - 0.4], [13, 0.7, 3], cap)
}
const { bark, cap, wood, flagRed, flagBlue, lamp: glow, ice, mountain, light } = RAMP

const BUILD: Record<FindKind, Build> = {
  cross(f, x, y, z) {
    lump(f, [x, y, z], 2.2, 1.6, mountain)
    box(f, [x, y + 4.4, z], [0.45, 6.6, 0.45], bark)
    box(f, [x, y + 5.9, z], [3.2, 0.45, 0.45], bark)
  },
  snowman(f, x, y, z) {
    lump(f, [x, y, z], 2.6, 3.4, cap)
    lump(f, [x, y + 2.9, z], 1.9, 2.6, cap, 1)
    lump(f, [x, y + 5.1, z], 1.3, 2, cap, 2)
    box(f, [x, y + 5.3, z], [2.4, 0.5, 2.4], flagRed)
    box(f, [x, y + 7.2, z], [2.2, 0.25, 2.2], bark)
    box(f, [x, y + 7.8, z], [1.4, 1.2, 1.4], bark)
    for (const s of [-1, 1]) {
      box(f, [x + s * 0.45, y + 6.35, z + 1.15], [0.26, 0.3, 0.2], bark)
      box(f, [x + s * 2.5, y + 4.6, z], [1.8, 0.18, 0.18], bark)
    }
    box(f, [x, y + 5.95, z + 1.5], [0.24, 0.24, 0.9], light)
  },
  chapel(f, x, _, z, place) {
    house(f, place, x, z, 6)
    const y = height(x, z) + (place === 'japan' ? 4 : 5)
    if (place === 'japan') return shrine(f, z + 11, x, 3)
    box(f, [x, y + 1.6, z + 1.6], [1.9, 5, 1.9], wood)
    f.skirt(y + 4, 5, 1.9, 4, bark, 0, Math.PI / 4, x, z + 1.6)
    box(f, [x, y + 9.4, z + 1.6], [0.16, 1.2, 0.16], light)
    box(f, [x, y + 2.8, z + 2.6], [0.6, 1, 0.1], glow)
  },
  plane(f, x, y, z) {
    // Nose in the snow, tail in the air.
    box(f, [x, y + 1.7, z], [1.7, 1.8, 7], flagRed)
    box(f, [x, y + 1.9, z - 4.1], [1.3, 1.3, 1.3], bark)
    box(f, [x, y + 2.8, z - 1.2], [12.5, 0.25, 1.9], cap)
    for (const s of [-1, 1]) box(f, [x + s * 4.6, y + 2.82, z - 1.2], [1.2, 0.3, 1.94], flagBlue)
    box(f, [x, y + 2.9, z + 0.3], [1.5, 0.8, 1.4], glow)
    box(f, [x, y + 3.2, z + 3.2], [0.25, 2.2, 1.3], flagRed)
    box(f, [x, y + 2.4, z + 3.2], [4.2, 0.2, 1.1], cap)
    box(f, [x + 0.5, y + 1.9, z - 4.9], [0.3, 3.2, 0.15], wood)
  },
  lookout(f, x, y, z) {
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(f, [x + a * 1.5, y + 3.4, z + b * 1.5], [0.35, 8.4, 0.35], bark)
    for (const k of [2.2, 4.6]) box(f, [x, y + k, z + 1.5], [3.2, 0.22, 0.22], bark)
    box(f, [x, y + 7.6, z], [4.6, 0.35, 4.6], bark)
    box(f, [x, y + 8.9, z], [3.4, 2.3, 3.4], wood)
    box(f, [x, y + 9.2, z + 1.72], [2.4, 0.9, 0.1], glow)
    f.skirt(y + 10, 1.9, 3.4, 4, cap, 0, Math.PI / 4, x, z)
  },
  camp(f, x, y, z) {
    f.skirt(y - 0.1, 2.5, 2.2, 4, flagRed, 0, Math.PI / 4, x, z)
    f.skirt(y - 0.1, 2, 1.8, 4, flagBlue, 0, 0.3, x + 5, z - 2.5)
    box(f, [x, y + 0.6, z + 1.35], [0.8, 1.1, 0.1], glow)
    box(f, [x + 2.6, y + 0.2, z + 2.6], [1.3, 0.3, 0.3], bark)
    box(f, [x + 2.6, y + 0.35, z + 2.6], [0.3, 0.3, 1.3], bark)
    f.skirt(y + 0.3, 1.1, 0.45, 4, glow, 0.2, 0, x + 2.6, z + 2.6)
    for (const s of [0, 0.4]) box(f, [x - 2.8 + s, y + 1, z], [0.12, 2.4, 0.12], s ? flagBlue : light)
  },
  arch: window(mountain, cap),
  icearch: window(ice, cap),
  stones(f, x, _, z) {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2
      const [px, pz] = [x + Math.cos(a) * 6.5, z + Math.sin(a) * 6.5]
      const h = 2.6 + ((i * 5) % 7) * 0.45
      const y = height(px, pz)
      box(f, [px, y + h / 2 - 0.4, pz], [1.3, h + 0.8, 0.9], mountain)
      box(f, [px, y + h + 0.12, pz], [1.4, 0.26, 1], cap)
    }
  },
  lake(f, x, y, z) {
    f.skirt(y, 2.4, 1.9, 6, flagRed, 0, 0, x, z)
    box(f, [x - 3.4, y + 0.03, z + 1.5], [1.6, 0.06, 1.2], bark)
    box(f, [x - 5, y + 0.45, z + 1.6], [0.7, 0.8, 0.7], wood)
    box(f, [x - 4.4, y + 1.2, z + 1.5], [1.7, 0.1, 0.1], bark)
  },
  station(f, x, _, z, place) {
    house(f, place, x, z, 12)
    const y = height(x, z)
    // How deep the house is differs from place to place: the way in goes on its wall.
    const wall = z + 6 * HOUSES[place].depth
    box(f, [x, y + 1.3, wall], [3.4, 3, 0.7], bark)
    box(f, [x, y + 1.3, wall + 0.3], [2.6, 2.4, 0.2], glow)
  },
  gates(f, x, _, z) {
    for (let i = 0; i < 9; i++) shrine(f, z + 18 - i * 4.5, x, 3.4)
  },
  spring(f, x, _, z) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2
      const [px, pz] = [x + Math.cos(a) * 4.6, z + Math.sin(a) * 3.8]
      lump(f, [px, height(px, pz) - 0.2, pz], 1.1, 1.1 + (i % 3) * 0.3, mountain, i)
    }
    const y = height(x, z) + 0.45
    for (let i = 0; i < 8; i++) {
      const [a, b] = [(i / 8) * Math.PI * 2, ((i + 1) / 8) * Math.PI * 2]
      f.tri([x, y, z], [x + Math.cos(b) * 4.4, y, z + Math.sin(b) * 3.6], [x + Math.cos(a) * 4.4, y, z + Math.sin(a) * 3.6], flagBlue)
    }
    house(f, 'japan', x + 11, z - 2, 6)
  },
  lanterns(f, x, _, z) {
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      const [px, pz] = [x + s * 3, z + 7 - i * 5]
      const y = height(px, pz)
      box(f, [px, y + 0.7, pz], [0.5, 1.8, 0.5], mountain)
      box(f, [px, y + 1.9, pz], [0.9, 0.7, 0.9], glow)
      f.skirt(y + 2.2, 0.7, 1, 4, cap, 0, Math.PI / 4, px, pz)
    }
  },
  boat(f, x, y, z) {
    const hull = (s: number, a: P, b: P, c: P, d: P) => { if (s > 0) { f.tri(a, b, c, wood); f.tri(a, c, d, wood) } else { f.tri(b, a, d, wood); f.tri(b, d, c, wood) } }
    for (const s of [-1, 1]) {
      hull(s, [x + s * 0.5, y - 0.3, z + 3], [x + s * 0.5, y - 0.3, z - 3], [x + s * 1.9, y + 1.7, z - 3], [x + s * 1.9, y + 1.7, z + 3])
      hull(s, [x + s * 0.5, y - 0.3, z - 3], [x, y, z - 5], [x, y + 2.6, z - 5.6], [x + s * 1.9, y + 1.7, z - 3])
      hull(s, [x, y, z + 5], [x + s * 0.5, y - 0.3, z + 3], [x + s * 1.9, y + 1.7, z + 3], [x, y + 2.6, z + 5.6])
    }
    box(f, [x, y + 1.5, z], [3.4, 0.3, 6.2], cap)
    box(f, [x, y + 4.2, z - 0.8], [0.25, 5.6, 0.25], bark)
    box(f, [x, y + 2.6, z + 1.6], [1.8, 1.8, 2], flagRed)
  },
}

/** Draws a find, with a tall gold flag beside it that shows above the trees. */
export function buildFind(f: Facets, find: Find, place: PlaceId) {
  const { x, z, kind } = find
  BUILD[kind](f, x, height(x, z), z, place)
  if (kind === 'station') return
  const [px, pz] = [x + (kind === 'arch' || kind === 'icearch' || kind === 'gates' ? 12.5 : 7), z + 2]
  const y = height(px, pz)
  box(f, [px, y + 7, pz], [0.28, 15, 0.28], bark)
  box(f, [px + 1.7, y + 13, pz], [3.2, 2.1, 0.12], light)
}
