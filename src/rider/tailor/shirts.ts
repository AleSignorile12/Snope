import type { Build } from '../builds'
import { arc, ball, box, hollow, padded, tube, type Piece, type Slot, type Weave } from '../cloth'

/** What is under the jacket, or on its own. */
interface Cut { arms: 'none' | 'short' | 'long'; sleeves?: 'shirt2'; weave?: Weave; collar?: Slot; roll?: true; tucked?: true }
export const SHIRTS: Record<string, Cut> = {
  long: { arms: 'long' },
  tee: { arms: 'short' },
  raglan: { arms: 'long', sleeves: 'shirt2' },
  sailor: { arms: 'long', weave: 'stripes' },
  flannel: { arms: 'long', weave: 'tartan', collar: 'shirt' },
  polo: { arms: 'short', collar: 'shirt2' },
  band: { arms: 'short' },
  football: { arms: 'short', sleeves: 'shirt2' },
  roll: { arms: 'long', roll: true },
  tux: { arms: 'long', collar: 'white', tucked: true },
  tank: { arms: 'none' },
  thermal: { arms: 'long', weave: 'checks' },
}
/** Sleeves in the second colour start at the neck, like on a baseball shirt. */
const slotOf = (c: Cut): Slot => c.sleeves ?? 'shirt'
export const shirtDepth = (b: Build) => b.chest[1] * 0.92

export function shirt(p: Piece, { rise, chest, hem }: Build, item: string) {
  const c = SHIRTS[item]
  const wide = chest[0] / chest[1]
  const [top, low] = [chest[1] * 0.92, hem[1] * 0.93]
  p.add(padded([[0, low], [rise * 0.3, low], [rise * 0.75, top], [rise + 0.01, top * 0.84], [rise + 0.07, 0.1]]), 'shirt', [0, 0, 0], [wide, 1, 1])
  // From the neck out over the shoulders, so the sleeves grow out of the shirt.
  if (c.arms !== 'none') for (const s of [-1, 1]) p.add(ball, slotOf(c), [s * 0.145, rise - 0.012, -0.022], [0.15, 0.082, top * 0.6], [0, 0, s * -0.24])
  const z = -top * 1.01
  if (c.collar) p.add(tube(0.15, 0.125, 0.06, 10, 0.4), c.collar, [0, rise + 0.08, -0.03])
  else if (!c.roll) p.add(tube(0.115, 0.125, 0.03), c.sleeves ?? (item === 'tank' ? 'shirt' : 'shirt2'), [0, rise + 0.065, -0.03])
  /** A pocket on the chest: only an outline and a hem. */
  const pocket = (s: number) => p.add(box, 'shirt', [s * 0.105, rise * 0.66, z * 0.955], [0.08, 0.08, 0.024], [0, s * -0.34, 0], 6)
  if (item === 'tee') pocket(1)
  if (item === 'flannel') for (const s of [-1, 1]) pocket(s).add(box, 'white', [s * 0.108, rise * 0.72, z * 0.99], [0.02, 0.02, 0.02])
  // Three buttons at the neck.
  if (item === 'long' || item === 'thermal') { p.add(box, 'shirt2', [0, rise * 0.83, z * 0.95], [0.034, 0.14, 0.026], [0.22, 0, 0]); for (const y of [0.74, 0.83, 0.92]) p.add(box, 'white', [0, rise * y, z * (1.06 - (y - 0.74) * 0.6)], [0.017, 0.017, 0.017]) }
  if (item === 'raglan' || item === 'sailor') p.add(box, 'shirt2', [0.1, rise * 0.66, z * 0.97], [0.045, 0.045, 0.022], [0, -0.34, Math.PI / 4])
  // The label that itches, on the outside.
  if (item !== 'roll') p.add(box, item === 'tux' ? 'white' : 'shirt2', [0, rise * 0.9, top * 0.93], [0.04, 0.022, 0.024])
  if (item === 'flannel' || item === 'polo') for (const y of [0.4, 0.6, 0.8]) p.add(ball, item === 'polo' ? 'shirt2' : 'white', [0, rise * y, z * (y > 0.7 ? 0.95 : 1)], [0.014, 0.014, 0.014])
  if (item === 'band') {
    // Lightning, for a band nobody else has heard of.
    p.add(ball, 'shirt2', [0, rise * 0.6, z * 0.86], [0.12, 0.1, 0.035]).add(box, 'shirt', [0.018, rise * 0.68, z * 1.03], [0.03, 0.09, 0.03], [0, 0, -0.45]).add(box, 'shirt', [-0.012, rise * 0.53, z * 1.03], [0.03, 0.09, 0.03], [0, 0, -0.45]).add(box, 'shirt', [0, rise * 0.605, z * 1.03], [0.07, 0.024, 0.03])
  }
  if (item === 'football') for (const s of [-1, 1]) {
    // Number 7, in front and behind.
    p.add(box, 'shirt2', [0, rise * 0.72, s * top * 0.98], [0.13, 0.03, 0.03]).add(box, 'shirt2', [s * 0.022, rise * 0.55, s * top * 0.99], [0.035, 0.16, 0.03], [0, 0, s * -0.32])
  }
  if (item === 'tux') {
    p.add(arc([[0.01, low * 1.03], [rise * 0.75, top * 1.03], [rise * 0.98, top * 0.9]], 0, 0.7), 'white', [0, 0, 0], [wide, 1, 1])
    for (const s of [-1, 1]) p.add(ball, 'dark', [s * 0.045, rise + 0.035, -top * 0.9], [0.05, 0.035, 0.025], [0, 0, s * 0.2])
    for (const y of [0.3, 0.5, 0.7]) p.add(ball, 'dark', [0, rise * y, z * 1.05], [0.014, 0.014, 0.014])
  }
}
/** Shows above any jacket. */
export const rollNeck = (p: Piece, { rise }: Build, item: string) => { if (SHIRTS[item].roll) p.add(tube(0.105, 0.12, 0.13), 'shirt', [0, rise + 0.12, -0.04]) }

export function shirtSleeve(upper: Piece, lower: Piece, { sleeve: [a, b] }: Build, item: string) {
  const c = SHIRTS[item]
  const slot = slotOf(c)
  const [u, l] = [a * 0.86, b * 0.92]
  if (c.arms === 'long') {
    // The same part as the body: no line round the shoulder.
    upper.add(padded([[-0.58, u * 0.6], [-0.42, u * 0.86], [0, u * 0.95], [0.45, u * 0.96], [0.62, l * 0.7]], 0, 0, 10), slot, [0, 0, 0], [1, 1, 1], [0, 0, 0], 0)
    lower.add(padded([[-0.62, l * 0.7], [-0.45, l * 1.02], [0.42, l * 0.88]], 0, 0, 9), slot).add(tube(l * 0.92, l * 0.94, 0.14, 9), 'shirt2', [0, 0.36, 0])
    return
  }
  // Bare arms.
  // In a sleeve the arm starts where you can see it.
  upper.add(padded([...(c.arms === 'none' ? [[-0.6, u * 0.5], [-0.42, u * 0.84]] : [[-0.25, u * 0.5], [-0.15, u * 0.74]]) as [number, number][], [0.1, u * 0.74], [0.5, l * 0.74], [0.6, l * 0.5]], 0, 0, 9), 'skin')
  lower.add(padded([[-0.6, l * 0.5], [-0.45, l * 0.76], [-0.1, l * 0.84], [0.5, l * 0.62]], 0, 0, 9), 'skin')
  if (c.arms !== 'short') return
  // Falls straight from the shoulder and ends wide, with room round the arm.
  const [out, inner] = hollow([[0.2, u * 1.2], [0, u * 1.06], [-0.42, u * 0.86], [-0.58, u * 0.6]].reverse() as [number, number][])
  upper.add(out, slot, [0, 0, 0], [1, 1, 1], [0, 0, 0], 0).add(inner, 'dark').add(tube(u * 1.2, u * 1.23, 0.05, 12), item === 'tee' || item === 'band' ? slot : 'shirt2', [0, 0.19, 0])
}
