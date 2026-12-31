import { ball, bead, box, padded, Piece, pillow, tube, type P3, type Slot } from '../rider/cloth'
import { BONE, JOINTS, loud, type Joint } from './dog'

/** The colours of the owner's own cat, by slot: shirt pale ginger fur, whose shade stays warm, shirt2 its darker streaks, extra white, boots nose and ears, hair eyes,
    pack and pack2 the board, in the colours of his favourite blanket. */
export const CAT_DYES: Partial<Record<Slot, string>> = {
  shirt: '#ecb37a', shirt2: '#cf8b4c', extra: '#fbf3e4', boots: '#e08f80', hair: '#d3ab3a', dark: '#1d1420', pack: '#2f6fd0', pack2: '#f0b23c',
}

/** One piece of his tail, longer than a dog's. */
export const CAT_LINK = 0.15

/** A long-haired ginger and white cat who has seen better service. One rigid piece for every joint, on the same frame as the dog;
    earFold is his left ear, earUp his right one. */
export function cat(): Record<Joint, Piece> {
  const p = Object.fromEntries(JOINTS.map((j) => [j, new Piece(1).simple()])) as Record<Joint, Piece>
  const NO: P3 = [0, 0, 0]
  const ONE: P3 = [1, 1, 1]
  /** A lock of fur: where it stands out, and which way it points. */
  const tuft = (j: Joint, at: P3, turn: P3, long = 0.11, slot: Slot = 'shirt', part = 0) => p[j].add(tube(0, long * 0.45, long, 5), slot, at, [1, 1, 0.7], turn, part)

  // Ginger on top, white below, and the white patch behind his shoulders, a bit to one side.
  p.chest.add(ball, 'shirt', [0, 0.005, -0.05], [0.176, 0.152, 0.18], NO, 0)
    .add(ball, 'extra', [0, -0.005, -0.185], [0.158, 0.155, 0.11], NO, 2).add(ball, 'extra', [0, -0.05, -0.07], [0.158, 0.118, 0.18], NO, 2)
    .add(ball, 'extra', [-0.035, 0.012, 0.02], [0.162, 0.153, 0.055], [0, 0.2, 0], 2)
  p.hips.add(ball, 'shirt', [0, 0, 0.055], [0.19, 0.165, 0.185], NO, 0)
    .add(ball, 'extra', [0, -0.055, 0.01], [0.162, 0.118, 0.14], NO, 2)
  // Fur down to his knees on both sides.
  for (const s of [-1, 1]) for (const z of [-0.02, 0.09]) tuft('hips', [s * 0.15, -0.08, z], [0.2, 0, s * -2.8], 0.12, 'extra', 2)

  // The ruff: ginger behind, a white bib in front.
  p.ruff.add(padded([[-0.08, 0.15], [-0.01, 0.188], [0.06, 0.14]], 0, 0, 12), 'extra', NO, ONE, NO, 2).add(ball, 'shirt', [0, 0.02, 0.07], [0.165, 0.11, 0.125], NO, 0)
  for (const a of [-2, -1.3, -0.65, 0, 0.65, 1.3, 2]) tuft('ruff', [Math.sin(a) * 0.155, -0.085, -Math.cos(a) * 0.14], [Math.cos(a) * 0.5 + Math.PI, 0, Math.sin(a) * 0.55], 0.18, 'extra', 2)

  // A round head, a white blaze that runs up between the eyes to a point, and full white cheeks.
  p.head.add(ball, 'shirt', NO, [0.17, 0.128, 0.135], NO, 3)
    .add(ball, 'extra', [0.006, 0.012, -0.099], [0.036, 0.082, 0.05], [0.25, 0, 0], 4).add(ball, 'extra', [0, -0.056, -0.07], [0.132, 0.066, 0.082], NO, 4)
    .add(ball, 'boots', [0, -0.022, -0.16], [0.027, 0.018, 0.016], NO, 6)
    .add(box, 'dark', [0, -0.058, -0.158], [0.05, 0.009, 0.01], NO, 5)
  p.jaw.add(ball, 'extra', [0, -0.018, -0.07], [0.052, 0.024, 0.055], NO, 5).add(ball, 'boots', [0, -0.006, -0.075], [0.03, 0.012, 0.045], NO, 6)
  for (const s of [-1, 1]) {
    p.head.add(ball, 'extra', [s * 0.036, -0.045, -0.12], [0.044, 0.034, 0.036], NO, 4)
      // Amber eyes under a lid that comes down on the inside: not angry, just not impressed.
      .add(ball, 'hair', [s * 0.074, 0.012, -0.108], [0.034, 0.03, 0.026], NO, 5).add(ball, 'dark', [s * 0.071, 0.01, -0.127], [0.015, 0.024, 0.012], NO, 5)
      .add(bead, 'white', [s * 0.071 - 0.011, 0.02, -0.137], [0.008, 0.008, 0.006], NO, 5)
      .add(box, 'shirt', [s * 0.079, 0.037, -0.118], [0.082, 0.026, 0.042], [0, s * -0.4, s * 0.3], 3)
    p.lids.add(ball, 'shirt', [s * 0.074, 0.012, -0.111], [0.042, 0.038, 0.034], NO, 3).add(box, 'dark', [s * 0.076, 0.002, -0.144], [0.05, 0.01, 0.01], [0, s * -0.4, s * -0.12], 5)
    // Side whiskers of fur, ginger over white.
    tuft('head', [s * 0.155, -0.06, 0], [0, 0, s * -2.35], 0.13, 'shirt', 3)
    tuft('head', [s * 0.115, -0.095, -0.03], [0.2, 0, s * -2.65], 0.12, 'extra', 4)
  }
  for (const x of [-0.035, 0.035]) p.head.add(box, 'shirt2', [x, 0.106, -0.055], [0.014, 0.014, 0.075], [0.55, 0, 0], 1)
  // Two big ears, set wide and never quite agreeing, pink inside, with the tufts of a cat who could live outdoors and won't.
  for (const [j, s, out] of [['earFold', -1, -0.92], ['earUp', 1, -0.5]] as const) {
    p[j].add(tube(0.008, 0.078, 0.155, 4), 'shirt', [s * 0.042, 0.04, 0], [1, 1, 0.5], [0, 0, s * out], 4).add(tube(0, 0.05, 0.11, 4), 'boots', [s * 0.04, 0.034, -0.026], [1, 1, 0.35], [0, 0, s * out], 5)
    tuft(j, [s * 0.005, 0.02, -0.035], [-0.2, 0, s * -0.1], 0.075, 'extra', 4)
  }

  // A tail like a bottle brush, thickest in the middle.
  const thick = [0.058, 0.082, 0.096, 0.07]
  ;(['tail1', 'tail2', 'tail3'] as const).forEach((j, n) => {
    for (let i = 0; i <= 3; i++) { const r = thick[n] + ((thick[n + 1] - thick[n]) * i) / 3; p[j].add(bead, 'shirt', [0, 0, (i / 3) * CAT_LINK], [r, r, r], NO, 4) }
  })
  tuft('tail3', [0, 0, 0.19], [Math.PI / 2, 0, 0], 0.13, 'shirt', 4)

  for (const [side, s] of [['L', -1], ['R', 1]] as const) {
    // White in front from the shoulder down, ginger trousers behind.
    p[`arm${side}`].add(tube(0.06, 0.05, BONE, 7), 'extra', [0, -BONE / 2, 0], ONE, NO, 3).add(bead, 'extra', NO, [0.062, 0.062, 0.062], NO, 3)
    tuft(`arm${side}`, [s * 0.025, -0.08, 0.03], [0.3, 0, s * -2.75], 0.11, 'extra', 3)
    p[`fore${side}`].add(tube(0.047, 0.044, BONE, 7), 'extra', [0, -BONE / 2, 0], ONE, NO, 3).add(bead, 'extra', NO, [0.047, 0.047, 0.047], NO, 3)
    p[`thigh${side}`].add(ball, 'shirt', [0, -0.05, 0], [0.09, 0.125, 0.118], NO, 3)
    tuft(`thigh${side}`, [s * 0.02, -0.08, 0.08], [-0.6, 0, s * -2.8], 0.13, 'extra', 4)
    p[`shin${side}`].add(tube(0.053, 0.042, BONE, 7), 'extra', [0, -BONE / 2, 0], ONE, NO, 3).add(bead, 'extra', NO, [0.056, 0.056, 0.056], NO, 3)
    for (const j of [`pawF${side}`, `pawH${side}`] as const) p[j].add(ball, 'extra', [0, 0, -0.01], [0.054, 0.036, 0.062], NO, 5)
  }

  // His board: blanket blue, one gold feather down the middle.
  p.board.add(pillow(0.32, 0.045, 0.98, 0.75), 'pack', [0, 0.025, 0.02], ONE, NO, 6).add(ball, 'pack2', [0, 0.04, 0.02], [0.06, 0.012, 0.4], NO, 6)
  loud(p.voice)
  return p
}
