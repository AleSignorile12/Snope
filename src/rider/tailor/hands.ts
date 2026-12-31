import type { Build } from '../builds'
import { ball, box, tube, type Piece, type P3 } from '../cloth'

/** A hand on the end of an arm, at the wrist. y runs along the arm to the fingers, the thumb is towards minus z (up a ski pole),
    and the palm faces inwards. side: -1 left, 1 right. */
export function glove(p: Piece, { glove: g }: Build, item: string, side: number) {
  // Everything counted in glove sizes; x is towards the palm.
  const at = (x: number, y: number, z: number): P3 => [-side * x * g, y * g, z * g]
  const size = (x: number, y: number, z: number): P3 => [x * g, y * g, z * g]
  const cuff = (from: number, to: number, high: number, y = -0.45, slot: 'gloves' | 'gloves2' = 'gloves2') => p.add(tube(g * to, g * from, g * high, 10), slot, at(0, y, 0), [0.92, 1, 1.05])
  /** A half-closed hand: back of the hand, fingers folded in, thumb on top. */
  const fist = (k = 1) => p.add(ball, 'gloves', at(-0.08, 0.38, 0), size(0.72 * k, 0.95 * k, 0.98 * k))
    .add(ball, 'gloves', at(0.36, 1.0 * k, 0.08), size(0.62 * k, 0.6 * k, 0.9 * k)).add(ball, 'gloves', at(0.42, 0.55, -0.88 * k), size(0.36 * k, 0.66 * k, 0.34 * k), [-0.45, 0, side * 0.3])
  if (item === 'none') p.add(ball, 'skin', at(-0.04, 0.3, 0), size(0.5, 0.72, 0.72)).add(ball, 'skin', at(0.24, 0.82, 0.05), size(0.44, 0.44, 0.66)).add(ball, 'skin', at(0.28, 0.44, -0.62), size(0.24, 0.46, 0.22), [-0.45, 0, side * 0.3]).add(tube(g * 0.5, g * 0.52, g * 0.8, 8), 'skin', at(0, -0.4, 0))
  if (item === 'gloves') { fist(); cuff(0.98, 0.9, 0.55) }
  if (item === 'knitted') { fist(0.92); cuff(0.98, 0.9, 0.85, -0.55) }
  if (item === 'gauntlets') { fist(1.05); cuff(1.5, 0.98, 1.25, -0.75) }
  if (item === 'mittens') {
    p.add(ball, 'gloves', at(0, 0.62, 0.05), size(0.8, 1.32, 1.12)).add(ball, 'gloves', at(0.2, 0.45, -1.02), size(0.42, 0.78, 0.4), [-0.5, 0, 0])
    cuff(1.12, 1.05, 0.6)
  }
  if (item === 'boxing') { p.add(ball, 'gloves', at(0.05, 0.75, 0), size(1.3, 1.45, 1.45)).add(ball, 'gloves', at(0.75, 0.5, -0.95), size(0.55, 0.95, 0.5), [-0.3, 0, 0]); cuff(1.12, 1.08, 0.8) }
  if (item === 'claws') {
    // Two big pincers, one longer.
    p.add(ball, 'gloves', at(0, 0.3, 0), size(0.85, 0.95, 1.1)).add(ball, 'gloves', at(0, 1.5, 0.55), size(0.6, 1.35, 0.62), [0.12, 0, 0]).add(ball, 'gloves', at(0, 1.1, -0.72), size(0.52, 0.95, 0.5), [-0.3, 0, 0])
    cuff(1.2, 1, 0.5)
  }
  if (item === 'talons') {
    // A paw with three claws, curled round whatever it holds.
    fist(1.12)
    for (const z of [-0.6, 0.08, 0.76]) p.add(tube(0, g * 0.34, g * 1.15, 5), 'gloves2', at(0.62, 1.95 - Math.abs(z) * 0.25, z), [1, 1, 1], [0, 0, side * 0.45])
    cuff(1.12, 1.02, 0.5, -0.45, 'gloves')
  }
  if (item === 'foam') p.add(box, 'gloves', at(0, 1, 0), size(1.1, 2.3, 2.6)).add(box, 'gloves', at(0, 3.1, -0.55), size(1.1, 2.2, 0.95)).add(box, 'gloves', at(0, 0.9, -1.6), size(1.1, 1.3, 0.8), [-0.4, 0, 0]).add(box, 'gloves2', at(0, 0.95, 0), size(1.2, 0.8, 1.6))
  if (item === 'oven') { p.add(ball, 'gloves', at(0, 0.9, 0.1), size(0.85, 1.75, 1.35)).add(ball, 'gloves', at(0, 0.5, -1.25), size(0.6, 1, 0.5), [-0.6, 0, 0]); cuff(1.4, 1.3, 0.45) }
}
