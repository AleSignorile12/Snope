import { ball, box, Piece, tube } from '../cloth'
import { skull } from './forms'
import type { At } from './head'

/** What shows of the face: a jaw, a small nose, ears and half a smile. The eyes are two dots; only the eye patch ever shows one.
    warmer: a tube of cloth pulled up over the nose. */
export function face(p: Piece, r: number, at: At, warmer: boolean, open: boolean) {
  p.add(skull(r), 'skin')
  for (const s of [-1, 1]) p.add(ball, 'skin', at(s * 0.9, -0.12, 0.06), at(0.09, 0.19, 0.14), [0.15, s * 0.3, 0], 3)
  for (const s of [-1, 1]) p.add(ball, 'dark', at(s * 0.35, -0.03, -0.82), at(0.08, 0.12, 0.06), [0, s * -0.35, 0]).add(box, 'hair', at(s * 0.36, 0.22, -0.83), at(0.26, 0.055, 0.07), [0, s * -0.38, 0])
  if (warmer) {
    // Lower towards the ears, and down into the collar.
    p.add(skull(r, 1.07, (a) => -0.24 - 0.3 * Math.min(1, Math.min(a, Math.PI * 2 - a) / 1.5) ** 2), 'extra').add(ball, 'extra', at(0, -0.34, -0.94), at(0.2, 0.17, 0.16))
  } else if (open) p.add(ball, 'skin', at(0, -0.27, -0.88), at(0.1, 0.15, 0.13), [-0.3, 0, 0]).add(box, 'dark', at(-0.02, -0.615, -0.8), at(0.2, 0.045, 0.05)).add(box, 'dark', at(0.125, -0.575, -0.79), at(0.1, 0.045, 0.05), [0, -0.1, 0.5]).add(box, 'dark', at(-0.13, -0.6, -0.79), at(0.05, 0.045, 0.05))
}
/** A neck for a head in a picture of its own. On the rider the neck stands on the shoulders, or it would stick out in front when the head tilts. */
export const bust = (r: number) => new Piece(6).add(tube(r * 0.27, r * 0.28, r * 0.8, 12), 'skin', [0, -0.82 * r, 0.16 * r], [1, 1, 1], [0.1, 0, 0]).cut()
