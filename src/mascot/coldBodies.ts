import { ball, bead, box, padded, Piece, pillow, tube, type P3 } from '../rider/cloth'
import { loud } from './dog'
import { both, chain, eyes, NO, put } from './drawn'
import { FRAME, type Frame } from './joints'
import { board, bone, empty, lids, ONE, SIDES, type Dyes } from './localBodies'

// The three from colder water, one rigid piece for every joint.

export const OTTER_DYES: Dyes = { jacket: '#7a4d3b', extra: '#eccfa6', metal: '#a78bd0', white: '#fff3dd', dark: '#24172a', pack: '#f0b23c', pack2: '#a78bd0' }
export const OTTER_FRAME: Frame = { ...FRAME, hips: [0, -0.15, 0.02], neck: [0, 0.2, 0], head: [0, 0.11, -0.02], ear: [0.135, 0.07, 0.04], tail: [0, -0.02, 0.1], arm: [0.105, 0.16, -0.02], thigh: [0.085, 0.02, -0.01], fore: 0.1, hind: 0.07, tilt: 0 }
/** Long, brown, and never without the clam. */
export function otter() {
  const p = empty()
  chain(p.chest, 'jacket', [[0, -0.13, 0.02, 0.165], [0, 0.02, 0, 0.138], [0, 0.18, -0.01, 0.1]], 0, 3)
  chain(p.chest, 'extra', [[0, -0.12, -0.06, 0.13], [0, 0.02, -0.065, 0.105], [0, 0.16, -0.045, 0.08]], 2, 3)
  // A neckerchief: from behind it is how you find the neck.
  p.ruff.add(tube(0.112, 0.125, 0.045, 12), 'metal', [0, 0.005, -0.005], ONE, [0.1, 0, 0], 5).add(tube(0.01, 0.07, 0.11, 4), 'metal', [0, -0.05, 0.105], [1, 1, 0.4], [Math.PI - 0.15, 0, 0], 6)
  const h = p.head.add(ball, 'jacket', NO, [0.155, 0.115, 0.13], NO, 3).add(ball, 'extra', [0, -0.035, -0.075], [0.115, 0.065, 0.068], NO, 4).add(ball, 'dark', [0, -0.002, -0.138], [0.036, 0.026, 0.02], NO, 5)
  both((s) => { for (const a of [-0.15, 0.2]) h.add(box, 'dark', [s * 0.115, -0.035 + a * 0.08, -0.095], [0.09, 0.009, 0.009], [0, s * 0.3, s * a], 6) })
  eyes(h, 0.03, -0.098, 0.068, 0.025)
  lids(p.lids, 'jacket', 0.03, -0.098, 0.068, 0.027)
  p.jaw.add(ball, 'dark', [0, 0.02, -0.09], [0.035, 0.026, 0.035], NO, 5)
  for (const j of ['earUp', 'earFold'] as const) p[j].add(ball, 'extra', NO, [0.042, 0.042, 0.026], NO, 4)
  for (const [side, s] of SIDES) {
    bone(p[`arm${side}`], 'jacket', 0.046, 0.04, 5); bone(p[`fore${side}`], 'jacket', 0.04, 0.036, 5)
    p[`pawF${side}`].add(ball, 'jacket', NO, [0.04, 0.036, 0.04], NO, 5)
    bone(p[`thigh${side}`], 'jacket', 0.07, 0.055); bone(p[`shin${side}`], 'jacket', 0.055, 0.045)
    p[`pawH${side}`].add(ball, 'jacket', [0, 0, -0.02], [0.06, 0.032, 0.095], [0, s * -0.3, 0], 5)
  }
  // The clam. It is not for sharing. It lives in the right hand, and the left one helps.
  const clam = new Piece(1).simple().add(ball, 'metal', NO, [0.1, 0.078, 0.042], NO, 6)
  for (const x of [-0.05, 0, 0.05]) for (const z of [-0.038, 0.038]) clam.add(box, 'white', [x, 0.004, z], [0.013, 0.09, 0.012], [0, 0, x * -6], 5)
  put(p.pawFR, clam, [-0.055, 0.01, -0.04], [-1, 0, 0])
  // A tail as thick as a leg, which is also what it leans on.
  chain(p.tail1, 'jacket', [[0, 0, 0, 0.08], [0, 0, 0.13, 0.068]], 4, 2)
  chain(p.tail2, 'jacket', [[0, 0, 0, 0.068], [0, 0, 0.13, 0.055]], 4, 2)
  chain(p.tail3, 'jacket', [[0, 0, 0, 0.055], [0, 0, 0.12, 0.032]], 4, 2)
  return board(p)
}

export const SEAL_DYES: Dyes = { extra: '#f6f3ee', jacket2: '#a9b3cd', metal: '#e0483e', pack2: '#ffd36b', dark: '#1f1a33' }
/** No ears: the bobble of the hat hangs where one would. */
export const SEAL_FRAME: Frame = { ...FRAME, hips: [0, -0.015, 0.08], neck: [0, 0.06, -0.11], head: [0, 0.14, -0.06], ear: [0, 0.195, 0.07], tail: [0, -0.03, 0.15], arm: [0.12, -0.06, -0.06], thigh: [0, 0, 0], fore: 0.06, tilt: 0 }
/** A winter pup. Mostly eyes, no legs, and no board either: it is one. */
export function seal() {
  const p = empty()
  chain(p.chest, 'extra', [[0, 0.03, -0.09, 0.17], [0, 0, 0.05, 0.185]], 0, 3)
  chain(p.hips, 'extra', [[0, 0, 0, 0.182], [0, -0.03, 0.14, 0.14]], 0, 3)
  chain(p.tail1, 'extra', [[0, 0, 0, 0.13], [0, 0, 0.15, 0.075]], 0, 3)
  both((s) => p.tail2.add(ball, 'jacket2', [s * 0.055, 0.005, 0.065], [0.045, 0.022, 0.09], [0, s * 0.5, 0], 5))
  const h = p.head.add(ball, 'extra', NO, [0.17, 0.155, 0.155], NO, 3)
  both((s) => {
    h.add(ball, 'extra', [s * 0.042, -0.05, -0.135], [0.052, 0.042, 0.04], NO, 4)
    h.add(ball, 'dark', [s * 0.078, 0.02, -0.132], [0.044, 0.05, 0.026], NO, 5).add(ball, 'white', [s * 0.078 - 0.014, 0.041, -0.155], [0.015, 0.015, 0.01], NO, 6)
    for (const [x, y] of [[0.055, -0.04], [0.07, -0.06]]) h.add(bead, 'dark', [s * x, y, -0.172], [0.008, 0.008, 0.006], NO, 5)
  })
  h.add(ball, 'dark', [0, -0.022, -0.175], [0.03, 0.022, 0.016], NO, 6)
  lids(p.lids, 'extra', 0.02, -0.128, 0.078, 0.042)
  p.jaw.add(ball, 'dark', [0, 0.005, -0.12], [0.034, 0.028, 0.034], NO, 6)
  // White on white: the hat is so nobody steps on it.
  h.add(padded([[0, 0.155], [0.045, 0.16], [0.05, 0.145], [0.1, 0.12], [0.14, 0.06]], 0, 0, 12), 'metal', [0, 0.07, 0.04], ONE, [0.25, 0, 0], 5).add(padded([[-0.012, 0.163], [0.04, 0.168]], 0, 0, 12), 'pack2', [0, 0.07, 0.04], ONE, [0.25, 0, 0], 6)
  p.earUp.add(ball, 'pack2', [0, 0.025, 0.01], [0.055, 0.055, 0.055], NO, 6)
  for (const [side, s] of SIDES) p[`pawF${side}`].add(ball, 'jacket2', [s * 0.03, 0.01, 0], [0.12, 0.028, 0.068], [0, s * 0.35, s * -0.12], 5)
  loud(p.voice)
  return p
}

export const CUB_DYES: Dyes = { extra: '#f7ecd6', shirt: '#fffaf0', boots: '#8a6f80', metal: '#3aa0c9', dark: '#24172a', pack: '#e0567a', pack2: '#fff3dd' }
export const CUB_FRAME: Frame = { ...FRAME, hips: [0, -0.05, 0], neck: [0, 0.17, -0.02], head: [0, 0.155, -0.02], ear: [0.125, 0.115, 0.02], tail: [0, -0.1, 0.16], arm: [0.145, 0.1, -0.05], thigh: [0.115, -0.07, -0.05], fore: 0.125, hind: 0.085, tilt: 0, scarf: [0.07, -0.015, 0.14] }
/** A small polar bear who thinks it is a big one, with a drink. */
export function cub() {
  const p = empty()
  p.chest.add(ball, 'extra', NO, [0.2, 0.225, 0.185], NO, 0).add(ball, 'shirt', [0, -0.02, -0.085], [0.145, 0.16, 0.122], NO, 2)
  p.tail1.add(ball, 'extra', NO, [0.045, 0.045, 0.04], NO, 4)
  // The scarf has one end, and the end has the wind.
  p.ruff.add(tube(0.15, 0.165, 0.065, 12), 'metal', [0, -0.005, -0.005], [1, 1, 0.95], [0.1, 0, 0], 5)
  p.tail3.add(pillow(0.09, 0.035, 0.3), 'metal', [0, 0, 0.14], ONE, NO, 6)
  const h = p.head.add(ball, 'extra', NO, [0.165, 0.145, 0.145], NO, 3).add(ball, 'shirt', [0, -0.03, -0.125], [0.078, 0.056, 0.075], NO, 5).add(ball, 'dark', [0, -0.008, -0.196], [0.04, 0.03, 0.02], NO, 6)
  eyes(h, 0.032, -0.128, 0.072, 0.027)
  lids(p.lids, 'extra', 0.032, -0.124, 0.072, 0.029)
  // A roar, with a blue tongue. Guess why.
  p.jaw.add(ball, 'dark', [0, 0.005, -0.1], [0.064, 0.05, 0.062], NO, 6).add(ball, 'metal', [0, -0.018, -0.13], [0.046, 0.026, 0.05], [0.2, 0, 0], 4)
  for (const j of ['earUp', 'earFold'] as const) p[j].add(ball, 'extra', NO, [0.052, 0.052, 0.032], NO, 4).add(ball, 'shirt', [0, -0.003, -0.022], [0.03, 0.03, 0.02], NO, 6)
  for (const [side] of SIDES) {
    bone(p[`arm${side}`], 'extra', 0.072, 0.063, 4); bone(p[`fore${side}`], 'extra', 0.063, 0.056, 4)
    // A paw held up shows its sole.
    p[`pawF${side}`].add(ball, 'extra', NO, [0.06, 0.055, 0.062], NO, 4).add(ball, 'boots', [0, -0.048, -0.01], [0.032, 0.018, 0.032], NO, 6)
    bone(p[`thigh${side}`], 'extra', 0.09, 0.08); bone(p[`shin${side}`], 'extra', 0.08, 0.07)
    const foot = p[`pawH${side}`].add(ball, 'extra', [0, 0.015, -0.02], [0.072, 0.055, 0.082], NO, 5).add(ball, 'boots', [0, 0.01, -0.098], [0.034, 0.028, 0.014], NO, 6)
    for (const x of [-0.038, 0, 0.038]) foot.add(bead, 'boots', [x, 0.05, -0.082], [0.014, 0.014, 0.012], NO, 6)
  }
  // The drink: a paper cup, blue ice in a heap, a straw. Upright when the paw is up, and the paw is always up.
  const cup = new Piece(1).simple().add(tube(0.058, 0.04, 0.11, 9), 'pack', NO, ONE, NO, 6).add(tube(0.061, 0.061, 0.018, 9), 'white', [0, 0.05, 0], ONE, NO, 5).add(ball, 'metal', [0, 0.066, 0], [0.056, 0.05, 0.056], NO, 4).add(tube(0.009, 0.009, 0.11, 5), 'pack', [0.02, 0.13, 0.01], ONE, [0, 0, -0.3], 6)
  const turn = (y: number, z: number): P3 => [0, y * Math.cos(-1.3) - z * Math.sin(-1.3), y * Math.sin(-1.3) + z * Math.cos(-1.3)]
  put(p.pawFR, cup, turn(0.085, -0.01), [-1.3, 0, 0])
  return board(p)
}
