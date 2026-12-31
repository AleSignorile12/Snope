import { ball, bead, box, padded, Piece, pillow, tube, type P3, type Slot } from '../rider/cloth'
import { BONE, JOINTS, loud, type Joint } from './dog'
import { both, chain, eyes, limb, NO, put } from './drawn'
import { FRAME, type Frame } from './joints'

// The four that live on the mountains, one rigid piece for every joint. Two on four legs, and two that stand up.

export type Dyes = Partial<Record<Slot, string>>
export type Bodies = Record<Joint, Piece>
export const ONE: P3 = [1, 1, 1]
export const empty = () => Object.fromEntries(JOINTS.map((j) => [j, new Piece(1).simple()])) as Bodies
export const SIDES = [['L', -1], ['R', 1]] as const

/** Half a leg or arm, hanging from its joint, round at the top. */
export const bone = (p: Piece, slot: Slot, top: number, end: number, part = 3) => p.add(tube(top, end, BONE, 7), slot, [0, -BONE / 2, 0], ONE, NO, part).add(bead, slot, NO, [top, top, top], NO, part)
/** A closed eye on each side: fur over it, and a line. */
export const lids = (p: Piece, slot: Slot, y: number, z: number, gap: number, r: number) => both((s) => p.add(ball, slot, [s * gap, y, z], [r * 1.3, r * 1.35, r], NO, 4).add(box, 'dark', [s * gap, y - r * 0.3, z - r * 0.95], [r * 1.7, 0.011, 0.012], [0, s * 0.25, 0], 6))
/** Their own board: two stripes across. voice: false for whoever has something else there. */
export const board = (p: Bodies, voice = true) => {
  p.board.add(pillow(0.32, 0.045, 0.98, 0.75), 'pack', [0, 0.025, 0.02], ONE, NO, 6)
  for (const z of [-0.33, 0.37]) p.board.add(box, 'pack2', [0, 0.04, z], [0.3, 0.02, 0.07], NO, 6)
  if (voice) loud(p.voice)
  return p
}

export const MARMOT_DYES: Dyes = { jacket: '#a06a44', jacket2: '#e8bf86', shirt2: '#4a3040', metal: '#3f7a5c', boots: '#e0483e', extra: '#fff3dd', dark: '#24172a', pack: '#e0483e', pack2: '#fff3dd' }
export const MARMOT_FRAME: Frame = { ...FRAME, hips: [0, 0, 0], neck: [0, 0.34, 0], head: [0, 0.07, -0.02], ear: [0.12, 0.07, 0.04], tail: [0, -0.03, 0.14], arm: [0.15, 0.23, -0.04], thigh: [0.085, -0.02, -0.03], fore: 0.1, hind: 0.08, tilt: 0 }
/** Alps. Upright like a cork in a bottle. */
export function marmot() {
  const p = empty()
  p.chest.add(padded([[-0.12, 0.12], [-0.07, 0.18], [0.08, 0.2], [0.24, 0.155], [0.34, 0.115]], 0, 0, 12), 'jacket', NO, [1, 1, 0.92], NO, 0).add(ball, 'jacket2', [0, 0.09, -0.075], [0.145, 0.17, 0.125], NO, 2)
  // Fat cheeks, two teeth, a nose.
  const h = p.head.add(ball, 'jacket', NO, [0.135, 0.115, 0.135], NO, 3)
  both((s) => h.add(ball, 'jacket2', [s * 0.055, -0.045, -0.09], [0.07, 0.052, 0.055], NO, 4))
  h.add(ball, 'dark', [0, -0.01, -0.145], [0.034, 0.026, 0.024], NO, 5).add(box, 'white', [0, -0.08, -0.138], [0.044, 0.05, 0.02], NO, 6)
  eyes(h, 0.025, -0.108, 0.073, 0.026)
  lids(p.lids, 'jacket', 0.025, -0.108, 0.073, 0.028)
  p.jaw.add(ball, 'dark', [0, -0.025, -0.07], [0.03, 0.024, 0.03], NO, 5)
  p.earUp.add(ball, 'jacket', NO, [0.038, 0.042, 0.025], NO, 4)
  p.earFold.add(ball, 'jacket', NO, [0.038, 0.042, 0.025], NO, 4)
  // A felt hat with a feather. The mountain is on duty.
  h.add(tube(0.135, 0.14, 0.018, 12), 'metal', [0, 0.1, 0.02], ONE, [0.08, 0, 0], 5).add(padded([[0, 0.092], [0.06, 0.082], [0.1, 0.045]], 0, 0, 10), 'metal', [0, 0.105, 0.02], ONE, [0.08, 0, 0], 5)
    .add(tube(0.094, 0.096, 0.022, 10), 'boots', [0, 0.12, 0.02], ONE, [0.08, 0, 0], 6).add(ball, 'extra', [0.1, 0.18, 0.05], [0.018, 0.075, 0.03], [0.3, 0, -0.35], 6)
  for (const [side, s] of SIDES) {
    bone(p[`arm${side}`], 'jacket', 0.052, 0.044); bone(p[`fore${side}`], 'jacket', 0.044, 0.036)
    p[`pawF${side}`].add(ball, 'shirt2', NO, [0.042, 0.036, 0.046], NO, 5)
    bone(p[`thigh${side}`], 'jacket', 0.07, 0.06); bone(p[`shin${side}`], 'jacket', 0.055, 0.05)
    p[`pawH${side}`].add(ball, 'shirt2', [s * 0.004, 0, -0.01], [0.06, 0.036, 0.1], NO, 5)
  }
  // The tail has a dark end: from behind that is what you see first.
  chain(p.tail1, 'jacket', [[0, 0, 0, 0.06], [0, 0, 0.09, 0.07]], 4, 2)
  chain(p.tail2, 'shirt2', [[0, 0, 0.02, 0.07], [0, 0, 0.08, 0.062]], 5, 2)
  p.tail3.add(bead, 'shirt2', [0, 0, 0.03], [0.048, 0.048, 0.06], NO, 5)
  return board(p)
}

export const MACAQUE_DYES: Dyes = { jacket: '#b98f6b', jacket2: '#f4a08e', extra: '#f3dfc2', boots: '#b85f58', metal: '#3f78c4', white: '#ffffff', dark: '#24172a', pack: '#3f78c4', pack2: '#fff3dd' }
export const MACAQUE_FRAME: Frame = { ...FRAME, hips: [0, 0, 0], neck: [0, 0.16, -0.03], head: [0, 0.115, -0.03], ear: [0.19, 0.01, 0.01], tail: [0, -0.01, 0.15], arm: [0.145, 0.09, -0.05], thigh: [0.1, -0.08, -0.03], fore: 0.085, hind: 0.09, tilt: 0 }
/** Japan. Straight from the hot spring: a round ball of fluff with a pink face and a towel. */
export function macaque() {
  const p = empty()
  p.chest.add(ball, 'jacket', NO, [0.175, 0.185, 0.165], NO, 0).add(ball, 'extra', [0, -0.01, -0.085], [0.12, 0.135, 0.105], NO, 2)
  // A short tuft of a tail, high on the back and in the colour of the fur: from behind this has to stay decent (owner, 2026-12-27).
  p.tail1.add(tube(0.012, 0.05, 0.11, 6), 'jacket', [0, 0.035, 0.02], ONE, [0.45, 0, 0], 0)
  // A wide head, mostly fluff, with pale cheeks.
  const h = p.head.add(ball, 'jacket', NO, [0.195, 0.16, 0.15], NO, 3)
  both((s) => h.add(ball, 'extra', [s * 0.125, -0.06, -0.03], [0.085, 0.08, 0.085], NO, 4))
  p.earUp.add(ball, 'jacket2', NO, [0.032, 0.042, 0.022], NO, 5)
  p.earFold.add(ball, 'jacket2', NO, [0.032, 0.042, 0.022], NO, 5)
  // One smooth pink face, two round eyes and a small nose. More lines than that and it looks cross.
  h.add(ball, 'jacket2', [0, -0.012, -0.1], [0.118, 0.1, 0.08], NO, 2).add(ball, 'jacket2', [0, -0.05, -0.135], [0.062, 0.042, 0.052], NO, 2).add(ball, 'boots', [0, -0.032, -0.184], [0.02, 0.013, 0.012], NO, 2)
  eyes(h, 0.014, -0.168, 0.06, 0.028)
  lids(p.lids, 'jacket2', 0.014, -0.164, 0.06, 0.03)
  // The towel, folded in four.
  h.add(pillow(0.2, 0.05, 0.17, 0.7), 'white', [0, 0.158, -0.005], ONE, [0, 0.12, 0.04], 5).add(pillow(0.185, 0.045, 0.155, 0.7), 'white', [0.005, 0.198, 0], ONE, [0, 0.02, -0.03], 6)
    .add(box, 'metal', [0.05, 0.199, 0], [0.03, 0.05, 0.162], [0, 0.02, -0.03], 4)
  for (const [side] of SIDES) {
    bone(p[`arm${side}`], 'jacket', 0.058, 0.048, 4); bone(p[`fore${side}`], 'jacket', 0.048, 0.038, 4)
    p[`pawF${side}`].add(ball, 'jacket2', NO, [0.042, 0.038, 0.042], NO, 5)
    bone(p[`thigh${side}`], 'jacket', 0.075, 0.066); bone(p[`shin${side}`], 'jacket', 0.066, 0.055)
    p[`pawH${side}`].add(ball, 'jacket2', [0, 0.004, -0.03], [0.048, 0.036, 0.062], NO, 5)
  }
  return board(p)
}

export const GUANACO_DYES: Dyes = { jacket: '#cf8a4e', extra: '#fff1da', shirt2: '#6d6178', boots: '#e79a8c', gloves: '#e0483e', metal: '#2f9f9a', dark: '#24172a', pack: '#2f9f9a', pack2: '#f0b23c' }
/** You lean left, the neck leans right: that is the sway. */
export const GUANACO_FRAME: Frame = { ...FRAME, hips: [0, 0, 0.08], neck: [0, 0.04, -0.13], head: [0, 0.355, -0.08], ear: [0.1, 0.06, 0.02], tail: [0, 0.06, 0.13], arm: [0.075, -0.04, -0.14], thigh: [0.075, -0.04, 0.05], sway: -1.5, pole: true, scarf: [-0.04, 0.125, 0.02] }
/** Patagonia. All neck. */
export function guanaco() {
  const p = empty()
  p.chest.add(ball, 'jacket', [0, 0, -0.02], [0.135, 0.125, 0.185], NO, 0).add(ball, 'extra', [0, -0.045, -0.03], [0.118, 0.1, 0.16], NO, 2)
  p.hips.add(ball, 'jacket', [0, 0, 0.02], [0.133, 0.123, 0.16], NO, 0).add(ball, 'extra', [0, -0.045, 0], [0.114, 0.098, 0.13], NO, 2)
  // The neck is as long as the rest, with a scarf that got caught on it somewhere windy.
  limb(p.ruff, 'jacket', NO, [0, 0.14, -0.045], 0.09, 0.068, 1); limb(p.ruff, 'jacket', [0, 0.14, -0.045], [0, 0.32, -0.075], 0.068, 0.06, 1)
  limb(p.ruff, 'extra', [0, -0.04, -0.05], [0, 0.1, -0.08], 0.072, 0.05, 2); limb(p.ruff, 'extra', [0, 0.1, -0.08], [0, 0.22, -0.1], 0.05, 0.036, 2)
  p.ruff.add(tube(0.077, 0.083, 0.055, 10), 'metal', [0, 0.125, -0.045], ONE, [-0.15, 0, 0], 5)
  p.tail3.add(pillow(0.062, 0.03, 0.26), 'metal', [0, 0, 0.13], ONE, NO, 6)
  const h = p.head.add(ball, 'jacket', NO, [0.082, 0.077, 0.095], NO, 3).add(ball, 'extra', [0, -0.018, -0.085], [0.056, 0.042, 0.062], NO, 4).add(ball, 'shirt2', [0, -0.004, -0.148], [0.03, 0.018, 0.016], NO, 6)
  p.jaw.add(ball, 'extra', [0, 0.022, -0.08], [0.042, 0.026, 0.05], NO, 5)
  // Your hat, a size too big, crooked, with an ear out on each side and some hair at the front.
  const hat = new Piece(1).simple().add(padded([[0, 0.094], [0.05, 0.096], [0.1, 0.075], [0.135, 0.035]], 0, 0, 12), 'gloves', NO, ONE, NO, 5).add(padded([[-0.012, 0.101], [0.034, 0.104]], 0, 0, 12), 'extra', NO, ONE, NO, 6)
    .add(tube(0.079, 0.091, 0.022, 12), 'extra', [0, 0.083, 0], ONE, NO, 4).add(ball, 'extra', [0, 0.165, 0], [0.052, 0.052, 0.052], NO, 6)
  put(h, hat, [0.012, 0.058, 0.014], [0.12, 0, -0.3])
  for (const [x, r] of [[-0.02, 0.03], [0.022, 0.034]]) h.add(ball, 'jacket', [x, 0.054, -0.088], [r, r * 0.8, r * 0.8], NO, 4)
  for (const [j, s] of [['earFold', -1], ['earUp', 1]] as const) p[j].add(ball, 'jacket', [s * 0.035, 0.025, 0], [0.03, 0.09, 0.024], [0, 0, s * -0.95], 4).add(ball, 'boots', [s * 0.035, 0.023, -0.019], [0.015, 0.055, 0.012], [0, 0, s * -0.95], 6)
  both((s) => h.add(ball, 'extra', [s * 0.054, 0.014, -0.056], [0.042, 0.046, 0.034], NO, 5))
  eyes(h, 0.02, -0.084, 0.06, 0.028)
  lids(p.lids, 'extra', 0.02, -0.082, 0.06, 0.03)
  // A tail like a powder puff.
  p.tail1.add(bead, 'jacket', NO, [0.05, 0.05, 0.05], NO, 4).add(bead, 'jacket', [0, 0, 0.05], [0.055, 0.055, 0.055], NO, 4)
  for (const [side] of SIDES) {
    bone(p[`arm${side}`], 'jacket', 0.052, 0.036); bone(p[`fore${side}`], 'extra', 0.035, 0.03, 4)
    bone(p[`thigh${side}`], 'jacket', 0.06, 0.038); bone(p[`shin${side}`], 'extra', 0.036, 0.03, 4)
    for (const j of [`pawF${side}`, `pawH${side}`] as const) p[j].add(ball, 'dark', [0, -0.002, -0.01], [0.038, 0.031, 0.047], NO, 5)
  }
  return board(p)
}

export const REINDEER_DYES: Dyes = { jacket: '#8c5b45', extra: '#f3e2c6', boots: '#d79a6a', metal: '#d8423c', pack2: '#f0b23c', dark: '#2a1a2c', pack: '#345a9c' }
export const REINDEER_FRAME: Frame = { ...FRAME, neck: [0, 0.08, -0.21], head: [0, 0.145, -0.065], ear: [0.09, 0.02, 0.03], tail: [0, 0.06, 0.12], arm: [0.085, -0.05, -0.13], thigh: [0.085, -0.05, 0.05], tilt: 0 }
/** Norway. Four legs, four opinions. */
export function reindeer() {
  const p = empty()
  p.chest.add(ball, 'jacket', [0, 0, -0.03], [0.155, 0.14, 0.19], NO, 0)
  p.hips.add(ball, 'jacket', [0, 0, 0.03], [0.152, 0.137, 0.17], NO, 0)
  p.tail1.add(ball, 'extra', [0, 0.01, 0.01], [0.06, 0.062, 0.045], NO, 4)
  // A pale mane, a strap and a bell. Very quiet.
  p.ruff.add(ball, 'extra', [0, -0.01, 0], [0.13, 0.15, 0.115], [0.3, 0, 0], 2).add(tube(0.118, 0.128, 0.035, 12), 'metal', [0, 0.03, -0.015], ONE, [0.45, 0, 0], 5).add(ball, 'pack2', [0, -0.045, -0.125], [0.042, 0.045, 0.042], NO, 6)
  const h = p.head.add(ball, 'jacket', NO, [0.112, 0.105, 0.125], NO, 3).add(ball, 'jacket', [0, -0.026, -0.11], [0.074, 0.058, 0.08], NO, 3).add(ball, 'dark', [0, -0.018, -0.195], [0.042, 0.032, 0.024], NO, 5)
  p.jaw.add(ball, 'extra', [0, 0.018, -0.12], [0.064, 0.04, 0.054], NO, 4)
  both((s) => h.add(ball, 'boots', [s * 0.074, 0.016, -0.074], [0.046, 0.048, 0.034], NO, 4))
  eyes(h, 0.024, -0.103, 0.079, 0.027)
  lids(p.lids, 'boots', 0.024, -0.1, 0.079, 0.029)
  for (const [j, s] of [['earFold', -1], ['earUp', 1]] as const) p[j].add(ball, 'jacket', [s * 0.06, 0.01, 0], [0.068, 0.034, 0.03], [0, 0, s * 0.25], 4)
  // First antlers, still in velvet: two points each, and not the same ones.
  const rod = (a: P3, b: P3, r: number) => limb(h, 'boots', a, b, r, r * 0.85, 5)
  both((s) => {
    rod([s * 0.05, 0.08, 0.02], [s * 0.115, 0.215, 0.05], 0.028); rod([s * 0.115, 0.215, 0.05], [s * 0.1, s > 0 ? 0.32 : 0.28, 0.02], 0.025)
    rod([s * 0.095, 0.175, 0.04], [s * 0.18, s > 0 ? 0.225 : 0.25, 0.06], 0.023)
  })
  for (const [side] of SIDES) {
    bone(p[`arm${side}`], 'jacket', 0.06, 0.05); bone(p[`fore${side}`], 'jacket', 0.05, 0.045)
    bone(p[`thigh${side}`], 'jacket', 0.072, 0.054); bone(p[`shin${side}`], 'jacket', 0.054, 0.045)
    // Snow feet, wide and dark.
    for (const j of [`pawF${side}`, `pawH${side}`] as const) p[j].add(ball, 'extra', [0, 0.055, 0], [0.05, 0.03, 0.05], NO, 4).add(pillow(0.115, 0.07, 0.13), 'dark', [0, 0.003, -0.01], ONE, NO, 5)
  }
  return board(p)
}
