import { RAMP } from '../look/palettes'
import type { PlaceId } from '../look/places'
import { box, house, shrine } from './buildings'
import { Facets } from './facets'
import { buildFind } from './finds'
import { layout, type Layout } from './layout'
import { wildAt } from './wild'
import { CHUNK, height, mountain, onLake, pathX, surface } from './terrain'

type P = [number, number, number]

export const GATE_HALF = 2.6
export const RAMP_LENGTH = 6
export const RAMP_RISE = 1.35
export const RAMP_HALF = 2.4

/** Extra height from a jump ramp. */
export function rampAt(x: number, z: number): number {
  for (const list of [layout.ramps, wildAt(Math.floor(x / CHUNK), Math.floor(-z / CHUNK)).ramps]) for (const r of list) {
    const k = (r.z - z) / RAMP_LENGTH
    if (k >= 0 && k <= 1 && Math.abs(x - r.x) < RAMP_HALF) return RAMP_RISE * k * k
  }
  return 0
}
export const groundAt = (x: number, z: number) => surface(x, z) + rampAt(x, z)

function gate(f: Facets, g: Layout['gates'][number]) {
  for (const side of [-1, 1]) {
    const x = g.x + side * GATE_HALF
    const y = height(x, g.z)
    box(f, [x, y + 0.75, g.z], [0.1, 1.9, 0.1], RAMP.bark)
    box(f, [x + side * 0.42, y + 1.42, g.z], [0.8, 0.6, 0.05], g.blue ? RAMP.flagBlue : RAMP.flagRed)
  }
}

function jump(f: Facets, x: number, z: number) {
  const steps = 5
  const at = (side: number, k: number, top: boolean): P => {
    const px = x + side * RAMP_HALF
    const pz = z - k * RAMP_LENGTH
    return [px, height(px, pz) + (top ? RAMP_RISE * k * k + 0.03 : -0.3), pz]
  }
  for (let i = 0; i < steps; i++) {
    const a = i / steps
    const b = (i + 1) / steps
    // The last strip is blue, so the edge of the jump is easy to see coming.
    const kind = i === steps - 1 ? RAMP.flagBlue : RAMP.cap
    f.tri(at(-1, a, true), at(1, a, true), at(1, b, true), kind)
    f.tri(at(-1, a, true), at(1, b, true), at(-1, b, true), kind)
    for (const s of [-1, 1]) {
      f.tri(at(s, a, false), at(s, b, false), at(s, b, true), RAMP.snow)
      f.tri(at(s, a, false), at(s, b, true), at(s, a, true), RAMP.snow)
    }
  }
}

/** A signpost where a side run leaves the main one: an arrow pointing the way. */
function signpost(f: Facets, z: number, way: number, kind: number) {
  const x = pathX(z) + way * 7
  const y = height(x, z)
  box(f, [x, y + 1.4, z], [0.18, 3.4, 0.18], RAMP.bark)
  box(f, [x + way * 0.3, y + 2.6, z + 0.12], [2, 0.8, 0.1], kind)
  const tip = x + way * 2.1
  const base = x + way * 1.3
  const a: P = [base, y + 3.3, z + 0.12]
  const b: P = [base, y + 1.9, z + 0.12]
  f.tri(a, b, [tip, y + 2.6, z + 0.12], kind)
}

/** Everything built that stands on one square of ground. Null when there is nothing. */
export function buildProps(place: PlaceId, cx: number, cz: number) {
  const f = new Facets()
  let any = false
  const each = <T extends { x: number; z: number }>(list: T[], draw: (t: T) => void) => {
    for (const p of list)
      if (Math.floor(p.x / CHUNK) === cx && Math.floor(-p.z / CHUNK) === cz) {
        draw(p)
        any = true
      }
  }
  each(layout.gates, (g) => gate(f, g))
  each(layout.ramps, (r) => jump(f, r.x, r.z))
  const wild = wildAt(cx, cz)
  each(wild.ramps, (r) => jump(f, r.x, r.z))
  each([...layout.houses, ...wild.houses], (h) => house(f, place, h.x, h.z, h.w))
  each(layout.finds, (d) => buildFind(f, d, place))
  each(mountain.runs.map(([from, , out], i) => ({ x: pathX(-from - 30), z: -from - 30, way: Math.sign(out), i })), (s) =>
    signpost(f, s.z, s.way, s.i % 2 ? RAMP.flagRed : RAMP.flagBlue))
  each(layout.towers, (t) => {
    const foot = height(t.x, t.z)
    box(f, [t.x, (foot + t.y) / 2 - 0.5, t.z], [0.7, t.y - foot + 1, 0.7], RAMP.bark)
    box(f, [t.x, t.y + 0.1, t.z], [6.4, 0.45, 0.6], RAMP.bark)
  })
  if (place === 'japan')
    each([250, 610, 1230, 1890, 2130, 2790, 3000].map((d) => ({ x: pathX(-d), z: -d })).filter((p) => !onLake(p.x, p.z, 2.4)), (p) => shrine(f, p.z))
  return any ? f.build() : null
}
