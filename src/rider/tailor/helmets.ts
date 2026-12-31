import { ball, box, padded, tube, type Piece } from '../cloth'
import { brow, shell } from './forms'
import type { At } from './head'

const top = () => 1
const sides = [-1, 1]

/** A riding helmet: shell, rim, padding, vents and a strap under the chin. */
export function helmet(p: Piece, r: number, at: At, vents = true, low = brow, rim = true) {
  p.add(shell(r * 1.02, top, (a) => brow(a) - 0.05, 5), 'dark').add(shell(r * 1.09, top, low, 5, 24), 'head')
  if (rim) p.add(shell(r * 1.12, (a) => low(a) + 0.13, (a) => low(a) - 0.02, 1), 'head2')
  for (const s of sides) p.add(ball, 'dark', at(s * 0.95, -0.46, 0.02), at(0.2, 0.34, 0.34)).add(box, 'dark', at(s * 0.66, -0.82, -0.32), at(0.1, 0.62, 0.14), [0.4, 0, s * -0.55])
  if (rim) for (const s of sides) p.add(box, 'dark', at(s * 1.05, 0, 0.3), at(0.1, 0.12, 0.12)).add(box, 'dark', at(s * 0.98, 0, 0.52), at(0.1, 0.12, 0.12))
  // Air slots over the top, front and back, lying on the shell.
  if (vents) for (const [tilt, long] of [[0.85, 0.44], [0.2, 0.5], [-0.5, 0.36]]) for (const x of [-0.42, 0, 0.42]) {
    const out = Math.sqrt(1.1 ** 2 - x * x)
    p.add(box, 'dark', at(x, Math.cos(tilt) * out, Math.sin(tilt) * out), at(0.17, 0.05, long), [tilt, 0, -x])
  }
}

/** Every helmet by name. at() counts in heads; the face is at minus z. */
export const HELMETS: Record<string, (p: Piece, r: number, at: At) => void> = {
  helmet,
  racer: (p, r, at) => {
    // Closed in front, with a chin.
    helmet(p, r, at, false)
    p.add(shell(r * 1.2, (a) => -0.42 - 0.3 * (1 - Math.max(0, Math.cos(a))), () => -0.86, 2), 'head').add(box, 'head2', at(0, 1.06, 0.1), at(0.4, 0.1, 1.5))
  },
  mohawk: (p, r, at) => {
    helmet(p, r, at, false)
    for (let i = 0; i < 6; i++) { const a = -0.9 + i * 0.5; p.add(tube(0, r * 0.36, r * 0.86, 5), 'head2', at(0, Math.cos(a) * 1.32, Math.sin(a) * 1.32), [0.7, 1, 1], [a, 0, 0]) }
  },
  shark: (p, r, at) => {
    helmet(p, r, at, false)
    p.add(tube(0, r * 0.95, r * 1.3, 3), 'head', at(0, 1.42, 0.3), [0.3, 1, 1], [0.5, 0, 0]).add(tube(0, r * 0.4, r * 0.7, 3), 'head', at(0, 0.0, 1.34), [0.3, 1, 1], [1.9, 0, 0])
    for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) p.add(tube(r * 0.15, 0, r * 0.26, 4), 'white', at(x, 0.24, -1.06 + x * x * 0.4))
  },
  skate: (p, r, at) => {
    // Cut straight round, low at the back, with round holes.
    const low = (a: number) => (Math.cos(a) > 0.3 ? 0.26 : -0.06)
    helmet(p, r, at, false, low, false)
    p.add(shell(r * 1.12, (a) => low(a) + 0.1, (a) => low(a) - 0.02, 1, 24), 'head2')
    for (const [x, y, z] of [[0.36, 0.98, -0.34], [0.36, 0.98, 0.34], [0, 0.7, 0.86], [0.44, 0.68, 0.76]]) for (const s of x ? sides : [1]) p.add(ball, 'dark', at(s * x, y, z), at(0.13, 0.13, 0.13))
  },
  aero: (p, r, at) => {
    // A drop of water, pointing back.
    helmet(p, r, at, false)
    p.add(tube(r * 0.1, r * 0.98, r * 1.5, 12), 'head', at(0, 0.24, 1.02), [1, 1, 0.8], [Math.PI / 2 + 0.22, 0, 0]).add(box, 'head2', at(0, 1.07, 0.36), at(0.26, 0.08, 1.5), [0.32, 0, 0])
    for (const s of sides) p.add(box, 'dark', at(s * 0.46, 1.02, -0.2), at(0.1, 0.06, 0.6), [-0.2, 0, s * -0.42])
  },
  pilot: (p, r, at) => {
    // The visor is pushed up over the brow, on its rails.
    helmet(p, r, at, false)
    p.add(shell(r * 1.2, (a) => (Math.cos(a) > 0.25 ? 0.86 : 0.4), (a) => (Math.cos(a) > 0.25 ? 0.38 : 0.4), 3, 24), 'head2').add(box, 'dark', at(0, 1.08, -0.1), at(0.14, 0.12, 1.2))
    for (const s of sides) p.add(tube(r * 0.4, r * 0.4, r * 0.2, 10), 'head', at(s * 1.06, -0.12, 0.06), [1, 1, 1], [0, 0, Math.PI / 2]).add(tube(r * 0.2, r * 0.2, r * 0.1, 8), 'head2', at(s * 1.2, -0.12, 0.06), [1, 1, 1], [0, 0, Math.PI / 2])
  },
  hardhat: (p, r, at) => {
    p.add(shell(r * 1.14, top, () => 0.2, 5, 20), 'head').add(tube(r * 1.22, r * 1.24, r * 0.1, 18), 'head', at(0, 0.22, 0)).add(tube(r * 0.86, r * 0.9, r * 0.1, 14), 'head', at(0, 0.2, -0.62), [1, 1, 0.9], [0.12, 0, 0]).add(tube(r * 1.17, r * 1.17, r * 0.12, 18), 'head2', at(0, 0.36, 0))
    for (const x of [-0.34, 0, 0.34]) p.add(shell(r * 1.2, top, () => 0.34, 5, 4), 'head', at(x, 0, 0), [0.12, 1, 1])
    p.add(box, 'white', at(0, 0.66, -1.06), at(0.3, 0.26, 0.12), [-0.5, 0, 0])
  },
  viking: (p, r, at) => {
    p.add(shell(r * 1.12, top, () => 0.14, 5, 20), 'head').add(tube(r * 1.14, r * 1.16, r * 0.26, 18), 'head2', at(0, 0.24, 0))
    // A strip of metal over the crown, front to back.
    for (const a of [-1.1, -0.73, -0.37, 0, 0.37, 0.73, 1.1]) p.add(box, 'head2', at(0, Math.cos(a) * 1.12, Math.sin(a) * 1.12), at(0.24, 0.12, 0.46), [a, 0, 0])
    for (const s of sides) p.add(tube(r * 0.24, r * 0.32, r * 0.5, 8), 'white', at(s * 1.26, 0.52, 0), [1, 1, 1], [0, 0, s * -1.15]).add(tube(r * 0.15, r * 0.24, r * 0.5, 8), 'white', at(s * 1.6, 0.84, 0), [1, 1, 1], [0, 0, s * -0.45]).add(tube(0, r * 0.15, r * 0.5, 8), 'white', at(s * 1.68, 1.28, 0), [1, 1, 1], [0, 0, s * 0.1])
  },
  knight: (p, r, at) => {
    // The visor is up, and a feather flies behind.
    helmet(p, r, at, false)
    p.add(shell(r * 1.22, (a) => (Math.cos(a) > 0.1 ? 0.84 : 0.3), (a) => (Math.cos(a) > 0.1 ? 0.36 : 0.3), 3, 20), 'head')
    for (const x of [-0.45, -0.15, 0.15, 0.45]) p.add(box, 'dark', at(x, 0.66, -1.02 + x * x * 0.5), at(0.1, 0.34, 0.12), [-0.6, 0, 0])
    for (const [y, z, k] of [[1.3, 0.1, 0.24], [1.46, 0.46, 0.3], [1.36, 0.88, 0.32], [1.04, 1.26, 0.28], [0.62, 1.48, 0.22]]) p.add(ball, 'head2', at(0, y, z), at(k * 0.7, k, k * 1.1))
  },
  astronaut: (p, r, at) => {
    // A big round one, open in front, with a ring and lamps.
    const open = (a: number) => (Math.cos(a) > 0.42 ? 0.52 : -0.82)
    p.add(shell(r * 1.34, top, open, 7, 28), 'head').add(shell(r * 1.22, top, (a) => open(a) - 0.02, 7, 28), 'dark').add(shell(r * 1.38, (a) => (Math.cos(a) > 0.36 ? 0.62 : 0.5), (a) => (Math.cos(a) > 0.36 ? 0.5 : 0.5), 1, 28), 'head2').add(tube(r * 0.82, r * 0.9, r * 0.2, 18), 'head2', at(0, -1.06, 0.06))
    for (const s of sides) p.add(box, 'head2', at(s * 1.34, 0.24, 0.1), at(0.24, 0.5, 0.42)).add(ball, 'metal', at(s * 1.36, 0.28, -0.16), at(0.14, 0.14, 0.1))
    p.add(box, 'head2', at(0, 0.1, 1.34), at(0.7, 0.5, 0.14)).add(box, 'head', at(0, 0.1, 1.42), at(0.4, 0.2, 0.08))
  },
  unicorn: (p, r, at) => {
    helmet(p, r, at, false)
    p.add(tube(0, r * 0.2, r * 1.05, 7), 'metal', at(0, 1.32, -0.72), [1, 1, 1], [-0.5, 0, 0])
    for (const s of sides) p.add(tube(0, r * 0.22, r * 0.46, 4), 'head', at(s * 0.6, 1.12, -0.2), [1, 1, 0.6], [-0.1, 0, s * -0.3])
    for (let i = 0; i < 7; i++) { const a = -0.25 + i * 0.4; p.add(ball, 'head2', at(i % 2 ? 0.12 : -0.1, Math.cos(a) * 1.16, Math.sin(a) * 1.16), at(0.24, 0.24, 0.3), [a, 0, 0]) }
  },
  egg: (p, r, at) => {
    // Broken along a jagged line.
    const crack = (a: number) => (Math.cos(a) > 0.3 ? 0.36 : 0.02) + (Math.round((a / Math.PI) * 12) % 2 ? 0.16 : 0)
    p.add(shell(r * 1.12, top, crack, 6, 24), 'head', [0, 0, 0], [1, 1.16, 1]).add(shell(r * 1.05, top, (a) => crack(a) - 0.06, 6, 24), 'head2', [0, 0, 0], [1, 1.12, 1])
  },
  disco: (p, r, at) => {
    helmet(p, r, at, false, brow, false)
    p.add(shell(r * 1.16, top, (a) => brow(a) + 0.02, 7, 24), 'head').add(tube(r * 0.14, r * 0.2, r * 0.2, 8), 'metal', at(0, 1.2, 0))
    for (const [x, y, z] of [[-0.6, 0.86, 0.5], [0.5, 0.5, 0.94], [0.7, 0.9, -0.2]]) p.add(box, 'white', at(x, y, z), at(0.2, 0.2, 0.2), [0, 0.8, 0])
  },
  ace: (p, r, at) => {
    // A flying cap: leather, a seam over the top, flaps over the ears.
    p.add(shell(r * 1.07, top, (a) => (Math.cos(a) > 0.5 ? 0.36 : -0.5), 6, 24), 'head').add(shell(r * 1.11, top, () => -0.4, 6, 4), 'head2', [0, 0, 0], [0.12, 1, 1]).add(tube(r * 1.08, r * 1.09, r * 0.12, 18), 'head2', at(0, 0.4, 0))
    for (const s of sides) p.add(ball, 'head', at(s * 0.96, -0.3, 0), at(0.2, 0.5, 0.42)).add(tube(r * 0.18, r * 0.18, r * 0.1, 8), 'head2', at(s * 1.14, -0.2, 0.02), [1, 1, 1], [0, 0, Math.PI / 2]).add(box, 'head2', at(s * 0.7, -0.84, -0.3), at(0.12, 0.44, 0.12), [0.4, 0, s * -0.5])
  },
}
/** A knitted hat with a turned-up edge. */
export const beanie = (p: Piece, r: number) => p.add(padded([[r * 0.2, r * 1.04], [r * 0.62, r * 0.98], [r * 0.98, r * 0.72], [r * 1.16, r * 0.3]]), 'head').add(tube(r * 1.08, r * 1.1, r * 0.36, 14), 'head2', [0, r * 0.28, 0])
