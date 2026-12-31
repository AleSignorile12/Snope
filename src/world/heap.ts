import type { Object3D } from 'three'
import { RAMP } from '../look/palettes'
import type { Pose } from '../rider/pose'
import { Facets } from './facets'
import { seeded } from './random'

type P = [number, number, number]

/** Snow piled on someone lying in it: a low, uneven dome. */
export function heap() {
  const f = new Facets()
  const rand = seeded(5)
  const [rings, sides] = [3, 9]
  const spots = Array.from({ length: rings + 1 }, (_, r) => Array.from({ length: sides }, (_, i): P => {
    const a = (i / sides) * Math.PI * 2
    const k = r / rings
    const wide = Math.sin((k * Math.PI) / 2) * (0.85 + rand() * 0.3)
    return [Math.cos(a) * wide, Math.cos((k * Math.PI) / 2) * (r ? 0.8 + rand() * 0.4 : 1) - (r === rings ? 0.25 : 0), Math.sin(a) * wide]
  }))
  for (let r = 0; r < rings; r++) for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides
    const [a, b, c, d] = [spots[r][i], spots[r][j], spots[r + 1][j], spots[r + 1][i]]
    f.tri(a, b, c, RAMP.cap)
    f.tri(a, c, d, RAMP.cap)
  }
  return f.build()
}

/** How much snow is on them, 1 to 0. Each scoop makes it jump. */
export function pile(heap: Object3D, { buried = 0, dug = 9 }: Pose) {
  heap.visible = buried > 0.02
  const jump = 1 + 0.25 * Math.max(0, 1 - dug / 0.18)
  if (heap.visible) heap.scale.set((0.6 + 0.75 * buried) * jump, 0.74 * buried * jump, (0.5 + 0.55 * buried) * jump)
}
