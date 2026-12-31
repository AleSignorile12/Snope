import { TorusGeometry } from 'three'
import type { Build } from '../builds'
import { ball, box, tube, type Piece, type P3, type Weave } from '../cloth'

export const EXTRAS: Record<string, { weave?: Weave }> = { bandana: { weave: 'dots' } }
/** Extras that fly on a chain behind the rider: how wide each is at the neck and at the end. */
export const TAILS: Record<string, [from: number, to: number]> = { scarf: [0.12, 0.085], cape: [0.3, 0.52] }

/** Round the neck. The loose end of the scarf is a chain of its own. */
export function neck(p: Piece, { rise }: Build, item: string, back: number) {
  if (item === 'scarf') p.add(new TorusGeometry(0.115, 0.058, 7, 14), 'extra', [0, rise + 0.065, -0.02], [1.1, 1, 0.9], [Math.PI / 2 - 0.12, 0, 0])
  if (item === 'bandana') p.add(ball, 'extra', [0, rise + 0.09, -0.02], [0.165, 0.075, 0.16]).add(tube(0.2, 0.02, 0.24, 3), 'extra', [0, rise - 0.03, back * 0.9], [1, 1, 0.3], [-0.12, 0, 0])
  if (item === 'cape') p.add(ball, 'extra', [0, rise + 0.08, 0], [0.2, 0.07, 0.18]).add(ball, 'extra2', [0, rise + 0.05, -0.18], [0.045, 0.045, 0.035])
  if (item === 'garland') for (let i = 0; i < 13; i++) { const a = (i / 13) * Math.PI * 2; p.add(ball, i % 2 ? 'extra' : 'extra2', [Math.sin(a) * 0.22, rise + 0.02 + Math.cos(a) * -0.07, Math.cos(a) * -(0.03 + back * 0.96)], [0.062, 0.062, 0.05]) }
  if (item === 'bell') p.add(ball, 'extra2', [0, rise + 0.09, -0.02], [0.165, 0.045, 0.16]).add(tube(0.05, 0.12, 0.17, 8), 'extra', [0.15, 0.02, back * 1.2]).add(ball, 'dark', [0.15, -0.075, back * 1.2], [0.035, 0.035, 0.035]).add(box, 'extra2', [0.15, 0.13, back * 1.08], [0.05, 0.13, 0.03])
  if (item === 'collar') p.add(ball, 'extra', [0, rise + 0.08, 0], [0.26, 0.105, 0.23]).add(ball, 'extra2', [0, rise + 0.05, -0.22], [0.05, 0.05, 0.04])
}

/** Things on a stick or a string that sway with the pack. They lean back and out, clear of the head from every side. */
export function flag(p: Piece, item: string) {
  const lean: P3 = [0.5, 0, -0.22]
  if (item === 'flag') p.add(tube(0.018, 0.018, 1.1, 5), 'metal', [0.27, 0.3, 0.24], [1, 1, 1], lean, 6).add(box, 'extra', [0.5, 0.66, 0.44], [0.3, 0.22, 0.03], lean, 6).add(box, 'extra2', [0.5, 0.66, 0.44], [0.31, 0.07, 0.04], lean, 6)
  if (item === 'balloon') p.add(tube(0.01, 0.01, 1, 4), 'extra2', [0.27, 0.3, 0.24], [1, 1, 1], lean, 6).add(ball, 'extra', [0.42, 0.93, 0.56], [0.2, 0.25, 0.2], lean, 6).add(tube(0, 0.04, 0.06, 6), 'extra', [0.38, 0.7, 0.45], [1, 1, 1], lean, 6).add(ball, 'white', [0.36, 1.02, 0.7], [0.04, 0.06, 0.04], lean, 6)
}
