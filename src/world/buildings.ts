import type { PlaceId } from '../look/places'
import { RAMP } from '../look/palettes'
import type { Facets } from './facets'
import { height, pathX } from './terrain'

type P = [number, number, number]

export function box(f: Facets, c: P, s: P, kind: number) {
  const [x, y, z] = c
  const [w, h, d] = [s[0] / 2, s[1] / 2, s[2] / 2]
  const v = (i: number, j: number, k: number): P => [x + i * w, y + j * h, z + k * d]
  const quad = (a: P, b: P, e: P, g: P) => {
    f.tri(a, b, e, kind)
    f.tri(a, e, g, kind)
  }
  quad(v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1))
  quad(v(1, -1, 1), v(1, -1, -1), v(1, 1, -1), v(1, 1, 1))
  quad(v(-1, -1, -1), v(-1, -1, 1), v(-1, 1, 1), v(-1, 1, -1))
  quad(v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1), v(-1, 1, -1))
}

interface House { walls: number; pitch: number; overhang: number; snow: number; depth: number; trim: number; chimney: 'brick' | 'pipe' | null }
export const HOUSES: Record<PlaceId, House> = {
  alps: { walls: 3, pitch: 0.42, overhang: 0.7, snow: 0.4, depth: 0.8, trim: RAMP.bark, chimney: 'brick' },
  // A farmhouse that is nearly all roof.
  japan: { walls: 2, pitch: 0.78, overhang: 1.5, snow: 0.6, depth: 1.1, trim: RAMP.bark, chimney: null },
  // Narrow and tall, painted, with white trim.
  norway: { walls: 4, pitch: 0.62, overhang: 0.35, snow: 0.35, depth: 1, trim: RAMP.cap, chimney: 'brick' },
  // A low shelter that keeps out of the wind.
  patagonia: { walls: 2.4, pitch: 0.2, overhang: 0.5, snow: 0.25, depth: 0.9, trim: RAMP.bark, chimney: 'pipe' },
}

/** How thick the boards of a roof are. */
export const BOARDS = 0.28
/** Four corners in order, turned so it faces out. */
function quad(f: Facets, a: P, b: P, c: P, g: P, out: P, kind: number) {
  const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]]
  const faces = (u[1] * v[2] - u[2] * v[1]) * out[0] + (u[2] * v[0] - u[0] * v[2]) * out[1] + (u[0] * v[1] - u[1] * v[0]) * out[2]
  if (faces > 0) { f.tri(a, b, c, kind); f.tri(a, c, g, kind) } else { f.tri(a, c, b, kind); f.tri(a, g, c, kind) }
}
/** One layer of a pitched roof, as thick as it says: tops, edges all round, and the underside where it can be seen. */
function roof(f: Facets, x: number, e: number, eave: number, ridge: number, thick: number, zb: number, zf: number, kind: number, under: boolean) {
  for (const s of [-1, 1]) {
    const at = (up: number, z: number): [P, P] => [[x + s * e, eave + up, z], [x, ridge + up, z]]
    const [[lf, hf], [lb, hb], [tlf, thf], [tlb, thb]] = [at(0, zf), at(0, zb), at(thick, zf), at(thick, zb)]
    quad(f, tlf, tlb, thb, thf, [s, 1, 0], kind)
    quad(f, lf, lb, tlb, tlf, [s, 0, 0], kind)
    quad(f, lf, hf, thf, tlf, [0, 0, 1], kind)
    quad(f, lb, hb, thb, tlb, [0, 0, -1], kind)
    if (under) quad(f, lf, lb, hb, hf, [-s, -1, 0], kind)
  }
}

/** A house facing uphill, with snow on its roof and windows that light up at night. */
export function house(f: Facets, place: PlaceId, x: number, z: number, w: number) {
  const h = HOUSES[place]
  const y = height(x, z)
  const d = w * h.depth
  const face = x > pathX(z) ? -1 : 1
  // The walls go deep enough to meet the snow on a slope.
  box(f, [x, y + h.walls / 2 - 1, z], [w, h.walls + 2, d], RAMP.wood)
  const e = w / 2 + h.overhang
  const zf = z + d / 2 + 0.6
  const zb = z - d / 2 - 0.6
  const eave = y + h.walls
  const ridge = eave + w * h.pitch
  // The walls go on up to the underside of the roof, all along it, so there is nothing to look through.
  const top = eave + (h.overhang * (ridge - eave)) / e
  for (const s of [-1, 1]) {
    quad(f, [x + s * w / 2, eave, z - d / 2], [x + s * w / 2, eave, z + d / 2], [x + s * w / 2, top, z + d / 2], [x + s * w / 2, top, z - d / 2], [s, 0, 0], RAMP.wood)
    const end = z + (s * d) / 2
    quad(f, [x - w / 2, eave, end], [x + w / 2, eave, end], [x + w / 2, top, end], [x - w / 2, top, end], [0, 0, s], RAMP.wood)
    f.tri([x - s * w / 2, top, end], [x + s * w / 2, top, end], [x, ridge, end], RAMP.wood)
  }
  roof(f, x, e, eave, ridge, BOARDS, zb, zf, h.trim, true)
  roof(f, x, e, eave + BOARDS, ridge + BOARDS, h.snow, zb, zf, RAMP.cap, false)
  front(f, place, x, y, z + d / 2, w, eave, ridge)
  box(f, [x + face * (w / 2 + 0.03), eave - 1.1, z], [0.1, 0.95, d * 0.3], RAMP.lamp)
  // It starts inside the house, so it comes out of the roof however steep that is, and ends above the snow on the peak.
  if (h.chimney) chimney(f, h.chimney, x - w * 0.25, z - d * 0.2, eave, ridge + BOARDS + h.snow)
}

/** From inside the house to over the peak. peak: the top of the snow on the roof. */
function chimney(f: Facets, kind: 'brick' | 'pipe', x: number, z: number, from: number, peak: number) {
  const part = (up: number, high: number, wide: number, ramp: number) => box(f, [x, peak + up + high / 2, z], [wide, high, wide], ramp)
  if (kind === 'pipe') {
    part(from - peak, peak - from + 0.95, 0.42, RAMP.bark)
    part(0.95, 0.16, 0.95, RAMP.bark)
    part(1.11, 0.16, 0.8, RAMP.cap)
    return
  }
  part(from - peak, peak - from + 0.7, 0.95, RAMP.wood)
  part(0.7, 0.22, 1.3, RAMP.bark)
  part(0.92, 0.18, 1.2, RAMP.cap)
  part(1.1, 0.32, 0.5, RAMP.bark)
}

/** The side you see coming down: windows, a door, and what they build with there. z: the wall. */
function front(f: Facets, place: PlaceId, x: number, y: number, z: number, w: number, eave: number, ridge: number) {
  const { wood, bark, cap, lamp, accent } = RAMP
  const white = place === 'norway'
  const trim = white ? cap : bark
  /** Flat, just off the wall: the edges of real boards would be thinner than a pixel and flicker. */
  const on = (dx: number, cy: number, wide: number, high: number, out: number, kind: number) => {
    const [l, t, front] = [x + dx - wide / 2, cy + high / 2, z + out]
    quad(f, [l, t, front], [l + wide, t, front], [l + wide, t - high, front], [l, t - high, front], [0, 0, 1], kind)
  }
  const pane = (dx: number, cy: number, wide: number, high: number, bars: boolean) => {
    if (white) on(dx, cy, wide + 0.4, high + 0.4, 0.07, cap)
    on(dx, cy, wide, high, 0.11, lamp)
    if (bars) on(dx, cy, 0.13, high, 0.15, trim)
    // Snow lies on every sill.
    box(f, [x + dx, cy - high / 2 - 0.1, z + 0.15], [wide + 0.35, 0.18, 0.3], cap)
  }
  const sill = eave - 1.1
  for (const s of [-1, 1]) {
    pane(s * w * 0.24, sill, w * 0.2, 0.95, true)
    if (place === 'alps') for (const side of [-1, 1]) on(s * w * 0.24 + side * w * 0.125, sill, w * 0.05, 1.05, 0.13, accent)
    // The posts at the corners go down into the snow like the walls.
    on(s * (w / 2 - 0.13), (eave + y - 1) / 2, 0.3, eave - y + 1, 0.1, trim)
  }
  // The station has a way in of its own.
  if (w < 10) {
    const top = sill + 0.62
    on(0, (top + y - 1) / 2, w * 0.13 + 0.26, top - y + 1, 0.08, white ? cap : wood)
    on(0, (top + y - 1.15) / 2, w * 0.13, top - y + 0.85, 0.13, bark)
  }
  // A beam where the roof begins, and somebody lives under it.
  const rise = ridge - eave
  if (rise < 2) return
  on(0, eave + 0.1, w, 0.24, 0.14, trim)
  if (place === 'japan') {
    on(0, eave + rise * 0.5, w * 0.5, 0.2, 0.14, bark)
    for (const s of [-1, 1]) on(s * w * 0.14, eave + rise * 0.27, w * 0.17, rise * 0.24, 0.11, lamp)
  } else pane(0, eave + rise * 0.4, w * 0.15, 0.95, true)
}

/** A shrine gate, over the main run unless told otherwise. */
export function shrine(f: Facets, z: number, x = pathX(z), half = 5.4) {
  const y = Math.max(height(x - half, z), height(x + half, z))
  for (const s of [-1, 1]) {
    const foot = height(x + s * half, z)
    box(f, [x + s * half, foot + 0.3, z], [0.95, 0.9, 0.95], RAMP.bark)
    box(f, [x + s * half, (foot + y + 6.4) / 2, z], [0.6, y + 6.4 - foot, 0.6], RAMP.accent)
  }
  box(f, [x, y + 5, z], [half * 2 + 1.6, 0.45, 0.42], RAMP.accent)
  box(f, [x, y + 5.7, z], [0.7, 1, 0.3], RAMP.bark)
  box(f, [x, y + 6.5, z], [half * 2 + 2.8, 0.6, 0.7], RAMP.accent)
  box(f, [x, y + 6.95, z], [half * 2 + 3.6, 0.35, 1], RAMP.bark)
  box(f, [x, y + 7.2, z], [half * 2 + 3.4, 0.22, 0.9], RAMP.cap)
}
