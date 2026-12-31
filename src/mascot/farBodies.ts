import { TorusGeometry } from 'three'
import { ball, bead, box, padded, Piece, pillow, tube, type Slot } from '../rider/cloth'
import { both, chain, eyes, limb, NO, put } from './drawn'
import { FRAME, type Frame } from './joints'
import { board, bone, empty, lids, ONE, SIDES, type Dyes } from './localBodies'

// A tortoise, a rabbit and a hen, one rigid piece for every joint. None of them has any business on a mountain.

export const TORTOISE_DYES: Dyes = { jacket: '#e0483e', extra: '#fff3dd', metal: '#f0b23c', boots: '#6e4a3a', shirt: '#d9cf94', shirt2: '#a3b45f', dark: '#24172a', pack: '#4b3a72', pack2: '#f0b23c' }
export const TORTOISE_FRAME: Frame = { ...FRAME, hips: [0, 0, 0.02], neck: [0, -0.01, -0.2], head: [0, 0.165, -0.28], ear: [0, 0, 0], tail: [0, -0.05, 0.32], arm: [0.17, -0.04, -0.17], thigh: [0.17, -0.04, 0.19], fore: 0.07, hind: 0.07, tilt: 0, sway: 0, pole: true }
/** Sixty years of waiting to go fast, under a knitted cover. */
export function tortoise() {
  const p = empty()
  // The cover, in rings of wool from the rim to the bobble.
  const wide = (k: number) => 0.27 * Math.cos(k * 1.45)
  const high = (k: number) => 0.27 * Math.sin(k * 1.5)
  const wool: Slot[] = ['jacket', 'extra', 'metal', 'jacket', 'extra', 'metal']
  wool.forEach((slot, i) => { const [a, b] = [i / 6, (i + 1) / 6]; p.chest.add(padded([[high(a), wide(a) + 0.012], [high(b), wide(b) + 0.01]], 0, 0, 13), slot, [0, 0, 0.02], [1, 1, 1.16], NO, i % 2 ? 3 : 0) })
  p.chest.add(ball, 'extra', [0, 0.3, 0.02], [0.06, 0.06, 0.06], NO, 5)
  // The rim of the real shell.
  p.chest.add(pillow(0.58, 0.075, 0.68, 0.3), 'boots', [0, -0.015, 0.02], ONE, NO, 4).add(ball, 'shirt', [0, -0.035, 0.02], [0.23, 0.05, 0.28], NO, 2)
  for (const [side] of SIDES) for (const j of [`arm${side}`, `thigh${side}`, `fore${side}`, `shin${side}`] as const) bone(p[j], 'shirt2', 0.062, 0.056, 5)
  for (const [side] of SIDES) for (const j of [`pawF${side}`, `pawH${side}`] as const) p[j].add(ball, 'shirt2', NO, [0.062, 0.042, 0.068], NO, 5)
  p.tail1.add(tube(0, 0.03, 0.09, 5), 'shirt2', [0, 0, 0.03], ONE, [1.9, 0, 0], 5)
  chain(p.ruff, 'shirt2', [[0, 0, 0, 0.066], [0, 0.06, -0.15, 0.058], [0, 0.145, -0.25, 0.056]], 5, 4)
  const h = p.head.add(ball, 'shirt2', NO, [0.095, 0.082, 0.112], NO, 3).add(box, 'dark', [0, -0.022, -0.114], [0.07, 0.01, 0.014], NO, 6)
  p.jaw.add(ball, 'shirt', [0, 0.035, -0.02], [0.07, 0.036, 0.075], NO, 4)
  eyes(h, 0.034, -0.072, 0.056, 0.025)
  // Lids like an old man's: they come down first, and everything else follows.
  lids(p.lids, 'shirt2', 0.034, -0.07, 0.056, 0.027)
  return board(p)
}

export const RABBIT_DYES: Dyes = { jacket: '#e6bd8f', extra: '#fff6e6', boots: '#e58a8a', dark: '#24172a', pack: '#7fb59a', pack2: '#fff3dd' }
export const RABBIT_FRAME: Frame = { ...FRAME, hips: [0, -0.05, 0.12], neck: [0, 0.09, -0.04], head: [0, 0.13, -0.03], ear: [0.095, 0.1, 0.02], tail: [0, -0.03, 0.2], arm: [0.07, -0.05, -0.07], thigh: [0.12, -0.03, 0.03], fore: 0.09, hind: 0.08, tilt: 0, open: 0.3 }
/** All ears, in the colour of the rest of it. */
export function rabbit() {
  const p = empty()
  p.chest.add(ball, 'jacket', NO, [0.125, 0.135, 0.125], NO, 0).add(ball, 'extra', [0, -0.03, -0.05], [0.1, 0.12, 0.09], NO, 2)
  p.hips.add(ball, 'jacket', NO, [0.17, 0.165, 0.2], NO, 0)
  p.tail1.add(ball, 'extra', [0, 0, 0.015], [0.075, 0.075, 0.065], NO, 5)
  const h = p.head.add(ball, 'jacket', NO, [0.135, 0.125, 0.135], NO, 3).add(ball, 'extra', [0, -0.04, -0.105], [0.066, 0.05, 0.045], NO, 4).add(ball, 'boots', [0, -0.013, -0.148], [0.024, 0.017, 0.014], NO, 6)
  eyes(h, 0.02, -0.095, 0.083, 0.032)
  lids(p.lids, 'jacket', 0.02, -0.092, 0.083, 0.033)
  p.jaw.add(ball, 'dark', [0, 0.02, -0.095], [0.026, 0.024, 0.03], NO, 5)
  // Flat, narrow at the root and round at the end. They grow hanging down; the wind does the rest.
  for (const [j, s] of [['earFold', -1], ['earUp', 1]] as const) {
    const ear = new Piece(1).simple().add(padded([[0, 0.03], [0.05, 0.05], [0.16, 0.074], [0.24, 0.07], [0.29, 0.045], [0.305, 0.015]], 0, 0, 10), 'jacket', NO, [1, 1, 0.42], NO, 4)
    put(p[j].add(ball, 'jacket', NO, [0.05, 0.04, 0.042], NO, 4), ear, [s * 0.034, 0.01, 0], [0.12, s * 1.15, Math.PI + s * 0.12])
  }
  for (const [side] of SIDES) {
    bone(p[`arm${side}`], 'jacket', 0.045, 0.04, 4); bone(p[`fore${side}`], 'jacket', 0.04, 0.036, 4)
    p[`pawF${side}`].add(ball, 'extra', [0, 0, -0.015], [0.04, 0.032, 0.055], NO, 5)
    p[`thigh${side}`].add(ball, 'jacket', [0, -0.05, 0], [0.07, 0.115, 0.115], NO, 3); bone(p[`shin${side}`], 'jacket', 0.05, 0.042)
    p[`pawH${side}`].add(ball, 'jacket', [0, 0, -0.05], [0.05, 0.034, 0.12], NO, 5)
  }
  return board(p)
}

export const HEN_DYES: Dyes = { jacket: '#b4532f', jacket2: '#efc083', metal: '#f0b23c', boots: '#d8323c', shirt: '#3aa79b', shirt2: '#e8577d', white: '#fffaf0', dark: '#24172a', pack: '#5b4a8c', pack2: '#fffaf0' }
/** Whatever the body leans, the neck takes back: the head stays exactly where it was. */
export const HEN_FRAME: Frame = { ...FRAME, hips: [0, 0, 0], neck: [0, 0.07, -0.13], head: [0, 0.245, -0.035], ear: [0, 0, 0], tail: [0, 0.08, 0.17], arm: [0.14, 0.08, -0.02], thigh: [0.075, -0.11, 0.02], fore: 0.11, hind: 0.085, tilt: 0, sway: -1, pole: true }
/** Pearls, a silk scarf, dark glasses, and an opinion. */
export function hen() {
  const p = empty()
  p.chest.add(ball, 'jacket', [0, 0, 0.03], [0.175, 0.165, 0.22], [0.15, 0, 0], 0).add(ball, 'jacket', [0, 0.01, -0.11], [0.135, 0.145, 0.12], NO, 0)
  // Lace: rows of pale feathers on the breast.
  for (const [y, n] of [[0.07, 3], [0, 4], [-0.07, 3]]) for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.42; p.chest.add(ball, 'jacket2', [Math.sin(a) * 0.14, y, -0.11 - Math.cos(a) * 0.108], [0.028, 0.03, 0.013], [0, -a, 0], 4) }
  // A tail that stands up like a fan.
  for (const a of [-0.55, -0.28, 0, 0.28, 0.55]) p.tail1.add(ball, a % 0.55 ? 'jacket2' : 'jacket', [Math.sin(a) * 0.13, 0.1 - Math.abs(a) * 0.05, 0.07], [0.05, 0.145, 0.03], [0.55, 0, -a], a % 0.55 ? 4 : 5)
  // The neck, and twelve pearls round it.
  chain(p.ruff, 'jacket', [[0, 0, -0.01, 0.105], [0, 0.12, -0.04, 0.08], [0, 0.225, -0.04, 0.078]], 3, 4)
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.ruff.add(bead, 'white', [Math.sin(a) * 0.098, 0.085 - Math.cos(a) * 0.022, -0.028 - Math.cos(a) * 0.092], [0.021, 0.021, 0.021], NO, 6) }
  const h = p.head.add(ball, 'jacket', NO, [0.09, 0.085, 0.092], NO, 3).add(tube(0, 0.036, 0.085, 5), 'metal', [0, 0, -0.11], [1, 0.9, 1], [-Math.PI / 2 - 0.05, 0, 0], 5)
  p.jaw.add(tube(0, 0.026, 0.06, 5), 'metal', [0, 0.05, -0.065], [1, 0.9, 1], [-Math.PI / 2 - 0.3, 0, 0], 5)
  both((s) => h.add(ball, 'boots', [s * 0.024, -0.065, -0.09], [0.024, 0.042, 0.02], NO, 6)
    // Glasses that turn up at the corners. Nobody has seen the eyes since 1962, so nobody knows when she sleeps.
    .add(ball, 'dark', [s * 0.05, 0.024, -0.077], [0.044, 0.034, 0.02], [0, s * -0.5, s * 0.25], 6).add(box, 'dark', [s * 0.088, 0.048, -0.051], [0.045, 0.018, 0.018], [0, s * -0.7, s * 0.5], 6).add(bead, 'white', [s * 0.05 - 0.014, 0.036, -0.096], [0.012, 0.009, 0.007], NO, 5))
  // The scarf, tied at the back, with the comb coming through the top. The ends blow up and down with the ears of others.
  h.add(ball, 'shirt', [0, 0.012, 0.027], [0.105, 0.098, 0.096], NO, 2).add(ball, 'shirt', [0, -0.055, 0.113], [0.03, 0.028, 0.026], NO, 5)
  for (const [z, r] of [[-0.04, 0.034], [0.01, 0.044], [0.065, 0.036]]) h.add(ball, 'boots', [0, 0.107 + r * 0.4, z], [0.022, r * 1.15, r * 0.85], NO, 5)
  both((s) => h.add(tube(0.012, 0.045, 0.13, 4), 'shirt', [s * 0.035, -0.11, 0.14], [1, 1, 0.35], [Math.PI - 0.5, 0, s * 0.3], 6))
  for (const [side] of SIDES) {
    // A wing folds in half: two flat feathers' worth.
    p[`arm${side}`].add(ball, 'jacket2', [0, -0.07, 0.01], [0.042, 0.115, 0.115], NO, 5)
    p[`fore${side}`].add(ball, 'jacket2', [0, -0.06, 0.02], [0.034, 0.11, 0.09], NO, 5)
    p[`thigh${side}`].add(ball, 'jacket', [0, -0.03, 0], [0.055, 0.07, 0.06], NO, 3)
    limb(p[`thigh${side}`], 'metal', [0, -0.06, 0], [0, -0.155, 0], 0.024, 0.022, 5); limb(p[`shin${side}`], 'metal', NO, [0, -0.155, 0], 0.022, 0.02, 5)
    for (const a of [-0.5, 0, 0.5]) p[`pawH${side}`].add(box, 'metal', [Math.sin(a) * 0.045, -0.016, -Math.cos(a) * 0.05], [0.024, 0.026, 0.1], [0, -a, 0], 6)
  }
  // The handbag. What's in it is her business.
  const bag = new Piece(1).simple().add(pillow(0.065, 0.1, 0.14, 0.75), 'shirt2', NO, ONE, NO, 6).add(new TorusGeometry(0.045, 0.01, 4, 10), 'metal', [0, 0.065, 0], ONE, [0, Math.PI / 2, 0], 5).add(bead, 'metal', [0.034, 0.018, 0], [0.012, 0.016, 0.016], NO, 4)
  put(p.pawFR, bag, [0.035, -0.041, 0.08], [-0.9, 0, 0])
  return board(p)
}
