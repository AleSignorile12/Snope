import { RAMP } from '../look/palettes'
import type { PlaceId } from '../look/places'
import { box } from './buildings'
import { Facets } from './facets'
import { surface } from './terrain'

type P = [number, number, number]

/** Jumps, from a hop to a flight: metres long, high and wide (half). */
export const SIZES = {
  small: { long: 6, rise: 1.35, half: 2.4 },
  big: { long: 13, rise: 3.8, half: 3.4 },
  huge: { long: 18, rise: 6, half: 4.4 },
} as const
export type Size = keyof typeof SIZES
/** What each mountain has. Every one keeps what the one before had and adds something. */
export const PARKS: Record<PlaceId, { big: boolean; rails: 'none' | 'plain' | 'all' }> = {
  alps: { big: false, rails: 'none' },
  japan: { big: true, rails: 'none' },
  patagonia: { big: true, rails: 'plain' },
  norway: { big: true, rails: 'all' },
}
export interface Jump { x: number; z: number; size: Size }
/** How steep the snow banks at the sides of a jump are. */
const BANK = 1.1

/** Height a jump adds to the snow at a point. */
export function jumpAt(j: Jump, x: number, z: number) {
  const { long, rise, half } = SIZES[j.size]
  const k = (j.z - z) / long
  if (k < 0 || k > 1) return 0
  return Math.max(0, rise * k * k - Math.max(0, Math.abs(x - j.x) - half) * BANK)
}

/** Things to slide along. high: how far off the snow; bump: how much higher in the middle; kink: steep, flat, steep;
    twin: two bars, this far from the middle. */
export type RailKind = 'rail' | 'double' | 'kink' | 'arch' | 'box' | 'log'
export const RAILS: Record<RailKind, { high: number; wide: number; bump?: number; kink?: number; twin?: number }> = {
  rail: { high: 0.7, wide: 0.13 },
  double: { high: 0.7, wide: 0.1, twin: 0.34 },
  kink: { high: 1, wide: 0.13, kink: 0.55 },
  arch: { high: 0.55, wide: 0.13, bump: 1.5 },
  box: { high: 0.55, wide: 0.42 },
  log: { high: 0.65, wide: 0.3 },
}
/** Where a kinked rail bends. */
const BENDS = [0, 0.36, 0.64, 1]
/** From x, z it runs long metres down the mountain and dx to the side. y0 and y1 are the heights of its ends. */
export interface Rail { x: number; z: number; dx: number; long: number; y0: number; y1: number; kind: RailKind; /** Lies where a jump lands you, to one side. */ link?: boolean }
/** A little snow ramp leads up to each. */
export const LEAD = 4
const LEAD_HALF = 1.3

export function makeRail(kind: RailKind, x: number, z: number, dx: number, long: number): Rail {
  const { high } = RAILS[kind]
  const r: Rail = { x, z, dx, long, kind, y0: surface(x, z) + high, y1: surface(x + dx, z - long) + high }
  // Bumps in the snow must not swallow it. The start stays low enough to ride onto.
  let up = 0
  for (let k = 0.1; k < 1; k += 0.05) up = Math.max(up, (surface(x + dx * k, z - long * k) + 0.4 - railAt(r, k)) / k)
  r.y1 += up
  return r
}
/** Height of the top of a rail, k from 0 to 1 along it. */
export function railAt(r: Rail, k: number) {
  const { bump = 0, kink = 0 } = RAILS[r.kind]
  const bend = k < BENDS[1] ? -k / BENDS[1] : k < BENDS[2] ? (2 * (k - BENDS[1])) / (BENDS[2] - BENDS[1]) - 1 : (1 - k) / (1 - BENDS[2])
  return r.y0 + (r.y1 - r.y0) * k + bump * Math.sin(Math.PI * k) + kink * bend
}

/** Height of the snow leading up to a rail. */
export function leadAt(r: Rail, x: number, z: number) {
  const k = (r.z + LEAD - z) / LEAD
  if (k < 0 || k > 1) return 0
  return Math.max(0, RAILS[r.kind].high * k - Math.max(0, Math.abs(x - r.x) - LEAD_HALF) * BANK)
}

/** A pile of snow you can ride up: a top with a blue edge, banks at the sides, and a face at the end. */
function mound(f: Facets, x: number, z: number, long: number, half: number, steps: number, rise: (k: number) => number, edge: number) {
  const at = (side: number, k: number, foot: boolean): P => {
    const h = rise(k)
    const px = x + side * (half + (foot ? h / BANK : 0))
    const pz = z - k * long
    return [px, surface(px, pz) + (foot ? -0.1 : h + 0.03), pz]
  }
  for (let i = 0; i < steps; i++) {
    const [a, b] = [i / steps, (i + 1) / steps]
    const kind = i === steps - 1 ? edge : RAMP.cap
    f.tri(at(-1, a, false), at(1, a, false), at(1, b, false), kind)
    f.tri(at(-1, a, false), at(1, b, false), at(-1, b, false), kind)
    for (const s of [-1, 1]) {
      f.tri(at(s, a, true), at(s, b, true), at(s, b, false), RAMP.cap)
      f.tri(at(s, a, true), at(s, b, false), at(s, a, false), RAMP.cap)
    }
  }
  f.tri(at(-1, 1, true), at(1, 1, true), at(1, 1, false), RAMP.cap)
  f.tri(at(-1, 1, true), at(1, 1, false), at(-1, 1, false), RAMP.cap)
}

export function buildJump(f: Facets, { x, z, size }: Jump) {
  const { long, rise, half } = SIZES[size]
  mound(f, x, z, long, half, size === 'small' ? 5 : 9, (k) => rise * k * k, RAMP.flagBlue)
  if (size === 'small') return
  // Two blue flags at the edge, so a big one is easy to tell from far away.
  for (const s of [-1, 1]) {
    const [px, pz] = [x + s * (half + 0.25), z - long + 0.4]
    const y = surface(px, pz) + rise * 0.9
    box(f, [px, y + 0.9, pz], [0.12, 2.6, 0.12], RAMP.bark)
    box(f, [px + s * 0.5, y + 1.8, pz], [0.95, 0.7, 0.06], RAMP.flagBlue)
  }
}

/** A straight beam between two points. */
function beam(f: Facets, a: P, b: P, w: number, h: number, kind: number, top = kind) {
  const c = (p: P, x: number, y: number): P => [p[0] + x * w, p[1] - (y ? h : 0), p[2]]
  const quad = (p: P, q: P, r: P, s: P, k: number) => {
    f.tri(p, q, r, k)
    f.tri(p, r, s, k)
  }
  quad(c(a, -1, 0), c(a, 1, 0), c(b, 1, 0), c(b, -1, 0), top)
  for (const s of [-1, 1]) quad(c(a, s, 1), c(b, s, 1), c(b, s, 0), c(a, s, 0), kind)
  for (const p of [a, b]) quad(c(p, -1, 1), c(p, 1, 1), c(p, 1, 0), c(p, -1, 0), kind)
}

export function buildRail(f: Facets, r: Rail) {
  const { high, wide, bump, kink, twin } = RAILS[r.kind]
  const at = (k: number, side = 0): P => [r.x + r.dx * k + side, railAt(r, k), r.z - r.long * k]
  mound(f, r.x, r.z + LEAD, LEAD, LEAD_HALF, 2, (k) => high * k, RAMP.cap)
  const cuts = kink ? BENDS : bump ? [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => i / 8) : [0, 1]
  const [side, top, thick] = r.kind === 'log' ? [RAMP.bark, RAMP.bark, 0.6] : r.kind === 'box' ? [RAMP.wood, RAMP.flagBlue, 0.3] : [RAMP.flagBlue, RAMP.flagBlue, 0.2]
  for (const s of twin ? [-twin, twin] : [0]) for (let i = 1; i < cuts.length; i++) beam(f, at(cuts[i - 1], s), at(cuts[i], s), wide, thick, side, top)
  // A stripe of snow along the log, and legs under everything.
  if (r.kind === 'log') beam(f, at(0.12).map((v, i) => v + (i === 1 ? 0.03 : 0)) as P, at(0.9).map((v, i) => v + (i === 1 ? 0.03 : 0)) as P, 0.16, 0.05, RAMP.cap)
  const legs = Math.max(2, Math.round(r.long / 5))
  for (let i = 0; i <= legs; i++) {
    const [x, y, z] = at(0.03 + (0.94 * i) / legs)
    const foot = surface(x, z) - 0.2
    box(f, [x, (foot + y - thick) / 2, z], [r.kind === 'box' ? 0.6 : twin ? twin * 2 : 0.16, Math.max(0.1, y - thick - foot), 0.16], RAMP.bark)
  }
}
