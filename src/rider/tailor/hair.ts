import { ball, tube, type Piece } from '../cloth'
import { shell, tuft, type Lock } from './forms'
import type { At } from './head'

/** A haircut: how low the cap of hair comes in front, over the ears and at the back, and the locks lying on it. */
interface Cut { front: number; side: number; back: number; locks: Lock[] }
const lock = (a0: number, y0: number, a1: number, y1: number, wide: number, more: Partial<Lock> = {}): Lock => ({ from: [a0, y0], to: [a1, y1], wide, ...more })
/** The same on both sides. */
const both = (...list: Lock[]): Lock[] => list.flatMap((l) => [l, { ...l, from: [-l.from[0], l.from[1]], to: [-l.to[0], l.to[1]] } as Lock])
const B = Math.PI

// Parted on the right, most of it thrown over to the left, one long lock beside the eye.
const SWEPT: Lock[] = [
  lock(0.3, 0.82, -1.04, 0.0, 0.5), lock(0.34, 0.8, -0.64, 0.2, 0.46), lock(0.36, 0.78, -0.2, 0.26, 0.42),
  lock(0.46, 0.8, 0.74, 0.22, 0.36), lock(0.6, 0.75, 1.02, -0.36, 0.42), lock(-0.9, 0.5, -1.1, -0.3, 0.3),
]
const NAPE = [...both(lock(2.1, 0.1, 2.05, -0.5, 0.5), lock(2.6, 0.1, 2.6, -0.66, 0.5)), lock(B, 0.1, B, -0.72, 0.5)]
const CENTRE = both(lock(0.04, 0.88, 0.5, 0.32, 0.4), lock(0.06, 0.88, 1.0, -0.16, 0.46))
const BLUNT = [-0.62, -0.31, 0, 0.31, 0.62].map((a) => lock(a * 0.7, 0.8, a, 0.25, 0.36, { blunt: true, lift: 0.06 }))
const STRANDS = both(lock(0.66, 0.6, 0.98, -0.5, 0.24))

const CUTS: Record<string, Cut> = {
  short: { front: 0.42, side: 0.1, back: -0.42, locks: [...SWEPT, ...NAPE] },
  mop: { front: 0.4, side: -0.1, back: -0.4, locks: [
    lock(0.5, 0.86, -0.46, -0.02, 0.44, { lift: 0.16 }), lock(0.1, 0.86, -0.95, -0.22, 0.46, { lift: 0.18 }), lock(0.3, 0.84, 0.06, 0.1, 0.4, { lift: 0.14 }), lock(0.2, 0.86, 0.62, 0.02, 0.44, { lift: 0.18 }),
    ...both(lock(0.9, 0.7, 1.2, -0.36, 0.48, { lift: 0.18 }), lock(1.5, 0.5, 1.8, -0.4, 0.5, { lift: 0.2 }), lock(2.1, 0.5, 2.5, -0.62, 0.5, { lift: 0.2 }), lock(1.4, 0.9, 1.7, 0.2, 0.5, { lift: 0.2 })), lock(2.9, 0.5, B, -0.75, 0.55, { lift: 0.2 }),
  ] },
  bob: { front: 0.42, side: -0.2, back: -0.4, locks: [...BLUNT, ...both(...[0.98, 1.4, 1.85, 2.3, 2.75].map((a) => lock(a, 0.45, a, -0.72, 0.5, { blunt: true, lift: 0.13 }))), lock(B, 0.45, B, -0.72, 0.5, { blunt: true, lift: 0.13 })] },
  ponytail: { front: 0.46, side: 0.08, back: -0.34, locks: [lock(0.3, 0.82, -0.72, 0.2, 0.46), lock(0.34, 0.82, -0.24, 0.24, 0.4), lock(0.42, 0.82, 0.78, 0.2, 0.36), ...STRANDS] },
  curls: { front: 0.5, side: 0, back: -0.4, locks: [] },
  long: { front: 0.42, side: -0.2, back: -0.5, locks: [
    ...CENTRE, ...both(lock(1.02, 0.5, 1.14, -1.45, 0.42, { flow: 0.14 }), lock(1.5, 0.45, 1.6, -1.3, 0.66, { flow: 0.45, blunt: true }), lock(2.05, 0.45, 2.1, -1.5, 0.78, { flow: 0.8, blunt: true }), lock(2.65, 0.45, 2.64, -1.66, 0.84, { flow: 0.84, blunt: true })), lock(B, 0.45, B, -1.72, 0.86, { flow: 0.84, blunt: true }),
  ] },
  braids: { front: 0.42, side: 0.04, back: -0.44, locks: [...CENTRE, ...both(lock(B - 0.1, 0.7, 1.9, -0.5, 0.5), lock(B - 0.05, 0.2, 2.2, -0.62, 0.5))] },
  bun: { front: 0.42, side: 0.08, back: -0.44, locks: [...BLUNT, ...STRANDS, ...both(lock(2.7, -0.42, 2.2, 0.5, 0.5))] },
  mullet: { front: 0.44, side: 0.12, back: -0.5, locks: [
    ...[-0.55, -0.2, 0.15, 0.5].map((a) => lock(a * 0.6, 0.86, a - 0.12, 0.2, 0.34, { lift: 0.14 })),
    ...both(lock(1.75, 0.3, 1.8, -0.95, 0.44, { flow: 0.3 }), lock(2.25, 0.3, 2.3, -1.15, 0.66, { flow: 0.8, blunt: true }), lock(2.75, 0.3, 2.76, -1.3, 0.74, { flow: 0.84, blunt: true })), lock(B, 0.3, B, -1.36, 0.76, { flow: 0.84, blunt: true }),
  ] },
  beard: { front: 0.42, side: 0.1, back: -0.42, locks: [...SWEPT, ...NAPE, ...both(lock(0.18, -0.6, 0.12, -1.3, 0.42), lock(0.55, -0.45, 0.36, -1.12, 0.46), lock(0.95, -0.2, 0.75, -0.85, 0.46))] },
}

/** Hair. Under a hat it stays flat above the brow. */
export function hair(p: Piece, r: number, item: string, at: At, hat: boolean) {
  const c = CUTS[item]
  const low = (round: number) => {
    const a = Math.min(round, B * 2 - round)
    const mix = (from: number, to: number) => Math.max(0, Math.min(1, (a - from) / (to - from)))
    return c.front + (c.side - c.front) * mix(0.72, 0.98) + (c.back - c.side) * mix(1.75, 2)
  }
  p.add(shell(r * 0.985, () => 1, low, 5, 24), 'hair')
  for (const l of c.locks) {
    // A dark edge under the locks that hang over the face keeps them apart from the skin.
    if (Math.abs(l.to[0]) < 1.05 && l.to[1] > -0.55) p.add(tuft(r * 0.985, { ...l, to: [l.to[0], l.to[1] - 0.06], wide: l.wide * 1.1, lift: 0.03 }, hat), 'dark')
    p.add(tuft(r, l, hat), 'hair')
  }
  for (const s of [-1, 1]) {
    if (item === 'braids') {
      for (let i = 0; i < 4; i++) p.add(ball, 'hair', at(s * (0.86 + (i % 2 ? 0.06 : -0.06)), -0.62 - i * 0.26, 0.42 + i * 0.06), at(0.24 - i * 0.02, 0.21, 0.22), [0, 0, s * (i % 2 ? 0.6 : -0.6)])
      p.add(tube(r * 0.16, r * 0.16, r * 0.12, 8), 'jacket', at(s * 0.86, -1.6, 0.66)).add(tube(r * 0.13, 0, r * 0.34, 7), 'hair', at(s * 0.86, -1.8, 0.68))
    }
    if (item === 'bun') {
      const [x, y, z] = hat ? [0.84, -0.4, 0.66] : [0.66, 0.84, 0.26]
      p.add(ball, 'hair', at(s * x, y, z), at(0.4, 0.38, 0.38)).add(tube(r * 0.3, r * 0.3, r * 0.12, 9), 'jacket', at(s * x * 0.78, y * 0.8, z * 0.8), [1, 1, 1], [hat ? 1 : 0.25, 0, s * (hat ? 1.6 : -0.65)])
    }
    // Two sides of a moustache.
    if (item === 'beard') p.add(ball, 'hair', at(s * 0.17, -0.4, -0.88), at(0.21, 0.08, 0.08), [0, s * -0.2, s * -0.28])
  }
  if (item === 'beard') p.add(shell(r * 0.97, (a) => { const k = Math.min(a, B * 2 - a); return k < 1.15 ? -0.62 + 0.5 * Math.max(0, k - 0.35) : -0.9 }, () => -0.94, 3, 24), 'hair')
  if (item === 'ponytail') {
    // Tied high; under a hat it comes out below.
    const y = hat ? -0.45 : 0.3
    p.add(tube(r * 0.2, r * 0.24, r * 0.16, 9), 'jacket', at(0, y + 0.06, 1), [1, 1, 1], [1.3, 0, 0]).add(ball, 'hair', at(0, y, 1.26), at(0.3, 0.32, 0.27))
      .add(ball, 'hair', at(0.03, y - 0.42, 1.44), at(0.33, 0.48, 0.28), [0.15, 0, 0]).add(tube(r * 0.27, 0, r * 0.62, 8), 'hair', at(0.06, y - 1, 1.46), [1, 1, 0.8], [-0.1, 0, 0.12])
  }
  if (item === 'curls') for (const [y, n, size] of [[0.86, 5, 0.34], [0.5, 9, 0.34], [0.1, 11, 0.33], [-0.32, 10, 0.32], [-0.66, 8, 0.28]]) for (let i = 0; i < n; i++) {
    const a = ((i + (n % 2) * 0.5) / n) * B * 2
    const front = Math.min(a, B * 2 - a)
    if ((front < 0.8 && y < 0.4) || (front < 1.3 && y < -0.5) || (hat && y > 0.05)) continue
    const round = Math.sqrt(1 - y * y) * 0.98
    p.add(ball, 'hair', at(Math.sin(a) * round, y, -Math.cos(a) * round), at(size, size * 0.95, size))
  }
  // Two that never lie down.
  if (!hat && (item === 'short' || item === 'mop' || item === 'beard')) p.add(tube(0, r * 0.13, r * 0.4, 5), 'hair', at(-0.08, 1.04, 0.34), [1, 1, 1], [0.75, 0, 0.35]).add(tube(0, r * 0.11, r * 0.3, 5), 'hair', at(0.12, 1.02, 0.3), [1, 1, 1], [0.6, 0, -0.5])
}
