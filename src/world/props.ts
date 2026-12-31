import { RAMP } from '../look/palettes'
import { buildSign, signs } from './signs'
import type { PlaceId } from '../look/places'
import { box, house, shrine } from './buildings'
import { Facets } from './facets'
import { buildDetail } from './details'
import { buildFind } from './finds'
import { layout, type Layout } from './layout'
import { buildJump, buildRail, jumpAt, leadAt } from './park'
import { wildAt } from './wild'
import { CHUNK, down, height, onLake, pathX, surface } from './terrain'

export const GATE_HALF = 2.6
/** Extra height from jumps, and from the snow leading up to rails. */
export function rampAt(x: number, z: number): number {
  let y = 0
  for (const j of layout.ramps) y = Math.max(y, jumpAt(j, x, z))
  for (const j of wildAt(Math.floor(x / CHUNK), Math.floor(-z / CHUNK)).ramps) y = Math.max(y, jumpAt(j, x, z))
  for (const r of layout.rails) y = Math.max(y, leadAt(r, x, z))
  return y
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
  each(layout.ramps, (r) => buildJump(f, r))
  each(layout.rails, (r) => buildRail(f, r))
  const wild = wildAt(cx, cz)
  each(wild.ramps, (r) => buildJump(f, r))
  each([...layout.houses, ...wild.houses], (h) => house(f, place, h.x, h.z, h.w))
  each(layout.details, (d) => buildDetail(f, d))
  each(layout.finds, (d) => buildFind(f, d, place))
  each(signs(), (s) => buildSign(f, s))
  each(layout.towers, (t) => {
    const foot = height(t.x, t.z)
    box(f, [t.x, (foot + t.y) / 2 - 0.5, t.z], [0.7, t.y - foot + 1, 0.7], RAMP.bark)
    box(f, [t.x, t.y + 0.1, t.z], [6.4, 0.45, 0.6], RAMP.bark)
  })
  if (place === 'japan')
    each([250, 610, 1230, 1890, 2130, 2790, 3000].map((d) => -down(d)).map((z) => ({ x: pathX(z), z })).filter((p) => !onLake(p.x, p.z, 2.4)), (p) => shrine(f, p.z))
  return any ? f.build() : null
}
