import { ball, bead, box, padded, Piece, pillow, tube, type P3, type Slot } from '../rider/cloth'
import { BONE, JOINTS, loud, type Joint } from './dog'

/** The colours of the owner's own shepherd, by slot: shirt tan fur, whose shade stays warm, shirt2 the paler legs, jacket the black saddle, mask and ears,
    extra the pale tufts and grey brows, boots tongue and ears inside, hair eyes, metal the turquoise of the lead, pack and pack2 the board, after a plaid cushion. */
export const SHEPHERD_DYES: Partial<Record<Slot, string>> = {
  shirt: '#c57f41', shirt2: '#deaa70', jacket: '#3a3138', extra: '#f3e6d2', boots: '#e58b88', hair: '#d9822f', dark: '#17121a', metal: '#25a9cc', pack: '#c8473c', pack2: '#f0b23c',
}
/** One piece of the tail: long, and carried low. */
export const SHEPHERD_LINK = 0.135

/** A German shepherd: two big ears that miss nothing, a dark mask, a black saddle over tan. One rigid piece for every joint, on the same frame as the
    other dog; everything is drawn larger by `size` in pets.ts. */
export function shepherd(): Record<Joint, Piece> {
  const p = Object.fromEntries(JOINTS.map((j) => [j, new Piece(1).simple()])) as Record<Joint, Piece>
  const NO: P3 = [0, 0, 0]
  const ONE: P3 = [1, 1, 1]
  /** A lock of fur: where it stands out, and which way it points. */
  const tuft = (j: Joint, at: P3, turn: P3, long = 0.11, slot: Slot = 'shirt', part = 0) => p[j].add(tube(0, long * 0.42, long, 5), slot, at, [1, 1, 0.7], turn, part)

  // Tan all over, and the saddle laid on top, down to half way.
  p.chest.add(ball, 'shirt', [0, -0.012, -0.07], [0.148, 0.142, 0.18], NO, 0).add(ball, 'shirt2', [0, -0.05, -0.15], [0.105, 0.105, 0.12], NO, 2)
    .add(ball, 'jacket', [0, 0.034, -0.005], [0.152, 0.116, 0.165], NO, 1)
  p.hips.add(ball, 'shirt', [0, -0.012, 0.06], [0.144, 0.13, 0.165], NO, 0).add(ball, 'jacket', [0, 0.034, 0.035], [0.143, 0.104, 0.155], NO, 1)

  // A thick neck in tan, with the collar the lead clips to.
  p.ruff.add(padded([[-0.08, 0.135], [-0.01, 0.152], [0.07, 0.115]], 0, 0, 12), 'shirt', NO, ONE, NO, 2).add(tube(0.142, 0.15, 0.032, 12), 'metal', [0, 0.024, 0], ONE, NO, 5)
    .add(ball, 'jacket', [0, -0.03, 0.09], [0.1, 0.09, 0.07], NO, 1)
  for (const a of [-1.9, -1.1, -0.4, 0.4, 1.1, 1.9]) tuft('ruff', [Math.sin(a) * 0.125, -0.075, -Math.cos(a) * 0.115], [Math.cos(a) * 0.5 + Math.PI, 0, Math.sin(a) * 0.5], 0.13, 'shirt', 2)

  // A long dark muzzle, grey under the chin by now, and the dark spot on the forehead.
  p.head.add(ball, 'shirt', NO, [0.14, 0.118, 0.135], NO, 3)
    .add(ball, 'jacket', [0, -0.03, -0.145], [0.06, 0.05, 0.11], NO, 4).add(ball, 'jacket', [0, 0.012, -0.105], [0.052, 0.04, 0.062], NO, 4)
    .add(ball, 'dark', [0, -0.008, -0.25], [0.033, 0.027, 0.024], NO, 5).add(ball, 'jacket', [0, 0.092, -0.074], [0.026, 0.026, 0.044], [0.6, 0, 0], 4)
  p.jaw.add(ball, 'jacket', [0, -0.018, -0.085], [0.046, 0.022, 0.092], NO, 4).add(ball, 'extra', [0, -0.026, -0.135], [0.034, 0.018, 0.04], NO, 4).add(ball, 'boots', [0, 0, -0.115], [0.034, 0.016, 0.085], [0.05, 0, 0], 6)
  for (const s of [-1, 1]) {
    p.head.add(ball, 'jacket', [s * 0.064, 0.024, -0.102], [0.037, 0.034, 0.034], NO, 4)
      .add(ball, 'hair', [s * 0.069, 0.031, -0.12], [0.032, 0.031, 0.026], NO, 5).add(ball, 'dark', [s * 0.067, 0.031, -0.14], [0.017, 0.02, 0.012], NO, 5).add(bead, 'white', [s * 0.067 - 0.01, 0.042, -0.149], [0.009, 0.009, 0.007], NO, 5)
      .add(box, 'extra', [s * 0.058, 0.07, -0.114], [0.04, 0.014, 0.026], [0.5, 0, s * -0.25], 6)
    p.lids.add(ball, 'jacket', [s * 0.069, 0.031, -0.12], [0.038, 0.037, 0.034], NO, 4).add(box, 'dark', [s * 0.069, 0.018, -0.156], [0.044, 0.01, 0.01], [0, s * 0.3, 0], 6)
    // Cheeks, and the pale tuft where each ear begins.
    tuft('head', [s * 0.125, -0.07, -0.01], [0, 0, s * -2.5], 0.12, 'shirt', 3)
    tuft('head', [s * 0.128, 0.03, -0.035], [0, 0, s * -2.9], 0.1, 'extra', 5)
  }
  // Two big ears, dark behind, pink inside.
  for (const [j, s] of [['earFold', -1], ['earUp', 1]] as const)
    p[j].add(tube(0.01, 0.074, 0.21, 5), 'jacket', [s * 0.022, 0.088, 0], [1, 1, 0.5], [0, 0, s * -0.2], 4).add(tube(0, 0.046, 0.15, 4), 'boots', [s * 0.02, 0.07, -0.028], [1, 1, 0.3], [0, 0, s * -0.2], 5)

  // A brush of a tail, black above and tan below.
  const thick = [0.056, 0.074, 0.074, 0.05]
  ;(['tail1', 'tail2', 'tail3'] as const).forEach((j, n) => {
    for (let i = 0; i <= 3; i++) {
      const r = thick[n] + ((thick[n + 1] - thick[n]) * i) / 3
      p[j].add(bead, 'jacket', [0, 0.012, (i / 3) * SHEPHERD_LINK], [r, r, r], NO, 4)
      if (i % 2 && n < 2) p[j].add(bead, 'shirt', [0, -0.024, (i / 3) * SHEPHERD_LINK], [r * 0.92, r * 0.85, r], NO, 3)
    }
  })
  tuft('tail3', [0, 0, 0.17], [Math.PI / 2, 0, 0], 0.12, 'jacket', 4)

  for (const [side, s] of [['L', -1], ['R', 1]] as const) {
    p[`arm${side}`].add(tube(0.062, 0.048, BONE, 7), 'shirt', [0, -BONE / 2, 0], ONE, NO, 3).add(bead, 'shirt', NO, [0.064, 0.064, 0.064], NO, 3)
    p[`fore${side}`].add(tube(0.045, 0.04, BONE, 7), 'shirt2', [0, -BONE / 2, 0], ONE, NO, 3).add(bead, 'shirt', NO, [0.046, 0.046, 0.046], NO, 3)
    p[`thigh${side}`].add(ball, 'shirt', [0, -0.055, 0], [0.078, 0.125, 0.108], NO, 3)
    tuft(`thigh${side}`, [s * 0.015, -0.09, 0.08], [-0.6, 0, s * -2.9], 0.12, 'shirt2', 3)
    p[`shin${side}`].add(tube(0.05, 0.036, BONE, 7), 'shirt2', [0, -BONE / 2, 0], ONE, NO, 3).add(bead, 'shirt', NO, [0.056, 0.056, 0.056], NO, 3)
    for (const j of [`pawF${side}`, `pawH${side}`] as const) p[j].add(ball, 'shirt2', [0, 0, -0.012], [0.052, 0.037, 0.066], NO, 5)
  }

  // The board: red like that cushion, one yellow stripe along and two across.
  p.board.add(pillow(0.32, 0.045, 0.98, 0.75), 'pack', [0, 0.025, 0.02], ONE, NO, 6).add(box, 'pack2', [0.07, 0.046, 0.02], [0.04, 0.012, 0.84], NO, 6)
  for (const z of [-0.3, 0.34]) p.board.add(box, 'pack2', [0, 0.046, z], [0.28, 0.012, 0.045], NO, 6)
  loud(p.voice)
  return p
}
