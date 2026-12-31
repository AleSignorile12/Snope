import { BOARDS, HOUSES } from './buildings'
import { layout } from './layout'
import type { Rail } from './park'
import { CHUNK, height, mountain } from './terrain'
import { wildAt } from './wild'

/** Roofs you can ride: the sides are snow like any other, the peak is a rail. */
export interface House { x: number; z: number; w: number }

const known = new WeakMap<House, { eave: number; top: number; half: number; front: number; back: number; pitch: number; peak: Rail; chimney: { x: number; z: number } | null }>()
/** Everything worth knowing about a roof: the height of the snow on it at its edges and its peak, and where it ends. */
export function roofOf(h: House) {
  const have = known.get(h)
  if (have) return have
  const { walls, pitch, overhang, snow, depth, chimney } = HOUSES[mountain.place]
  const d = h.w * depth
  const [half, reach] = [h.w / 2 + overhang, d / 2 + 0.6]
  const eave = height(h.x, h.z) + walls + BOARDS + snow
  const top = eave + h.w * pitch
  const made = {
    eave, top, half, front: h.z + reach, back: h.z - reach, pitch: (top - eave) / half,
    peak: { x: h.x, z: h.z + reach, dx: 0, long: reach * 2, y0: top, y1: top, kind: 'rail' } as Rail,
    chimney: chimney ? { x: h.x - h.w * 0.25, z: h.z - d * 0.2 } : null,
  }
  known.set(h, made)
  return made
}

/** Height of the snow on a roof, as if it went on for ever. */
export const slopeAt = (h: House, x: number) => roofOf(h).top - Math.abs(x - h.x) * roofOf(h).pitch
/** Is there roof here? */
export function covers(h: House, x: number, z: number) {
  const { half, front, back } = roofOf(h)
  return Math.abs(x - h.x) <= half && z <= front && z >= back
}

/** The house you are at, if any. */
export function houseNear(x: number, z: number): House | null {
  const at = (h: House) => Math.abs(h.x - x) < 9 && Math.abs(h.z - z) < 9
  return layout.houses.find(at) ?? wildAt(Math.floor(x / CHUNK), Math.floor(-z / CHUNK)).houses.find(at) ?? null
}
