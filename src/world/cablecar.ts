import { RAMP } from '../look/palettes'
import { HANG } from '../game/ascent'
import { box } from './buildings'
import { Facets } from './facets'

type P = [number, number, number]
/** The benches along the walls: how far from the middle, and how high the seat is. */
export const BENCH = { x: 0.98, y: 0.7 }

/** A long low arch, like a bread tin upside down. */
function arch(f: Facets, y: number, high: number, w: number, d: number, kind: number) {
  const n = 8
  const at = (i: number, z: number): P => [(-Math.cos((i / n) * Math.PI) * w) / 2, y + Math.sin((i / n) * Math.PI) ** 0.7 * high, (z * d) / 2]
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [at(i, 1), at(i + 1, 1), at(i + 1, -1), at(i, -1)]
    f.tri(a, b, c, kind)
    f.tri(a, c, e, kind)
    f.tri(a, [0, y, d / 2], b, kind)
    f.tri(e, c, [0, y, -d / 2], kind)
  }
}

/** A wheel facing sideways, with a hub. */
function wheel(f: Facets, x: number, y: number, z: number, r: number) {
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) {
    const at = (k: number): P => [x + s * 0.07, y + Math.sin((k / 8) * Math.PI * 2) * r, z + Math.cos((k / 8) * Math.PI * 2) * r]
    f.tri([x + s * 0.07, y, z], at(i), at(i + 1), RAMP.window)
  }
  box(f, [x, y, z], [0.24, r * 0.6, r * 0.6], RAMP.bark)
}

/** The cable car you ride in, hanging from the origin. Open at the back and the front:
    you see the rider, and the rider sees the valley. */
export function cableCar() {
  const f = new Facets()
  const put = (x: number, y: number, z: number, w: number, h: number, d: number, kind: number) => box(f, [x, y - HANG, z], [w, h, d], kind)

  // Floor: a dark frame, planks, and a step at the open end.
  put(0, 0.1, 0, 2.76, 0.28, 2.66, RAMP.bark)
  for (let i = -2; i <= 2; i++) put(i * 0.48, 0.25, 0, 0.42, 0.06, 2.5, RAMP.wood)
  put(0, 0.02, 1.45, 1.5, 0.12, 0.3, RAMP.wood)

  for (const s of [-1, 1]) {
    // Side wall: red, with a white line along it, and two windows above.
    put(s * 1.3, 0.66, 0, 0.14, 0.9, 2.5, RAMP.flagRed)
    put(s * 1.36, 0.74, 0, 0.1, 0.16, 2.52, RAMP.cap)
    put(s * 1.3, 1.14, 0, 0.2, 0.1, 2.56, RAMP.bark)
    put(s * 1.3, 2.36, 0, 0.18, 0.22, 2.56, RAMP.flagRed)
    put(s * 1.3, 1.72, 0, 0.1, 1.1, 0.1, RAMP.bark)
    for (const e of [-1, 1]) {
      put(s * 1.3, 1.36, e * 1.22, 0.18, 2.3, 0.18, RAMP.flagRed)
      // Rubber on the corners, for bumping into the station.
      put(s * 1.36, 0.3, e * 1.28, 0.16, 0.34, 0.16, RAMP.bark)
    }
    // A bench along the wall, and a strap to hold on to.
    put(s * BENCH.x, BENCH.y - 0.045, -0.1, 0.48, 0.09, 1.9, RAMP.wood)
    for (const e of [-0.85, 0.65]) put(s * 0.95, 0.42, e, 0.08, 0.34, 0.08, RAMP.bark)
    for (const e of [-0.6, 0.5]) {
      put(s * 0.82, 2.3, e, 0.05, 0.42, 0.05, RAMP.bark)
      put(s * 0.82, 2.06, e, 0.06, 0.08, 0.22, RAMP.window)
    }
    // Ski rack outside: a basket below, a bar above, one pair on each side.
    put(s * 1.52, 0.42, 0.45, 0.24, 0.2, 0.7, RAMP.bark)
    put(s * 1.48, 1.5, 0.45, 0.14, 0.08, 0.7, RAMP.bark)
    for (const [i, z] of [0.28, 0.48].entries()) {
      put(s * 1.53, 1.3, z, 0.07, 1.7, 0.13, s > 0 ? RAMP.flagBlue : RAMP.window)
      put(s * 1.5, 2.2, z, 0.07, 0.16, 0.1, i ? RAMP.cap : RAMP.bark)
    }
  }

  // The front, towards the valley: low enough to look over, with a rail and a lamp on each side.
  put(0, 0.5, -1.26, 2.6, 0.5, 0.12, RAMP.flagRed)
  put(0, 0.6, -1.21, 2.5, 0.12, 0.08, RAMP.cap)
  put(0, 0.98, -1.26, 2.5, 0.08, 0.08, RAMP.bark)
  for (const x of [-0.62, 0, 0.62]) put(x, 0.86, -1.26, 0.06, 0.24, 0.06, RAMP.bark)

  // Ceiling with a light, a curved roof, and the snow it has collected.
  put(0, 2.52, 0, 2.9, 0.14, 2.86, RAMP.bark)
  put(0, 2.42, 0, 0.7, 0.08, 0.34, RAMP.lamp)
  arch(f, 2.58 - HANG, 0.44, 2.96, 2.9, RAMP.flagRed)
  arch(f, 2.76 - HANG, 0.42, 2.5, 2.74, RAMP.cap)
  // Icicles, no two alike.
  for (const [x, h] of [[-1.28, 0.2], [-1.05, 0.34], [-0.86, 0.14], [0.78, 0.18], [1.02, 0.12], [1.24, 0.3]])
    f.tri([x - 0.07, 2.48 - HANG, 1.45], [x + 0.07, 2.48 - HANG, 1.45], [x, 2.48 - h - HANG, 1.45], RAMP.cap)
  // The cabin's number plate, above the way in: number seven.
  put(0, 2.6, 1.47, 0.78, 0.42, 0.08, RAMP.cap)
  put(0, 2.7, 1.52, 0.24, 0.07, 0.04, RAMP.bark)
  put(0.08, 2.58, 1.52, 0.08, 0.24, 0.04, RAMP.bark)

  // The hanger: a foot on the roof, two legs that meet, one arm, and the carriage running on the cable.
  put(0, 3.2, 0, 0.6, 0.16, 1.5, RAMP.bark)
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) put(0, 3.36 + i * 0.22, s * (0.6 - i * 0.12), 0.18, 0.26, 0.18, RAMP.bark)
  put(0, 4.8, 0, 0.2, 1.2, 0.22, RAMP.bark)
  put(0, 5.36, 0, 0.3, 0.2, 1.7, RAMP.flagRed)
  // Plates on both sides hold the wheels, which run on top of the cable.
  for (const s of [-1, 1]) put(s * 0.17, HANG + 0.04, 0, 0.06, 0.5, 1.66, RAMP.flagRed)
  for (const z of [-0.66, -0.22, 0.22, 0.66]) wheel(f, 0, 0.24, z, 0.17)
  return f.build()
}

/** The cable itself, running both ways out of sight. It hangs from the origin too, but doesn't swing. */
export function cable() {
  const f = new Facets()
  box(f, [0, 0.02, 0], [0.12, 0.12, 320], RAMP.bark)
  return f.build()
}
