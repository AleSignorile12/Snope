import { ball, bead, box, padded, Piece, pillow, tube, type P3, type Slot } from '../rider/cloth'

/** The colours of the owner's own dog, by slot: jacket fur, extra white, jacket2 tan, shirt2 greying muzzle, metal and gloves the two greens
    of the harness, boots tongue, hair eyes, shirt name tag, pack and pack2 the board. */
export const DOG_DYES: Partial<Record<Slot, string>> = {
  jacket: '#3d3749', extra: '#fbf3e4', jacket2: '#8f5f41', shirt2: '#6b6475', metal: '#3fae9c', gloves: '#cbe05a', boots: '#ee8795', hair: '#7d4526', shirt: '#4f86c9', dark: '#17121f', pack: '#3fae9c', pack2: '#cbe05a',
}

/** Everything that moves by itself. Left and right as you see them from behind: L is at minus x. */
export const JOINTS = [
  'chest', 'hips', 'ruff', 'head', 'jaw', 'lids', 'earFold', 'earUp', 'tail1', 'tail2', 'tail3',
  'armL', 'armR', 'thighL', 'thighR', 'foreL', 'foreR', 'shinL', 'shinR', 'pawFL', 'pawFR', 'pawHL', 'pawHR', 'board', 'voice',
] as const
export type Joint = (typeof JOINTS)[number]

/** Three short dashes in front of the mouth, for a bark or a meow. */
export const loud = (p: Piece) => { for (const a of [-0.6, 0, 0.6]) p.add(box, 'pack2', [0, Math.sin(a) * 0.17, -Math.cos(a) * 0.17], [0.045, 0.042, 0.12], [a, 0, 0], 6) }

/** How long half a leg is, and one piece of his tail. */
export const [BONE, LINK] = [0.155, 0.11]

/** A black and white scruff in a green harness: one ear up, one folded over. One rigid piece for every joint, built around that joint;
    he looks towards minus z. Legs hang down from theirs, the tail points back. */
export function dog(): Record<Joint, Piece> {
  const p = Object.fromEntries(JOINTS.map((j) => [j, new Piece(1).simple()])) as Record<Joint, Piece>
  const NO: P3 = [0, 0, 0]
  const ONE: P3 = [1, 1, 1]
  /** A lock of fur: where it stands out, and which way it points. */
  const tuft = (j: Joint, at: P3, turn: P3, long = 0.11, slot: Slot = 'jacket', part = 0) => p[j].add(tube(0, long * 0.42, long, 5), slot, at, [1, 1, 0.7], turn, part)

  p.chest.add(ball, 'jacket', [0, 0, -0.06], [0.15, 0.137, 0.175], NO, 0)
    .add(ball, 'extra', [0, 0.01, -0.21], [0.115, 0.13, 0.09], NO, 2).add(ball, 'extra', [0, -0.055, -0.12], [0.105, 0.095, 0.13], NO, 2)
    // The harness, round the chest behind the front legs, and along the back to his name tag. Two greens.
    .add(tube(1.03, 1.03, 0.075, 14), 'metal', [0, 0, -0.03], [0.158, 1, 0.144], [Math.PI / 2, 0, 0], 5).add(tube(1.07, 1.07, 0.026, 14), 'gloves', [0, 0, -0.03], [0.158, 1, 0.144], [Math.PI / 2, 0, 0], 5)
    .add(box, 'metal', [0, 0.14, -0.1], [0.07, 0.03, 0.16], [0.12, 0, 0], 5).add(bead, 'shirt', [0, 0.15, 0], [0.036, 0.018, 0.034], NO, 6)
  p.hips.add(ball, 'jacket', [0, 0, 0.05], [0.15, 0.138, 0.165], NO, 0)

  // White all the way round the neck, longer in front.
  p.ruff.add(padded([[-0.05, 0.135], [0, 0.15], [0.05, 0.12]], 0, 0, 12), 'extra', NO, ONE, NO, 2)
  for (const a of [-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4]) tuft('ruff', [Math.sin(a) * 0.13, -0.05, -Math.cos(a) * 0.12], [Math.cos(a) * 0.55 + Math.PI, 0, Math.sin(a) * 0.55], 0.12, 'extra', 2)

  p.head.add(ball, 'jacket', NO, [0.145, 0.125, 0.135], NO, 3)
    .add(ball, 'jacket', [0, -0.03, -0.11], [0.075, 0.055, 0.085], NO, 3).add(ball, 'shirt2', [0, -0.045, -0.145], [0.062, 0.042, 0.062], NO, 3)
    .add(ball, 'dark', [0, -0.012, -0.205], [0.032, 0.026, 0.024], NO, 4)
    // A few white hairs above the nose.
    .add(box, 'extra', [0, 0.026, -0.158], [0.014, 0.012, 0.05], [0.5, 0, 0], 3)
  p.jaw.add(ball, 'jacket', [0, -0.03, -0.06], [0.055, 0.026, 0.075], NO, 4).add(ball, 'boots', [0, -0.012, -0.1], [0.036, 0.02, 0.07], [0.05, 0, 0], 5)
  for (const s of [-1, 1]) {
    p.head.add(ball, 'hair', [s * 0.066, 0.03, -0.112], [0.026, 0.028, 0.022], NO, 5).add(ball, 'dark', [s * 0.064, 0.03, -0.126], [0.021, 0.024, 0.014], NO, 5).add(bead, 'white', [s * 0.064 - 0.01, 0.044, -0.137], [0.01, 0.01, 0.007], NO, 5)
    p.lids.add(ball, 'jacket', [s * 0.066, 0.03, -0.116], [0.036, 0.036, 0.034], NO, 4).add(box, 'dark', [s * 0.066, 0.016, -0.148], [0.045, 0.01, 0.01], [0, s * 0.3, 0], 5)
    // Cheeks and beard.
    tuft('head', [s * 0.13, -0.075, -0.02], [0, 0, s * -2.4], 0.12, 'jacket', 3)
    tuft('head', [s * 0.055, -0.1, -0.1], [0.3, 0, s * -2.8], 0.08, 'jacket2', 3)
  }
  // Hair that was combed once.
  for (const [x, z, a] of [[-0.045, -0.05, 0.35], [0.01, -0.06, -0.1], [0.05, -0.03, -0.4]]) tuft('head', [x, 0.13, z], [-0.2, 0, a], 0.075, 'jacket', 3)
  // One ear listens. The other is off duty.
  p.earUp.add(tube(0.012, 0.082, 0.165, 5), 'jacket', [0.035, 0.07, 0], [1, 1, 0.55], [0, 0, -0.5], 4).add(tube(0, 0.036, 0.09, 4), 'boots', [0.03, 0.055, -0.034], [1, 1, 0.3], [0, 0, -0.5], 4)
  p.earFold.add(ball, 'jacket', [-0.025, 0.045, 0], [0.055, 0.06, 0.035], [0, 0, 0.5], 4).add(tube(0, 0.066, 0.17, 4), 'jacket', [-0.11, 0.015, -0.02], [1, 1, 0.55], [0, 0, 2.05], 4)

  // The tail, in steps small enough not to look ringed.
  const thick = [0.066, 0.07, 0.064, 0.05]
  ;(['tail1', 'tail2', 'tail3'] as const).forEach((j, n) => {
    for (let i = 0; i <= 3; i++) { const r = thick[n] + ((thick[n + 1] - thick[n]) * i) / 3; p[j].add(bead, 'jacket', [0, 0, (i / 3) * LINK], [r, r, r], NO, 4) }
  })
  tuft('tail2', [0, -0.045, 0.1], [2.2, 0, 0], 0.11, 'jacket', 4); tuft('tail3', [0, 0, 0.14], [Math.PI / 2, 0, 0], 0.13, 'jacket', 4)

  for (const [side, s] of [['L', -1], ['R', 1]] as const) {
    p[`arm${side}`].add(tube(0.057, 0.046, BONE, 7), 'jacket', [0, -BONE / 2, 0], ONE, NO, 3).add(bead, 'jacket', NO, [0.06, 0.06, 0.06], NO, 3)
    tuft(`arm${side}`, [s * 0.03, -0.07, 0.03], [0.3, 0, s * -2.75], 0.11, 'jacket', 3)
    p[`fore${side}`].add(tube(0.043, 0.04, BONE, 7), 'extra', [0, -BONE / 2, 0], ONE, NO, 3).add(bead, 'extra', NO, [0.043, 0.043, 0.043], NO, 3)
    // Black speckles on the white legs.
    for (const [x, y] of [[0.01, -0.05], [-0.014, -0.1]]) p[`fore${side}`].add(bead, 'jacket', [x, y, -0.04], [0.01, 0.01, 0.01], NO, 3)
    p[`thigh${side}`].add(ball, 'jacket', [0, -0.055, 0], [0.074, 0.115, 0.098], NO, 3)
    tuft(`thigh${side}`, [s * 0.025, -0.08, 0.07], [-0.6, 0, s * -2.7], 0.11, 'jacket', 3)
    p[`shin${side}`].add(tube(0.05, 0.036, BONE, 7), 'jacket2', [0, -BONE / 2, 0], ONE, NO, 3).add(bead, 'jacket', NO, [0.056, 0.056, 0.056], NO, 3)
    for (const j of [`pawF${side}`, `pawH${side}`] as const) p[j].add(ball, 'extra', [0, 0, -0.012], [0.05, 0.036, 0.066], NO, 5)
  }

  // The board, in the colours of his harness.
  p.board.add(pillow(0.32, 0.045, 0.98, 0.75), 'pack', [0, 0.025, 0.02], ONE, NO, 6).add(box, 'pack2', [0, 0.046, 0.02], [0.05, 0.012, 0.86], NO, 6)
  loud(p.voice)
  return p
}
