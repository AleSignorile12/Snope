import { ball, tube, type Piece } from '../cloth'
import { jawline, skull } from './forms'
import type { At } from './head'

/** How a beard grows. edge: how high it comes, going round from the chin (0) to the ears (about 1.4). out: how thick. long: how far it hangs off the chin, in heads, and tip: how much of its width is left down there. */
interface Growth { edge: (k: number) => number; out: number; long?: number; tip?: number; lip?: 'thin' | 'full' | 'curled' | 'long' }
const NONE = -1
const line = (points: [k: number, y: number][]) => (k: number) => {
  if (k > points[points.length - 1][0]) return NONE
  const i = Math.max(1, points.findIndex(([at]) => at >= k))
  const [[a, y0], [b, y1]] = [points[i - 1], points[i]]
  return y0 + (y1 - y0) * Math.max(0, Math.min(1, (k - a) / (b - a)))
}
/** Under the mouth, up past its corners, then along the cheek to the hair. */
const CHEEK = line([[0, -0.74], [0.2, -0.72], [0.36, -0.5], [0.75, -0.46], [1.2, -0.12], [1.42, 0.12]])
const JAW = line([[0, -0.8], [0.5, -0.76], [1, -0.56], [1.26, 0], [1.4, 0.12]])
const CHIN = line([[0, -0.72], [0.2, -0.7], [0.34, -0.5], [0.46, -0.62]])
export const BEARDS: Record<string, Growth> = {
  stubble: { edge: CHEEK, out: 1.015 },
  trimmed: { edge: CHEEK, out: 1.12, long: 0.2, tip: 0.9, lip: 'full' },
  full: { edge: CHEEK, out: 1.13, long: 0.42, tip: 0.8, lip: 'full' },
  wizard: { edge: CHEEK, out: 1.13, long: 1.35, tip: 0.3, lip: 'long' },
  braided: { edge: CHEEK, out: 1.12, long: 0.34, tip: 0.6, lip: 'long' },
  goatee: { edge: CHIN, out: 1.09, long: 0.3, tip: 0.6, lip: 'thin' },
  moustache: { edge: () => NONE, out: 1, lip: 'full' },
  handlebar: { edge: () => NONE, out: 1, lip: 'curled' },
  horseshoe: { edge: () => NONE, out: 1, lip: 'long' },
  chops: { edge: (k) => (k < 0.62 ? NONE : line([[0.62, -0.5], [1.2, -0.12], [1.42, 0.12]])(k)), out: 1.12 },
  strap: { edge: JAW, out: 1.05 },
}

/** What grows on the chin, the cheeks and over the lip. The mouth stays free. */
export function beard(p: Piece, r: number, item: string, at: At) {
  const b = BEARDS[item]
  if (!b) return
  const { long = 0, tip = 1 } = b
  if (b.edge(0.9) > NONE || b.edge(0) > NONE) {
    const g = skull(r, b.out, (a) => b.edge(Math.min(a, Math.PI * 2 - a)))
    const rise = 1 + (b.out - 1) / 2
    const pos = g.getAttribute('position')
    // Pulled down off the chin, forward a little, and narrower on the way.
    for (let i = 0; i < pos.count; i++) {
      const [x, y, z] = [pos.getX(i) / r, pos.getY(i) / r, pos.getZ(i) / r]
      // The edge under the mouth stays where it is, or there would be a hole.
      const round = Math.abs(Math.atan2(x, -z))
      const top = b.edge(round) * (y < 0 ? jawline(round) : 0.94) * rise
      const down = Math.min(Math.max(0, (-0.5 - y) / 0.55) ** 1.5, Math.max(0, (top - y) / 0.2), 1) * Math.max(0, Math.min(1, 0.3 - z))
      pos.setXYZ(i, x * (1 - (1 - tip) * down) * r, (y - long * down) * r, (z - 0.16 * down * Math.min(1, long * 2)) * r)
    }
    p.add(g, 'hair')
    // Loose ends along the bottom, no two alike.
    if (long > 0.2) for (const [i, x] of [-0.32, -0.16, 0, 0.16, 0.32].entries()) {
      const mid = 1 - Math.abs(x) * 1.6
      p.add(tube(r * 0.13, 0, r * (0.3 + (i % 2) * 0.1), 5), 'hair', at(x * (0.5 + tip * 0.7), -1.06 - long * mid * 0.86, -0.62 - 0.12 * mid), [1, 1, 1], [-0.12, 0, x * -0.5])
    }
  }
  for (const s of [-1, 1]) {
    const lip = (x: number, y: number, z: number, wide: number, high: number, tilt: number) => p.add(ball, 'hair', at(s * x, y, z), at(wide, high, 0.09), [0, s * -0.45, s * tilt])
    if (b.lip === 'thin') lip(0.14, -0.47, -0.86, 0.17, 0.045, -0.16)
    if (b.lip && b.lip !== 'thin') { lip(0.13, -0.45, -0.9, 0.17, 0.085, -0.2); lip(0.3, -0.5, -0.82, 0.14, 0.07, -0.5) }
    if (b.lip === 'curled') p.add(tube(0, r * 0.06, r * 0.26, 6), 'hair', at(s * 0.47, -0.43, -0.78), [1, 1, 1], [0, 0, s * -0.55]).add(ball, 'hair', at(s * 0.41, -0.53, -0.79), at(0.09, 0.07, 0.07))
    if (b.lip === 'long') p.add(ball, 'hair', at(s * 0.34, -0.72, -0.8), at(0.075, 0.24, 0.08), [0.1, 0, s * 0.06])
  }
  if (item === 'braided') {
    for (let i = 0; i < 4; i++) p.add(ball, 'hair', at(i % 2 ? 0.045 : -0.045, -1.42 - i * 0.17, -0.82 - i * 0.02), at(0.16 - i * 0.015, 0.13, 0.13))
    p.add(tube(r * 0.13, r * 0.13, r * 0.1, 8), 'metal', at(0, -2.06, -0.9)).add(tube(r * 0.1, 0, r * 0.2, 6), 'hair', at(0, -2.2, -0.9))
  }
}
