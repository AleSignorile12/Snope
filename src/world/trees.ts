import type * as THREE from 'three'
import { RAMP } from '../look/palettes'
import type { PlaceId } from '../look/places'
import { Facets } from './facets'

const { foliage, cap: snow, bark } = RAMP

/** Tall, narrow, slightly ragged. */
function spruce() {
  const f = new Facets()
  f.post(-1, 1.6, 0.22, 0.18, bark)
  const tiers = 5
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1)
    const r = 2.1 * (1 - t) + 0.6 * t
    const y = 1 + i * 1.75
    f.skirt(y, 3.1 - t * 0.5, r, 5, foliage, 0.32, i * 0.9)
    f.skirt(y + 1.15, 2.05 - t * 0.5, r * 0.66, 4, snow, 0.5, i * 1.7 + 0.4)
  }
  return f.build()
}

/** Broad and heavy with snow. */
function fir() {
  const f = new Facets()
  f.post(-1, 1, 0.3, 0.26, bark)
  const tiers = 3
  for (let i = 0; i < tiers; i++) {
    const r = 2.7 - i * 0.7
    const y = 0.5 + i * 1.6
    f.skirt(y, 3, r, 7, foliage, 0.24, i * 0.7)
    f.skirt(y + 0.75, 2.4, r * 0.8, 5, snow, 0.42, i * 1.3 + 0.2)
  }
  return f.build()
}

/** Leaning trunk with separate clumps, so the skyline isn't all triangles. */
function pine() {
  const f = new Facets()
  f.post(-1, 7.6, 0.2, 0.1, bark, 0, 0.4)
  const clumps: [number, number, number, number][] = [
    [-1.1, 4.3, 0.2, 1.5],
    [1.7, 5.5, -0.2, 1.6],
    [-0.3, 6.6, 0.1, 1.7],
    [0.9, 7.8, 0, 1.3],
  ]
  clumps.forEach(([x, y, z, r], i) => {
    f.skirt(y, 1.3, r, 4, foliage, 0.25, i, x, z)
    f.skirt(y + 0.45, 1, r * 0.75, 4, snow, 0.4, i * 1.9, x, z)
  })
  return f.build()
}

/** White trunk, dark bare twigs. Nothing but snow on it in winter. */
function birch(lean: number) {
  const f = new Facets()
  f.post(-1, 8.4, 0.2, 0.07, snow, 0, lean)
  for (let i = 0; i < 9; i++) {
    const y = 2.6 + i * 0.62
    const s = i % 2 ? 1 : -1
    const x = (lean * (y + 1)) / 9.4
    const reach = 1.9 - i * 0.13
    const z = ((i * 7) % 5) * 0.28 - 0.55
    f.tri([x, y, 0], [x + s * reach, y + 1.5, z], [x, y + 0.24, 0], foliage)
    f.tri([x + s * reach * 0.5, y + 0.75, z / 2], [x + s * reach * 0.72, y + 1.9, -z], [x + s * reach * 0.62, y + 0.9, z / 2], foliage)
  }
  return f.build()
}

/** Decades of wind from one side: a leaning trunk and flat crowns streaming away from it. */
function bent(size: number) {
  const f = new Facets()
  f.post(-1, 2.6 * size, 0.3, 0.2, bark, 0, 0.7)
  f.post(2.5 * size, 4.6 * size, 0.2, 0.1, bark, 0.7, 2)
  const crowns: [number, number, number][] = [[1.6, 2.9, 1.7], [2.6, 3.9, 2], [3.6, 4.8, 1.6]]
  crowns.forEach(([x, y, r], i) => {
    f.skirt(y * size, 0.85, r, 6, foliage, 0.3, i, x, i % 2 ? 0.4 : -0.3)
    if (i === 2) f.skirt(y * size + 0.4, 0.6, r * 0.7, 5, snow, 0.4, i * 1.9, x, 0)
  })
  return f.build()
}

/** Three trees for each place: the common one, a second, a rare one. */
export function treesOf(place: PlaceId): THREE.BufferGeometry[] {
  if (place === 'japan') return [birch(0.5), birch(-0.7), fir()]
  if (place === 'norway') return [spruce(), birch(0.4), spruce()]
  if (place === 'patagonia') return [bent(1), bent(1.35), bent(0.7)]
  return [spruce(), fir(), pine()]
}

/** A tree too far away to have branches. */
export function farTree() {
  const f = new Facets()
  f.skirt(0.6, 8, 2.3, 3, foliage, 0, 0)
  f.skirt(3.6, 5.2, 1.5, 3, snow, 0.3, 1)
  return f.build()
}
