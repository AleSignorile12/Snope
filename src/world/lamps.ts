import * as THREE from 'three'
import type { PlaceId } from '../look/places'
import { HOUSES } from './buildings'
import type { DetailKind } from './details'
import { layout } from './layout'
import { LAMPS, worldUniforms } from './materials'
import { CHUNK } from './terrain'
import { wildAt } from './wild'

/** Warm light on the snow: x, z, and how far it reaches sideways and downhill. */
type Pool = [x: number, z: number, wide: number, deep: number]
/** Metres over which a light far away comes on, so none ever pops up. */
const [SEEN, FADE] = [170, 45]

/** In front of a house's windows. */
const porch = (place: PlaceId, x: number, z: number, w: number): Pool => [x, z + (w * HOUSES[place].depth) / 2 + 2, w * 0.72, 6]
/** What the places to find light up around them. */
const FINDS: Record<string, (place: PlaceId, x: number, z: number) => Pool[]> = {
  chapel: (p, x, z) => [porch(p, x, z, 6)],
  station: (p, x, z) => [porch(p, x, z, 12)],
  spring: (_, x, z) => [porch('japan', x + 11, z - 2, 6)],
  camp: (_, x, z) => [[x + 2.6, z + 2.6, 4, 3.4], [x, z + 2, 2.4, 2]],
  lanterns: (_, x, z) => [7, 2, -3, -8].flatMap((dz) => [-1, 1].map((s): Pool => [x + s * 3, z + dz, 2.3, 2.3])),
}
/** And the small things beside the runs. */
const GLOWS: Partial<Record<DetailKind, [wide: number, deep: number]>> = { lantern: [2.3, 2.3], tent: [2.2, 2.2], ramen: [6.4, 5] }
let of: typeof layout | null = null
let fixed: Pool[] = []

/** What worn lights throw on the snow: metres at the rider's feet, and how high up it is all gone. */
const [WORN, GONE] = [2.3, 3]

/** By night: the nearest lights ahead of the camera, for the snow to show. way: 1 looking down the mountain, -1 looking up. */
export function lightUp(place: PlaceId, eye: THREE.Vector3, way: 1 | -1, worn: { x: number; z: number; high: number } | null) {
  if (of !== layout) {
    of = layout
    fixed = [...layout.houses.map((h) => porch(place, h.x, h.z, h.w)), ...layout.finds.flatMap((f) => FINDS[f.kind]?.(place, f.x, f.z) ?? []),
      ...layout.details.flatMap(({ kind, x, z, turn }): Pool[] => { const g = GLOWS[kind]; return g ? [[x + Math.sin(turn) * g[1] * 0.7, z + Math.cos(turn) * g[1] * 0.7, ...g]] : [] })]
  }
  const near: [Pool, number][] = []
  const add = (p: Pool) => {
    const d = Math.hypot(p[0] - eye.x, p[1] - eye.z)
    if (d < SEEN && (p[1] - eye.z) * way < 12) near.push([p, d])
  }
  fixed.forEach(add)
  const [cx, cz] = [Math.floor(eye.x / CHUNK), Math.floor(-eye.z / CHUNK)]
  for (let i = -1; i <= 1; i++) for (const j of [0, way]) wildAt(cx + i, cz + j).houses.forEach((h) => add(porch(place, h.x, h.z, h.w)))
  near.sort((a, b) => a[1] - b[1])
  // The last ones grow from nothing, whether it is distance or the number of them that ends the list.
  const end = Math.min(SEEN, near[LAMPS]?.[1] ?? SEEN)
  const own = worn ? WORN * Math.max(0, 1 - worn.high / GONE) : 0
  worldUniforms.uLamps.value.forEach((v, i) => {
    if (i === LAMPS) return v.set(worn?.x ?? 0, worn?.z ?? 0, own, own)
    const one = near[i]
    if (!one) return v.set(0, 0, 0, 0)
    const [[x, z, wide, deep], d] = one
    const k = Math.min(1, Math.max(0, (end - d) / FADE))
    return v.set(x, z, wide * k, deep * k)
  })
}
