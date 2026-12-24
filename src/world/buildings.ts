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

interface House { walls: number; pitch: number; overhang: number; snow: number; depth: number; trim: number; chimney: boolean }
const HOUSES: Record<PlaceId, House> = {
  alps: { walls: 3, pitch: 0.42, overhang: 0.7, snow: 0.4, depth: 0.8, trim: RAMP.bark, chimney: true },
  // A farmhouse that is nearly all roof.
  japan: { walls: 2, pitch: 0.78, overhang: 1.5, snow: 0.6, depth: 1.1, trim: RAMP.bark, chimney: false },
  // Narrow and tall, painted, with white trim.
  norway: { walls: 4, pitch: 0.62, overhang: 0.35, snow: 0.35, depth: 1, trim: RAMP.cap, chimney: true },
  // A low shelter that keeps out of the wind.
  patagonia: { walls: 2.4, pitch: 0.2, overhang: 0.5, snow: 0.25, depth: 0.9, trim: RAMP.bark, chimney: true },
}

/** A house facing uphill, with snow on its roof and the lights on. */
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
  for (const [lift, kind] of [[0, h.trim], [h.snow, RAMP.cap]] as const) {
    for (const s of [-1, 1]) {
      const a: P = [x + s * e, eave + lift, zf], b: P = [x + s * e, eave + lift, zb]
      const c: P = [x, ridge + lift, zb], g: P = [x, ridge + lift, zf]
      if (s > 0) { f.tri(a, b, c, kind); f.tri(a, c, g, kind) } else { f.tri(b, a, g, kind); f.tri(b, g, c, kind) }
    }
  }
  f.tri([x - w / 2, eave, z + d / 2], [x + w / 2, eave, z + d / 2], [x, ridge, z + d / 2], RAMP.wood)
  const sill = eave - 1.1
  for (const s of [-1, 1]) {
    if (h.trim === RAMP.cap) box(f, [x + s * w * 0.24, sill, z + d / 2 + 0.02], [w * 0.28, 1.35, 0.08], RAMP.cap)
    box(f, [x + s * w * 0.24, sill, z + d / 2 + 0.06], [w * 0.2, 0.95, 0.1], RAMP.window)
  }
  box(f, [x + face * (w / 2 + 0.03), sill, z], [0.1, 0.95, d * 0.3], RAMP.window)
  if (h.chimney) box(f, [x - w * 0.25, ridge + 0.5, z - d * 0.2], [0.8, 2, 0.8], RAMP.bark)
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
