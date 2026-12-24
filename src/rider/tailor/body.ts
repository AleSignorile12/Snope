import type { Build } from '../builds'
import { ball, box, padded, tube, type Piece, type Weave } from '../cloth'

/** How a jacket is cut. Numbers are shares of the body, so it fits every build. */
interface Cut {
  grow: number
  /** How far the hem hangs below the hips, in metres, and how much it flares. */
  hem: number
  flare: number
  puffs: number
  swell: number
  sleeve: number
  /** Puffs on each half of the sleeve, and whether it ends in a knitted cuff. */
  arm: number
  cuff?: boolean
  /** Sleeves of another colour. */
  arms?: 'jacket2'
  weave?: Weave
}
export const JACKETS: Record<string, Cut> = {
  shell: { grow: 1, hem: 0.08, flare: 1, puffs: 3, swell: 0.07, sleeve: 1, arm: 1 },
  puffer: { grow: 1.17, hem: 0.03, flare: 0.96, puffs: 4, swell: 0.14, sleeve: 1.22, arm: 2, weave: 'yoke' },
  parka: { grow: 1.06, hem: 0.2, flare: 1.08, puffs: 0, swell: 0, sleeve: 1.1, arm: 0 },
  jumper: { grow: 0.95, hem: 0.05, flare: 1.04, puffs: 0, swell: 0, sleeve: 0.94, arm: 0, cuff: true, weave: 'stripes' },
  vest: { grow: 1.1, hem: 0.04, flare: 0.98, puffs: 3, swell: 0.12, sleeve: 0.88, arm: 0, arms: 'jacket2' },
  tails: { grow: 0.98, hem: 0.02, flare: 0.96, puffs: 0, swell: 0, sleeve: 0.95, arm: 0, cuff: true },
  holiday: { grow: 1.02, hem: 0.1, flare: 1.12, puffs: 0, swell: 0, sleeve: 1.12, arm: 0, weave: 'flowers' },
  moo: { grow: 1.14, hem: 0.06, flare: 1.04, puffs: 0, swell: 0, sleeve: 1.18, arm: 0, weave: 'patches' },
}

/** How far the jacket sticks out at the back, for what hangs on it. */
export const depth = (b: Build, item: string) => b.chest[1] * JACKETS[item].grow

export function jacket(p: Piece, { rise, chest, hem }: Build, item: string) {
  const c = JACKETS[item]
  const wide = chest[0] / chest[1]
  const [top, low] = [chest[1] * c.grow, hem[1] * c.grow * c.flare]
  p.add(padded([[-c.hem, low], [rise * 0.3, hem[1] * 1.02 * c.grow], [rise * 0.75, top], [rise + 0.02, top * 0.86], [rise + 0.1, 0.09]], c.puffs, c.swell), 'jacket', [0, 0, 0], [wide, 1, 1])
  const band = (from: number, to: number, r: number) => p.add(padded([[from, r * 0.98], [to, r * 1.01]]), 'jacket2', [0, 0, 0], [wide, 1, 1])
  if (item === 'shell') band(-0.11, -0.06, low)
  if (item === 'puffer') p.add(tube(0.15, 0.17, 0.13), 'jacket', [0, rise + 0.1, -0.02])
  if (item === 'jumper') {
    band(-0.1, -0.03, low)
    p.add(tube(0.125, 0.14, 0.12), 'jacket2', [0, rise + 0.1, -0.02])
  }
  if (item === 'tails') {
    // Two tails that hang behind the knees, and a collar.
    for (const s of [-1, 1]) p.add(box, 'jacket', [s * 0.085, -0.2, low * 0.94], [0.15, 0.46, 0.035], [-0.14, 0, s * 0.05])
    p.add(tube(0.13, 0.15, 0.09), 'jacket2', [0, rise + 0.1, -0.02]).add(box, 'jacket2', [0, 0.02, low * 1.04], [0.2, 0.035, 0.03])
  }
  if (item === 'holiday') p.add(tube(0.17, 0.14, 0.07), 'jacket', [0, rise + 0.1, -0.02])
  if (item === 'moo') {
    // A hood with small horns, and a tail.
    p.add(ball, 'jacket', [0, rise + 0.02, top * 0.8], [0.19, 0.13, 0.12], [0.25, 0, 0]).add(tube(0.018, 0.018, 0.34, 5), 'jacket', [0, -0.14, low * 1.12], [1, 1, 1], [-0.35, 0, 0]).add(ball, 'jacket2', [0, -0.31, low * 1.12 + 0.06], [0.05, 0.075, 0.05])
    for (const s of [-1, 1]) p.add(tube(0, 0.035, 0.11, 6), 'white', [s * 0.13, rise + 0.13, top * 0.9], [1, 1, 1], [0, 0, s * -0.5])
  }
  if (item === 'parka') {
    band(-c.hem - 0.04, -c.hem + 0.02, low)
    band(0.05, 0.085, hem[1] * 1.12)
    // The hood, down on the back, with its fur edge.
    p.add(ball, 'jacket2', [0, rise + 0.06, top * 0.72], [0.215, 0.09, 0.15], [0.25, 0, 0]).add(ball, 'jacket', [0, rise - 0.02, top * 0.88], [0.17, 0.12, 0.1], [0.25, 0, 0])
  }
}

/** Both halves of a sleeve, as pieces one unit long that are stretched between two joints. */
export function sleeve(upper: Piece, lower: Piece, { sleeve: [a, b] }: Build, item: string) {
  const c = JACKETS[item]
  const [u, l] = [a * c.sleeve, b * c.sleeve]
  upper.add(padded([[-0.6, u * 0.5], [-0.45, u], [0.45, u], [0.62, l * 0.7]], c.arm, c.swell, 9), c.arms ?? 'jacket')
  lower.add(padded([[-0.62, l * 0.7], [-0.45, l * 1.05], [0.42, l * 0.95]], c.arm, c.swell, 9), c.arms ?? 'jacket')
  if (c.cuff) lower.add(tube(l * 0.98, l * 1.02, 0.26, 9), 'jacket2', [0, 0.33, 0])
}

interface Leg { ankle: number; knee: number; thigh: number; weave?: Weave; shin?: 'trousers2' }
export const TROUSERS: Record<string, Leg> = {
  straight: { ankle: 1, knee: 1, thigh: 1 },
  baggy: { ankle: 1.34, knee: 1.24, thigh: 1.12, weave: 'seam' },
  slim: { ankle: 0.8, knee: 0.84, thigh: 0.92 },
  bib: { ankle: 1.06, knee: 1.04, thigh: 1.02 },
  shorts: { ankle: 0.7, knee: 0.76, thigh: 1.2, shin: 'trousers2' },
  flares: { ankle: 1.6, knee: 0.92, thigh: 0.96 },
  pyjamas: { ankle: 1.12, knee: 1.1, thigh: 1.08, weave: 'stripes' },
  tutu: { ankle: 0.74, knee: 0.8, thigh: 0.9 },
}

export function trousers(shin: Piece, thigh: Piece, { leg }: Build, item: string) {
  const t = TROUSERS[item]
  const [ankle, knee, top] = [leg[0] * t.ankle, leg[1] * t.knee, leg[2] * t.thigh]
  // They end above the ankle, so the boot shows and the foot can bend.
  shin.add(padded([[-0.32, ankle * 1.1], [-0.2, ankle * 1.02], [0.5, knee]], 0, 0, 9), t.shin ?? 'trousers')
  thigh.add(padded([[-0.6, knee * 0.8], [-0.48, knee], [0.5, top]], 0, 0, 9), 'trousers')
  if (item === 'shorts') thigh.add(tube(top * 1.1, top * 1.24, 0.7, 10), 'trousers', [0, 0.1, 0])
  if (item === 'flares') shin.add(tube(ankle * 1.06, ankle * 1.18, 0.12, 10), 'trousers2', [0, -0.28, 0])
  if (item === 'slim') shin.add(tube(knee * 1.12, knee * 1.12, 0.4, 9), 'trousers2', [0, 0.34, 0])
}

export function seat(p: Piece, { hem }: Build, item: string) {
  const k = item === 'baggy' ? 1.08 : 1
  // Three layers of net, each a little shorter.
  if (item === 'tutu') for (const [i, r] of [0.44, 0.38, 0.31].entries()) p.add(tube(r * 0.7, r, 0.07, 14), i % 2 ? 'trousers' : 'trousers2', [0, 0.02 + i * 0.06, 0], [1, 1, 0.86])
  p.add(ball, 'trousers', [0, 0, 0], [hem[0] * 0.84 * k, 0.16 * k, hem[1] * 0.92 * k])
}

/** The part of a bib that goes over the jacket: a high back and two braces. */
export function braces(p: Piece, { rise, chest, hem }: Build, back: number) {
  const k = back / chest[1]
  p.add(padded([[-0.1, hem[1] * 1.06 * k], [rise * 0.36, hem[1] * 1.1 * k]]), 'trousers', [0, 0, 0], [chest[0] / chest[1], 1, 1])
  for (const s of [-1, 1]) {
    p.add(box, 'trousers2', [s * 0.135, rise * 0.66, back * 0.98], [0.06, rise * 0.72, 0.04], [0, 0, s * 0.12])
      .add(box, 'trousers2', [s * 0.135, rise * 0.66, -back * 0.98], [0.06, rise * 0.72, 0.04], [0, 0, s * 0.12])
  }
}
