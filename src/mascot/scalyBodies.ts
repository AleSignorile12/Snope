import { TorusGeometry } from 'three'
import { ball, bead, box, pillow, tube } from '../rider/cloth'
import { both, chain, NO } from './drawn'
import { FRAME, type Frame } from './joints'
import { board, bone, empty, lids, ONE, SIDES, type Dyes } from './localBodies'

// A gecko and a small dino, one rigid piece for every joint.

export const GECKO_DYES: Dyes = { jacket: '#86b53c', jacket2: '#e88a3a', metal: '#7a3f8f', extra: '#f7e6b0', boots: '#f08a98', pack2: '#ffd34a', dark: '#1f1a33', pack: '#e0483e' }
export const GECKO_FRAME: Frame = { ...FRAME, hips: [0, 0, 0.07], neck: [0, 0.03, -0.17], head: [0, 0.075, -0.09], ear: [0, 0, 0], tail: [0, -0.01, 0.12], arm: [0.075, -0.01, -0.13], thigh: [0.075, -0.02, 0.08], fore: 0.11, hind: 0.1, tilt: 0 }
/** Sticks to everything. Cold, so: a jumper. */
export function gecko() {
  const p = empty()
  chain(p.chest, 'metal', [[0, 0, 0.04, 0.122], [0, 0.015, -0.14, 0.098]], 0, 3)
  chain(p.hips, 'metal', [[0, 0, -0.03, 0.122], [0, -0.005, 0.1, 0.108]], 0, 3)
  // Two stripes round the jumper.
  p.chest.add(tube(0.121, 0.121, 0.035, 12), 'extra', [0, 0.008, -0.06], ONE, [Math.PI / 2, 0, 0], 4)
  p.hips.add(tube(0.128, 0.128, 0.035, 12), 'extra', [0, 0, 0.02], ONE, [Math.PI / 2, 0, 0], 4)
  for (const [side] of SIDES) {
    bone(p[`arm${side}`], 'metal', 0.05, 0.042); bone(p[`fore${side}`], 'jacket', 0.037, 0.03, 4)
    bone(p[`thigh${side}`], 'jacket', 0.05, 0.042); bone(p[`shin${side}`], 'jacket', 0.038, 0.032, 4)
    // Fingers with round ends: they hold on to anything.
    for (const j of [`pawF${side}`, `pawH${side}`] as const) for (const a of [-1, -0.35, 0.35, 1]) p[j].add(ball, 'jacket2', [Math.sin(a) * 0.068, -0.008, -Math.cos(a) * 0.066], [0.03, 0.018, 0.03], NO, 5)
  }
  const h = p.head.add(ball, 'jacket', NO, [0.15, 0.092, 0.135], NO, 3).add(ball, 'jacket', [0, -0.022, -0.1], [0.108, 0.06, 0.08], NO, 3).add(box, 'dark', [0, -0.032, -0.174], [0.12, 0.011, 0.014], NO, 6)
  p.jaw.add(ball, 'extra', [0, 0.02, -0.045], [0.105, 0.045, 0.09], NO, 4)
  both((s) => h.add(ball, 'jacket', [s * 0.098, 0.062, -0.03], [0.064, 0.064, 0.06], NO, 4).add(ball, 'pack2', [s * 0.112, 0.07, -0.062], [0.05, 0.053, 0.04], NO, 5).add(ball, 'dark', [s * 0.114, 0.07, -0.098], [0.015, 0.042, 0.012], NO, 6).add(bead, 'white', [s * 0.114 - 0.017, 0.092, -0.1], [0.011, 0.011, 0.008], NO, 5))
  for (const [x, z] of [[0, 0.07], [-0.05, 0.02], [0.05, 0.03]]) h.add(ball, 'jacket2', [x, 0.082, z], [0.024, 0.016, 0.026], NO, 6)
  lids(p.lids, 'jacket', 0.07, -0.062, 0.112, 0.05)
  // No goggles needed: it has a tongue. It comes out where others have a voice, all the way up to its own right eye.
  chain(p.voice, 'boots', [[0.02, 0.012, 0.03, 0.022], [0.1, 0.02, 0.018, 0.022], [0.15, 0.07, 0.05, 0.022], [0.135, 0.125, 0.09, 0.026]], 6, 3)
  // A fat tail with rings.
  chain(p.tail1, 'jacket', [[0, 0, 0, 0.09], [0, 0, 0.13, 0.084]], 4, 3); chain(p.tail2, 'jacket', [[0, 0, 0, 0.084], [0, 0, 0.13, 0.064]], 4, 3); chain(p.tail3, 'jacket', [[0, 0, 0, 0.064], [0, 0, 0.13, 0.032]], 4, 3)
  for (const [j, r] of [['tail1', 0.095], ['tail2', 0.082], ['tail3', 0.056]] as const) p[j].add(ball, 'jacket2', [0, 0, 0.06], [r, r, r * 0.4], NO, 5)
  return board(p, false)
}

export const DINO_DYES: Dyes = { jacket: '#7d9a4a', jacket2: '#f0b23c', extra: '#f3ecdb', boots: '#6a3340', white: '#fffaf0', dark: '#24172a', pack: '#c8503c', pack2: '#f3ecdb' }
export const DINO_FRAME: Frame = { ...FRAME, hips: [0, -0.1, 0.06], neck: [0, 0.15, -0.045], head: [0, 0.135, -0.025], ear: [0, 0, 0], tail: [0, -0.03, 0.1], arm: [0.1, 0.07, -0.08], thigh: [0.12, 0, -0.01], fore: 0.06, hind: 0.085, tilt: 0 }
/** Moss green and gold, like the suit. Do not tell it about the suit. */
export function dino() {
  const p = empty()
  chain(p.chest, 'jacket', [[0, -0.1, 0.06, 0.165], [0, 0.02, 0.01, 0.145], [0, 0.14, -0.04, 0.1]], 0, 2)
  p.chest.add(ball, 'jacket2', [0, -0.05, -0.065], [0.125, 0.155, 0.11], [0.2, 0, 0], 2)
  for (const [y, z] of [[-0.1, -0.176], [-0.03, -0.172]]) p.chest.add(box, 'jacket', [0, y, z], [0.16, 0.012, 0.02], NO, 4)
  for (const [side] of SIDES) {
    p[`thigh${side}`].add(ball, 'jacket', [0, -0.03, 0.01], [0.085, 0.12, 0.11], NO, 3); bone(p[`shin${side}`], 'jacket', 0.06, 0.055)
    p[`pawH${side}`].add(pillow(0.12, 0.065, 0.17), 'jacket', [0, 0, -0.03], ONE, NO, 5)
    for (const d of [-0.035, 0, 0.035]) p[`pawH${side}`].add(ball, 'extra', [d, -0.012, -0.115], [0.016, 0.018, 0.022], NO, 6)
    // Arms that reach nothing at all.
    bone(p[`arm${side}`], 'jacket', 0.034, 0.03, 5); bone(p[`fore${side}`], 'jacket', 0.03, 0.027, 5)
    p[`pawF${side}`].add(ball, 'extra', [0, -0.006, -0.012], [0.024, 0.022, 0.024], NO, 6)
  }
  const h = p.head.add(ball, 'jacket', NO, [0.14, 0.128, 0.135], NO, 3).add(pillow(0.2, 0.125, 0.2, 0.35), 'jacket', [0, -0.03, -0.13], ONE, NO, 3)
  p.jaw.add(pillow(0.185, 0.05, 0.19, 0.35), 'jacket2', [0, -0.018, -0.08], ONE, NO, 4)
  both((s) => {
    h.add(ball, 'dark', [s * 0.036, 0.018, -0.222], [0.011, 0.011, 0.01], NO, 5)
    for (const [x, z] of [[0.035, -0.222], [0.082, -0.18]]) h.add(tube(0.017, 0, 0.035, 4), 'white', [s * x, -0.078, z], ONE, NO, 6)
    // Reading glasses, for the lift map.
    h.add(ball, 'white', [s * 0.07, 0.052, -0.102], [0.04, 0.042, 0.03], NO, 5).add(ball, 'dark', [s * 0.067, 0.05, -0.126], [0.02, 0.026, 0.014], NO, 4)
    h.add(new TorusGeometry(0.052, 0.0105, 3, 12), 'boots', [s * 0.07, 0.05, -0.138], ONE, NO, 6).add(box, 'boots', [s * 0.128, 0.055, -0.075], [0.012, 0.014, 0.12], NO, 6)
  })
  h.add(box, 'boots', [0, 0.056, -0.142], [0.045, 0.014, 0.014], NO, 6)
  lids(p.lids, 'jacket', 0.05, -0.1, 0.069, 0.036)
  // Plates from the head to the tail, gold like the suit's.
  const plate = (j: 'head' | 'chest' | 'tail1' | 'tail2', y: number, z: number, high: number, turn: number) => p[j].add(tube(0, high * 0.55, high, 4), 'jacket2', [0, y, z], [0.95, 1, 1], [turn, 0, 0], 6)
  plate('head', 0.155, 0.05, 0.13, 0.35); plate('head', 0.06, 0.165, 0.15, 1.05); plate('chest', 0.19, 0.14, 0.2, 1.25); plate('chest', 0.035, 0.24, 0.21, 1.15)
  plate('tail1', 0.13, 0.11, 0.15, 0.2); plate('tail2', 0.085, 0.07, 0.12, 0.2)
  chain(p.tail1, 'jacket', [[0, 0, 0, 0.125], [0, 0, 0.17, 0.085]], 4, 3); chain(p.tail2, 'jacket', [[0, 0, 0, 0.085], [0, 0, 0.17, 0.05]], 4, 3); chain(p.tail3, 'jacket', [[0, 0, 0, 0.05], [0, 0, 0.14, 0.024]], 4, 3)
  return board(p)
}
