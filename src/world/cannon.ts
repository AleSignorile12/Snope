import { RAMP } from '../look/palettes'
import { BARREL } from '../game/ascent'
import { box } from './buildings'
import { Facets } from './facets'

type P = [number, number, number]

/** A tube along y, open at both ends. */
function tube(f: Facets, y0: number, y1: number, r0: number, r1: number, kind: number, sides = 12) {
  const at = (i: number, y: number, r: number): P => [Math.cos((i / sides) * Math.PI * 2) * r, y, Math.sin((i / sides) * Math.PI * 2) * r]
  for (let i = 0; i < sides; i++) {
    const [a, b, c, d] = [at(i, y0, r0), at(i + 1, y0, r0), at(i + 1, y1, r1), at(i, y1, r1)]
    f.tri(a, c, b, kind)
    if (r1) f.tri(a, d, c, kind)
  }
}

export function carriage() {
  const f = new Facets()
  const { pivot } = BARREL
  box(f, [0, 0.35, -0.5], [2.9, 0.4, 2.6], RAMP.wood)
  for (const s of [-1, 1]) {
    box(f, [s * 1.36, pivot * 0.62, 0], [0.26, pivot * 1.1, 0.9], RAMP.wood)
    // Wheels: ten sides, with a hub.
    const [r, high] = [1.05, 0.95]
    for (let i = 0; i < 10; i++) {
      const at = (n: number, x: number): P => [x, high + Math.sin((n / 10) * Math.PI * 2) * r, Math.cos((n / 10) * Math.PI * 2) * r]
      const [a, b] = [s * 1.54, s * 1.8]
      f.tri([b, high, 0], at(i, b), at(i + 1, b), RAMP.wood)
      f.tri(at(i, a), at(i + 1, a), at(i + 1, b), RAMP.bark)
      f.tri(at(i, a), at(i + 1, b), at(i, b), RAMP.bark)
    }
    box(f, [s * 1.86, high, 0], [0.12, 0.42, 0.42], RAMP.window)
  }
  return f.build()
}

/** Along y, turning about its middle. It flares like an old trumpet, so the longest skis go in. */
export function barrel() {
  const f = new Facets()
  const { long, mouth } = BARREL
  tube(f, -1.3, -1.05, 0.55, 0.95, RAMP.flagBlue)
  tube(f, -1.3, -1.3, 0.55, 0, RAMP.flagBlue)
  box(f, [0, -1.45, 0], [0.42, 0.42, 0.42], RAMP.window)
  tube(f, -1.05, 0.7, 0.95, 1.08, RAMP.flagBlue)
  tube(f, -0.75, -0.45, 1.06, 1.07, RAMP.window)
  tube(f, 0.7, long - 0.3, 1.08, mouth, RAMP.flagBlue)
  tube(f, long - 0.42, long, mouth + 0.06, mouth + 0.14, RAMP.window)
  tube(f, long, long, mouth + 0.14, mouth - 0.06, RAMP.window)
  // The hole: a shaded wall, then too dark to see how deep it goes. Flat, so nothing in the barrel can show.
  const [y, sides] = [long - 0.16, 12]
  const away: [P, P, P] = [[0, -1, 0], [0, -1, 0], [0, -1, 0]]
  const at = (i: number, r: number): P => [Math.cos((i / sides) * Math.PI * 2) * r, y, Math.sin((i / sides) * Math.PI * 2) * r]
  for (let i = 0; i < sides; i++) {
    f.tri(at(i, mouth), at(i, mouth * 0.72), at(i + 1, mouth * 0.72), RAMP.flagBlue, away)
    f.tri(at(i, mouth), at(i + 1, mouth * 0.72), at(i + 1, mouth), RAMP.flagBlue, away)
    f.tri(at(i, mouth * 0.72), [0, y, 0], at(i + 1, mouth * 0.72), RAMP.bark, away)
  }
  return f.build()
}
