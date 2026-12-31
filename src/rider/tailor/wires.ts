import type { Build } from '../builds'
import { ball, box, type P3, type Piece } from '../cloth'
import { cable, surface } from './extras'
import type { At } from './head'

/** Wired earbuds: only what sits in the ears. The two cords are drawn anew every frame (drape.ts), so the head can turn. */
export function plugs(p: Piece, at: At) {
  for (const s of [-1, 1]) p.add(ball, 'ears', at(s * 1.08, -0.22, -0.04), at(0.18, 0.2, 0.2)).add(box, 'ears', at(s * 1.1, -0.4, -0.06), at(0.09, 0.3, 0.1))
}
/** Where a cord leaves an ear, in head sizes. */
export const PLUG: P3 = [1.1, -0.52, -0.06]
/** Where the cords meet, and where each one goes over the collar. */
export const knot = (b: Build, deep: number): P3 => surface(b, deep)(0, b.rise * 0.52, 1.1)
export const collar = (b: Build, deep: number, side: number): P3 => surface(b, deep)(side * 0.5, b.rise * 0.86, 1.1)

/** One cord from there, round the waist to a small player, clipped where it shows from behind. */
export function player(p: Piece, b: Build, deep: number, back: number) {
  const [on, behind] = [surface(b, deep), surface(b, back)]
  const meet = knot(b, deep)
  p.add(ball, 'ears2', meet, [0.022, 0.032, 0.02]).add(cable([meet, on(0.12, b.rise * 0.34, 1.09), on(0.6, 0.1, 1.12), behind(1.2, 0.1, 1.14), behind(1.75, 0.13, 1.12)]), 'ears')
  const [x, y, z] = behind(1.75, 0.09, 1.16)
  p.add(box, 'ears2', [x, y, z], [0.04, 0.13, 0.095], [0, -0.18, 0]).add(box, 'white', [x + 0.014, y + 0.03, z], [0.024, 0.045, 0.065], [0, -0.18, 0])
}
