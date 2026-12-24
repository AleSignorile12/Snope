import { ball, type Piece } from '../cloth'
import { shell } from './forms'
import type { At } from './head'

/** warmer: how high it comes at the nose, or null without one.
    What little shows of the face: skin at the cheeks and ears. Goggles hide the top, a warmer or a beard the rest, so nobody ever sees who it is. */
export function face(p: Piece, r: number, at: At, warmer: number | null) {
  p.add(ball, 'skin', [0, 0, 0], at(0.92, 0.95, 0.92))
  for (const s of [-1, 1]) p.add(ball, 'skin', at(s * 0.93, -0.14, 0.04), at(0.1, 0.19, 0.15))
  if (warmer === null) return
  // Pulled up over the nose, lower towards the ears, and down into the collar.
  const top = (round: number) => { const a = Math.min(round, Math.PI * 2 - round); return warmer - (0.56 + warmer) * Math.min(1, a / 1.5) ** 2 }
  p.add(shell(r * 1.02, top, () => -0.96, 4, 20), 'jacket2')
  if (warmer > -0.3) p.add(ball, 'jacket2', at(0, -0.3, -0.93), at(0.22, 0.17, 0.16))
}
