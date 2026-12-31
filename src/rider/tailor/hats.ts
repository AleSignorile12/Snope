import { ball, box, padded, tube, type Piece, type Weave } from '../cloth'
import { shell } from './forms'
import type { At } from './head'
import { beanie, HELMETS } from './helmets'

/** The pattern a hat comes in before you choose another. */
export const HATS: Record<string, Weave> = { nightcap: 'stripes', propeller: 'halves', disco: 'checks' }

/** Hats, and helmets from their own file. at() counts in heads, from the middle of the head; the face is at minus z. */
export function hat(p: Piece, r: number, item: string, at: At) {
  HELMETS[item]?.(p, r, at)
  if (item === 'beanie') beanie(p, r)
  if (item === 'bobble') beanie(p, r).add(ball, 'head2', at(0, 1.36, 0), at(0.42, 0.4, 0.42))
  if (item === 'bear') {
    beanie(p, r)
    for (const s of [-1, 1]) p.add(ball, 'head', at(s * 0.76, 1, 0.08), at(0.42, 0.42, 0.24)).add(ball, 'head2', at(s * 0.76, 0.98, -0.1), at(0.25, 0.25, 0.14)).add(ball, 'head2', at(s * 0.76, 0.98, 0.26), at(0.25, 0.25, 0.1))
  }
  if (item === 'dino') {
    // The top half of its head: a snout over your brow, teeth along the edge, and spikes down to your neck.
    p.add(padded([[r * 0.12, r * 1.08], [r * 0.7, r * 1.04], [r * 1.12, r * 0.72]]), 'head').add(ball, 'head', at(0, -0.12, 0.74), at(0.9, 0.62, 0.44)).add(ball, 'head', at(0, 0.8, -0.96), at(0.78, 0.38, 0.72), [0.1, 0, 0], 2)
    for (const s of [-1, 1]) {
      p.add(ball, 'dark', at(s * 0.26, 1.02, -1.52), at(0.1, 0.1, 0.1))
      p.add(ball, 'head', at(s * 0.6, 1.0, -0.56), at(0.32, 0.34, 0.34), [0, 0, 0], 3).add(ball, 'white', at(s * 0.76, 1.05, -0.7), at(0.22, 0.24, 0.22)).add(ball, 'dark', at(s * 0.85, 1.05, -0.84), at(0.09, 0.18, 0.12))
      for (const [x, z] of [[0.16, -1.6], [0.46, -1.42], [0.66, -1.1], [0.72, -0.76]]) p.add(tube(r * 0.13, 0, r * 0.3, 4), 'white', at(s * x, 0.46, z))
    }
    for (let i = 0; i < 5; i++) { const a = -0.1 + i * 0.52; p.add(tube(0, r * 0.52, r * (0.95 - Math.abs(i - 1.5) * 0.1), 4), 'head2', at(0, Math.cos(a) * 1.4, Math.sin(a) * 1.34), [0.72, 1, 1], [a, 0, 0]) }
  }
  if (item === 'frog') {
    beanie(p, r)
    for (const s of [-1, 1]) p.add(ball, 'head', at(s * 0.56, 1.08, -0.2), at(0.44, 0.44, 0.44)).add(ball, 'white', at(s * 0.58, 1.18, -0.46), at(0.3, 0.3, 0.26)).add(ball, 'dark', at(s * 0.58, 1.2, -0.68), at(0.13, 0.16, 0.08))
  }
  if (item === 'trapper') {
    p.add(padded([[r * 0.1, r * 1.06], [r * 0.7, r * 1.02], [r * 1.08, r * 0.7]]), 'head').add(ball, 'head2', at(0, 0.5, -0.86), at(0.86, 0.44, 0.34)).add(ball, 'head2', at(0, -0.16, 0.8), at(0.86, 0.5, 0.4))
    for (const s of [-1, 1]) p.add(ball, 'head2', at(s, -0.34, 0.06), at(0.32, 0.72, 0.56), [0, 0, s * 0.16])
  }
  if (item === 'nightcap') {
    // Up a little, then all the way down the back.
    p.add(tube(r * 1.08, r * 1.1, r * 0.3, 14), 'head2', at(0, 0.26, 0)).add(padded([[r * 0.24, r * 1.03], [r * 0.7, r * 0.92], [r * 1.12, r * 0.6]]), 'head')
      .add(tube(r * 0.4, r * 0.62, r * 0.8), 'head', at(0.1, 1.16, 0.5), [1, 1, 1], [1.25, 0, -0.1])
      .add(tube(r * 0.42, r * 0.24, r * 1.7), 'head', at(0.24, 0.42, 1.28), [1, 1, 1], [-0.24, 0, 0.1]).add(ball, 'head2', at(0.34, -0.6, 1.52), at(0.42, 0.42, 0.42))
  }
  if (item === 'santa') {
    // Fur all round, and a tip that flops over to one side.
    p.add(padded([[r * 0.2, r * 1.03], [r * 0.62, r * 0.93], [r * 1, r * 0.66]]), 'head').add(tube(r * 0.42, r * 0.7, r * 0.62), 'head', at(0.2, 1.08, 0.16), [1, 1, 1], [0.2, 0, -0.55])
      .add(tube(r * 0.24, r * 0.44, r * 0.66), 'head', at(0.68, 1.22, 0.34), [1, 1, 1], [0.2, 0, -1.7]).add(tube(r * 0.13, r * 0.26, r * 0.56), 'head', at(1.1, 0.96, 0.46), [1, 1, 1], [0.1, 0, -2.6]).add(ball, 'head2', at(1.24, 0.6, 0.5), at(0.3, 0.3, 0.3))
    p.add(ball, 'head', at(0.36, 1.33, 0.22), at(0.43, 0.4, 0.42)).add(ball, 'head', at(1.0, 1.17, 0.42), at(0.25, 0.25, 0.25))
    for (let i = 0; i < 13; i++) { const a = (i / 13) * Math.PI * 2; p.add(ball, 'head2', at(Math.sin(a) * 1.02, 0.4 + (i % 2) * 0.04, Math.cos(a) * 1.02), at(0.29, 0.23, 0.26)) }
  }
  if (item === 'propeller') p.add(shell(r * 1.08, () => 1, () => 0.16, 4), 'head').add(tube(r * 0.72, r * 0.72, r * 0.08, 12), 'head2', at(0, 0.52, -0.96), [1, 1, 0.8]).add(tube(r * 0.06, r * 0.06, r * 0.5, 5), 'dark', at(0, 1.26, 0))
  if (item === 'cowboy') {
    p.add(padded([[r * 0.2, r * 1.06], [r * 0.9, r * 0.92], [r * 1.24, r * 0.7]]), 'head', [0, 0, 0], [0.86, 1, 1.05]).add(tube(r * 1.07, r * 1.1, r * 0.2, 14), 'head2', at(0, 0.44, 0), [0.88, 1, 1.05])
      .add(tube(r * 1.5, r * 1.5, r * 0.12, 16), 'head', at(0, 0.26, 0), [0.9, 1, 1.25])
    for (const s of [-1, 1]) p.add(box, 'head', at(s * 1.42, 0.46, 0), at(0.12, 0.5, 2.1), [0, 0, s * -0.35])
  }
  if (item === 'cone') p.add(box, 'head', at(0, 0.36, 0), at(2.1, 0.18, 2.1)).add(tube(r * 0.24, r * 1.02, r * 2, 12), 'head', at(0, 1.4, 0)).add(tube(r * 0.7, r * 0.87, r * 0.42, 12), 'head2', at(0, 1.1, 0)).add(tube(r * 0.42, r * 0.56, r * 0.34, 12), 'head2', at(0, 1.86, 0))
  if (item === 'fondue') {
    // Somebody finished it.
    p.add(tube(r * 0.94, r * 1.16, r * 0.96, 14), 'head', at(0, 0.72, 0)).add(tube(r * 1.2, r * 1.2, r * 0.16, 14), 'head2', at(0, 0.28, 0)).add(box, 'head', at(1.5, 0.66, 0.5), at(1, 0.18, 0.26), [0, -0.5, 0.2])
    for (const [x, z, y] of [[-0.8, 0.84, -0.06], [-0.2, 1.14, -0.24], [0.5, 1.02, 0.02], [1.12, 0.2, -0.16], [-1.14, -0.1, -0.02]]) p.add(ball, 'head2', at(x, y, z), at(0.2, 0.42, 0.2))
  }
  if (item === 'crown') {
    p.add(tube(r * 1.12, r * 1.04, r * 0.46, 16), 'head', at(0, 0.48, 0)).add(ball, 'head2', at(0, 0.62, 0), at(0.94, 0.7, 0.94))
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; p.add(tube(0, r * 0.28, r * 0.52, 4), 'head', at(Math.sin(a) * 1.04, 0.92, Math.cos(a) * 1.04)).add(ball, 'white', at(Math.sin(a) * 1.04, 1.24, Math.cos(a) * 1.04), at(0.12, 0.12, 0.12)) }
  }
}

/** What turns on top of a propeller cap. */
export const blades = (p: Piece, r: number) => { for (const s of [-1, 1]) p.add(box, 'head2', [s * r * 0.5, r * 1.5, 0], [r * 0.9, r * 0.07, r * 0.28], [s * 0.4, 0, 0]) }
