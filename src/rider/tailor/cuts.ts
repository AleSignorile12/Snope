import type { Lock } from './forms'

/** A haircut: how low the cap of hair comes in front, over the ears and at the back, and the locks lying on it. */
export interface Cut { front: number; side: number; back: number; locks: Lock[]; /** Shaved below this, all the way round or as far as tail. */ fade?: number; tail?: number; /** Where the shaving starts at the back, if lower. */ nape?: number }
const lock = (a0: number, y0: number, a1: number, y1: number, wide: number, more: Partial<Lock> = {}): Lock => ({ from: [a0, y0], to: [a1, y1], wide, ...more })
/** The same on both sides. */
const both = (...list: Lock[]): Lock[] => list.flatMap((l) => [l, { ...l, from: [-l.from[0], l.from[1]], to: [-l.to[0], l.to[1]] } as Lock])
const B = Math.PI
/** These hang in front of the goggles. The tips stay on the upper part, so you still see the lens. */
const over = (...list: Lock[]): Lock[] => list.map((l) => ({ ...l, over: true }))

const NAPE = [...both(lock(2.1, 0.1, 2.05, -0.5, 0.5), lock(2.6, 0.1, 2.6, -0.66, 0.5)), lock(B, 0.1, B, -0.72, 0.5)]
const CURTAIN = over(...both(lock(0.05, 0.9, 0.62, 0.3, 0.36), lock(0.08, 0.9, 1.0, -0.12, 0.42)))
const BLUNT = [-0.62, -0.31, 0, 0.31, 0.62].map((a) => lock(a * 0.7, 0.8, a, 0.25, 0.36, { blunt: true, lift: 0.06 }))
const STRANDS = both(lock(0.66, 0.6, 0.98, -0.5, 0.24))

export const CUTS: Record<string, Cut> = {
  short: { front: 0.44, side: 0.12, back: -0.36, fade: 0.31, nape: 0.1, locks: [
    // The whole front comes just over the top of the goggles, a little to one side and no two alike.
    ...over(...[[-0.98, 0.33], [-0.72, 0.29], [-0.46, 0.35], [-0.2, 0.31], [0.06, 0.38], [0.32, 0.34], [0.58, 0.41], [0.84, 0.36], [1.06, 0.4]].map(([a, y]) => lock(a * 0.72 + 0.26, 0.86, a, y, 0.4))),
  ] },
  mop: { front: 0.42, side: 0.12, back: -0.36, fade: 0.32, nape: 0.12, locks: [
    ...over(...[[-0.95, 0.13], [-0.66, 0.26], [-0.36, 0.14], [-0.06, 0.28], [0.24, 0.16], [0.54, 0.26], [0.86, 0.12]].map(([a, y], i) => lock(a * 0.6 + (i % 2 ? 0.2 : -0.2), 0.88, a, y, 0.42))),
    ...both(lock(1.5, 0.86, 1.75, 0.27, 0.5, { lift: 0.13 }), lock(2.2, 0.86, 2.45, 0.22, 0.5, { lift: 0.14 })), lock(B, 0.86, B, 0.24, 0.5, { lift: 0.15 }),
  ] },
  bob: { front: 0.42, side: -0.2, back: -0.4, locks: [...over(...[-0.8, -0.48, -0.16, 0.16, 0.48, 0.8].map((a) => lock(a * 0.7, 0.86, a, 0.3, 0.38, { blunt: true }))), ...both(...[0.98, 1.4, 1.85, 2.3, 2.75].map((a) => lock(a, 0.45, a, -0.72 + a * 0.08, 0.5, { blunt: true, lift: 0.07 }))), lock(B, 0.45, B, -0.46, 0.5, { blunt: true, lift: 0.07 })] },
  ponytail: { front: 0.46, side: 0.08, back: -0.34, locks: [lock(0.3, 0.82, -0.72, 0.2, 0.46), lock(0.34, 0.82, -0.24, 0.24, 0.4), lock(0.42, 0.82, 0.78, 0.2, 0.36), ...over(...both(lock(0.3, 0.88, 0.92, -0.14, 0.32)))] },
  curls: { front: 0.5, side: 0, back: -0.4, locks: [] },
  long: { front: 0.42, side: -0.2, back: -0.5, locks: [
    ...CURTAIN, ...both(lock(1.02, 0.5, 1.12, -1.05, 0.38, { flow: 0.1 }), lock(1.55, 0.45, 1.62, -1.12, 0.54, { flow: 0.2 }), lock(2.05, 0.45, 2.1, -1.22, 0.58, { flow: 0.36 }), lock(2.6, 0.45, 2.62, -1.3, 0.6, { flow: 0.4 })), lock(B, 0.45, B, -1.36, 0.62, { flow: 0.4 }),
  ] },
  braids: { front: 0.42, side: 0.04, back: -0.44, locks: [...CURTAIN, ...both(lock(B - 0.1, 0.7, 1.9, -0.5, 0.5), lock(B - 0.05, 0.2, 2.2, -0.62, 0.5))] },
  bun: { front: 0.42, side: 0.08, back: -0.44, locks: [...BLUNT, ...over(lock(-0.1, 0.88, 0.4, 0.1, 0.3), lock(0.14, 0.88, -0.56, 0.14, 0.3)), ...STRANDS, ...both(lock(2.7, -0.42, 2.2, 0.5, 0.5))] },
  mullet: { front: 0.44, side: 0.1, back: -0.5, fade: 0.46, tail: 1.95, locks: [
    ...over(...[-0.9, -0.62, -0.34, -0.06, 0.22, 0.5, 0.78].map((a, i) => lock(a * 0.6, 0.88, a - 0.04, i % 2 ? 0.2 : 0.3, 0.36))),
    ...both(lock(2.1, 0.3, 2.1, -0.62, 0.4, { flow: 0.1 }), lock(2.45, 0.3, 2.5, -0.92, 0.46, { flow: 0.3 }), lock(2.8, 0.3, 2.84, -0.84, 0.44, { flow: 0.34 })), lock(B, 0.3, B, -1, 0.5, { flow: 0.34 }),
  ] },
  pixie: { front: 0.48, side: 0.14, back: -0.36, locks: [
    // Short and flat, feathered to one side, with a point in front of each ear.
    ...over(...[[-0.92, 0.3], [-0.64, 0.24], [-0.36, 0.28], [-0.08, 0.2], [0.2, 0.22], [0.48, 0.13], [0.76, 0.1], [1, 0.02]].map(([a, y]) => lock(a * 0.6 - 0.36, 0.86, a, y, 0.38))),
    ...both(lock(1.1, 0.6, 1.04, -0.32, 0.24), lock(1.5, 0.75, 1.8, 0.08, 0.44, { lift: 0.08 }), lock(2, 0.75, 2.3, -0.06, 0.44, { lift: 0.08 }), lock(2.4, 0.4, 2.7, -0.4, 0.44, { lift: 0.05 })), lock(B, 0.6, B, -0.46, 0.44, { lift: 0.05 }),
  ] },
  buzz: { front: 0.5, side: 0.14, back: 0.02, fade: 0.5, nape: 0.24, locks: [] },
  bald: { front: 1, side: 1, back: 1, locks: [] },
  quiff: { front: 0.54, side: 0.12, back: -0.34, fade: 0.44, nape: 0.16, locks: [
    // Blown up and back from the forehead, a little to one side.
    ...[-0.8, -0.48, -0.16, 0.16, 0.48].map((a, i) => lock(a, 0.56, a * 0.4 - 0.2, 0.97, 0.42, { lift: 0.32 + (i % 2) * 0.05 - Math.abs(a) * 0.3 })),
    ...both(lock(1.1, 0.56, 1.9, 0.8, 0.46, { lift: 0.12 }), lock(1.7, 0.54, 2.5, 0.72, 0.46, { lift: 0.1 })),
  ] },
  undercut: { front: 0.5, side: 0.12, back: 0.02, fade: 0.5, nape: 0.4, locks: [
    // Everything on top goes to one side and stops at the temple; the sides stay short.
    lock(0.66, 0.82, -0.12, 0.46, 0.42, { lift: 0.08 }), lock(0.7, 0.86, -0.5, 0.4, 0.46, { lift: 0.09 }), lock(0.74, 0.88, -0.9, 0.36, 0.46, { lift: 0.1 }),
    lock(0.8, 0.9, -1.36, 0.16, 0.5, { lift: 0.16 }), lock(1.2, 0.93, -1.84, 0.24, 0.5, { lift: 0.16 }), lock(2.2, 0.93, -2.4, 0.3, 0.5, { lift: 0.14 }), lock(2.6, 0.9, 2.9, 0.34, 0.5, { lift: 0.12 }),
  ] },
  spikes: { front: 0.44, side: 0.1, back: -0.42, locks: NAPE },
  mohican: { front: 0.56, side: 0.14, back: -0.3, fade: 0.56, nape: 0.3, locks: [] },
  afro: { front: 0.5, side: 0.06, back: -0.36, fade: 0.32, nape: 0, locks: [] },
  dreads: { front: 0.44, side: 0, back: -0.4, locks: [...over(lock(0.1, 0.92, -0.86, -0.1, 0.2, { blunt: true }), lock(0.1, 0.92, -0.58, 0.12, 0.2, { blunt: true }), lock(0, 0.92, 0.74, 0.06, 0.2, { blunt: true })), ...both(...[0.3, 0.75].map((a) => lock(a * 0.5, 0.9, a, 0.34, 0.22, { blunt: true, lift: 0.1 })), ...[1.15, 1.55, 1.95, 2.35, 2.75].map((a) => lock(a, 0.92, a, 0.1, 0.26, { blunt: true, lift: 0.16 }))), lock(B, 0.92, B, 0.1, 0.26, { blunt: true, lift: 0.16 })] },
  topknot: { front: 0.46, side: 0.12, back: 0.02, fade: 0.42, nape: 0.24, locks: [...both(lock(0.2, 0.42, 0.1, 0.95, 0.3), lock(0.7, 0.36, 0.5, 0.95, 0.34)), ...both(lock(1.6, 0.3, 1.5, 0.95, 0.5), lock(2.5, 0.1, 2.5, 0.95, 0.5))] },
  pigtails: { front: 0.42, side: 0.06, back: -0.42, locks: [...BLUNT, ...over(...[-0.62, -0.28, 0.06, 0.4, 0.72].map((a) => lock(a * 0.6, 0.88, a, 0.24, 0.24))), ...STRANDS, ...both(lock(B - 0.1, 0.8, 1.9, 0.2, 0.5), lock(B - 0.1, 0, 2.1, 0, 0.5))] },
  sidebraid: { front: 0.42, side: 0, back: -0.46, locks: [...over(lock(0.5, 0.88, -1, -0.1, 0.44), lock(0.5, 0.86, -0.55, 0.2, 0.4)), lock(0.5, 0.82, -0.42, 0.22, 0.42), lock(0.56, 0.8, 0.86, 0.1, 0.36), lock(1.6, 0.5, 2.5, -0.5, 0.5), lock(2.3, 0.4, 3.2, -0.6, 0.5), lock(3.1, 0.4, 3.9, -0.62, 0.5)] },
  wavy: { front: 0.42, side: -0.2, back: -0.5, locks: [
    // Parted off the middle, down to the shoulders, every wave turning the other way.
    ...over(...[[0.98, -0.1], [0.7, 0.08], [0.42, 0.2], [-0.5, 0.2], [-0.76, 0.08], [-1, -0.1]].map(([a, y]) => lock(a * 0.3 - 0.12, 0.9, a, y, 0.42))),
    ...both(...[1.05, 1.42, 1.8, 2.2, 2.6].map((a, i) => lock(a, 0.45, a + (i % 2 ? 0.16 : -0.12), i % 2 ? -1 : -0.82, 0.48, { flow: i ? 0.42 : 0.2, lift: 0.1 }))), lock(B, 0.45, B + 0.1, -1.02, 0.5, { flow: 0.4, lift: 0.1 }),
  ] },
  fringe: { front: 0.42, side: -0.2, back: -0.5, locks: [
    ...over(...[-0.9, -0.54, -0.18, 0.18, 0.54, 0.9].map((a) => lock(a * 0.75, 0.86, a, 0.2, 0.42, { blunt: true }))),
    ...both(...[1.06, 1.5, 1.95, 2.4, 2.8].map((a) => lock(a, 0.45, a, -1.12, 0.52, { flow: a < 1.2 ? 0.1 : 0.34, blunt: true, lift: 0.07 }))), lock(B, 0.45, B, -1.12, 0.52, { flow: 0.34, blunt: true, lift: 0.07 }),
  ] },
  crop: { front: 0.46, side: 0.13, back: 0.02, fade: 0.5, nape: 0.3, locks: [
    ...over(...[-0.98, -0.66, -0.34, -0.02, 0.3, 0.62, 0.94].map((a, i) => lock(a * 0.7 + 0.1, 0.86, a, i % 2 ? 0.33 : 0.4, 0.34))),
    ...[-1.3, -0.6, 0.1, 0.8, 1.5, 2.2, 2.9, 3.6].map((a, i) => lock(a + 0.5, 0.95, a, 0.56 + (i % 3) * 0.06, 0.46, { lift: 0.12 })),
  ] },
  sidepart: { front: 0.5, side: 0.12, back: -0.36, fade: 0.42, nape: 0.12, locks: [
    // Combed over from a line above one eye.
    lock(0.62, 0.76, -0.3, 0.46, 0.42, { lift: 0.05 }), lock(0.66, 0.82, -0.8, 0.3, 0.5, { lift: 0.06 }), lock(0.7, 0.86, -1.08, 0.12, 0.44, { lift: 0.09 }), lock(0.8, 0.88, -1.36, 0.2, 0.52, { lift: 0.07 }), lock(1.2, 0.93, -1.9, 0.2, 0.56, { lift: 0.1 }), lock(2.2, 0.93, -2.5, 0.1, 0.56, { lift: 0.14 }),
    lock(0.74, 0.76, 1.1, 0.34, 0.4), lock(1, 0.78, 1.6, 0.34, 0.46),
  ] },
  curtains: { front: 0.46, side: 0.06, back: -0.4, fade: 0.32, nape: -0.02, locks: [...over(...both(lock(0.03, 0.9, 0.4, 0.34, 0.32), lock(0.05, 0.9, 0.64, 0.2, 0.36), lock(0.07, 0.9, 0.9, 0.06, 0.38)))] },
  slick: { front: 0.52, side: 0.12, back: -0.36, fade: 0.44, nape: 0.14, locks: [] },
  flattop: { front: 0.52, side: 0.13, back: 0.02, fade: 0.54, nape: 0.4, locks: [] },
  curlytop: { front: 0.5, side: 0.12, back: 0.02, fade: 0.52, nape: 0.34, locks: [] },
  surfer: { front: 0.42, side: -0.1, back: -0.46, locks: [
    ...over(...[[-0.95, 0.12], [-0.66, 0.24], [-0.36, 0.3], [0.1, 0.32], [0.38, 0.24], [0.66, 0.1], [0.95, -0.04]].map(([a, y]) => lock(a * 0.5 - 0.1, 0.9, a, y, 0.4))),
    ...both(...[1.1, 1.6, 2.1, 2.65].map((a, i) => lock(a, 0.5, a + 0.12, i % 2 ? -0.7 : -0.56, 0.46, { flow: 0.24, lift: 0.1 }))), lock(B, 0.4, B + 0.1, -0.74, 0.48, { flow: 0.24, lift: 0.1 }),
  ] },
  manbun: { front: 0.5, side: 0.12, back: 0.02, fade: 0.44, nape: 0.26, locks: [] },
  edgar: { front: 0.46, side: 0.13, back: 0.02, fade: 0.52, nape: 0.36, locks: [
    // Straight across, from corner to corner.
    ...over(...[-0.92, -0.69, -0.46, -0.23, 0, 0.23, 0.46, 0.69, 0.92].map((a) => lock(a * 0.8, 0.86, a, 0.36, 0.32, { blunt: true }))),
  ] },
  twoblock: { front: 0.44, side: 0.1, back: -0.36, fade: 0.4, nape: 0.06, locks: [
    // Long on top, falling over sides cut short, and open over one eye.
    ...over(...[[-0.96, 0.1], [-0.68, 0.16], [-0.4, 0.2], [-0.1, 0.27], [0.5, 0.32], [0.74, 0.22], [0.98, 0.1]].map(([a, y]) => lock(a * 0.5 + 0.16, 0.9, a, y, 0.4))),
  ] },
  wolf: { front: 0.42, side: -0.1, back: -0.5, locks: [
    // Short layers round the face, long ones at the neck that turn outwards.
    ...over(...[[-0.92, 0.02], [-0.66, 0.14], [-0.4, 0.26], [-0.12, 0.33], [0.16, 0.32], [0.42, 0.25], [0.68, 0.13], [0.94, 0]].map(([a, y]) => lock(a * 0.45, 0.9, a, y, 0.36))),
    ...both(lock(1.7, 0.3, 1.86, -0.66, 0.36, { flow: 0.4 }), lock(2.15, 0.3, 2.04, -0.92, 0.4, { flow: 0.6 }), lock(2.6, 0.3, 2.68, -1.02, 0.42, { flow: 0.6 })), lock(B, 0.3, B, -1.08, 0.42, { flow: 0.6 }),
  ] },
  blowout: { front: 0.52, side: 0.12, back: -0.36, fade: 0.36, nape: 0.06, locks: [] },
  perm: { front: 0.5, side: 0.12, back: 0.02, fade: 0.48, nape: 0.24, locks: [] },
  twists: { front: 0.5, side: 0.12, back: 0.02, fade: 0.5, nape: 0.3, locks: [] },
  cornrows: { front: 0.5, side: 0.12, back: -0.4, fade: 0.44, tail: 2.2, locks: [] },
  flow: { front: 0.52, side: -0.02, back: -0.46, locks: [
    // Pushed back behind the ears, out from under a cap.
    ...both(lock(1.5, 0.3, 2.1, -0.5, 0.42, { flow: 0.3, lift: 0.1 }), lock(2.1, 0.3, 2.4, -0.74, 0.46, { flow: 0.6, lift: 0.1 }), lock(2.6, 0.3, 2.8, -0.82, 0.46, { flow: 0.7, lift: 0.1 })), lock(B, 0.3, B, -0.86, 0.46, { flow: 0.7, lift: 0.1 }),
  ] },
  tucked: { front: 0.5, side: 0.04, back: -0.5, locks: [
    // Parted in the middle, behind the ears and down to the jaw.
    ...both(lock(0.04, 0.92, 1.2, 0.1, 0.5, { lift: 0.08 }), lock(1.5, 0.2, 1.72, -0.72, 0.44, { flow: 0.1 }), lock(1.9, 0.3, 2.1, -0.86, 0.5, { flow: 0.2 }), lock(2.5, 0.3, 2.6, -0.92, 0.52, { flow: 0.24 })), lock(B, 0.3, B, -0.96, 0.54, { flow: 0.24 }),
  ] },
  layers: { front: 0.42, side: -0.06, back: -0.5, locks: [
    // A short cut left alone for half a year.
    ...over(...[[-0.95, 0], [-0.68, 0.12], [-0.42, 0.2], [-0.14, 0.28], [0.14, 0.33], [0.42, 0.24], [0.7, 0.13], [0.96, 0]].map(([a, y]) => lock(a * 0.55 + 0.1, 0.9, a, y, 0.38))),
    ...both(lock(2.1, 0.2, 2.16, -0.64, 0.42, { flow: 0.2 }), lock(2.6, 0.2, 2.66, -0.72, 0.44, { flow: 0.24 })), lock(B, 0.2, B, -0.76, 0.46, { flow: 0.24 }),
  ] },
  halfup: { front: 0.5, side: 0, back: -0.5, locks: [
    // The top tied away, the rest on the shoulders.
    ...both(lock(1.5, 0.24, 1.66, -0.96, 0.46, { flow: 0.2 }), lock(2, 0.24, 2.1, -1.1, 0.52, { flow: 0.34 }), lock(2.55, 0.24, 2.62, -1.18, 0.54, { flow: 0.38 })), lock(B, 0.24, B, -1.22, 0.56, { flow: 0.38 }),
  ] },
  shag: { front: 0.5, side: -0.1, back: -0.5, locks: [] },
  sweep: { front: 0.44, side: -0.1, back: -0.5, locks: [
    // All of it over to one side, down to the cheek there.
    ...over(...[[-1, -0.22], [-0.78, -0.06], [-0.54, 0.1], [-0.28, 0.22], [0, 0.32], [0.3, 0.38], [0.62, 0.34], [0.94, 0.16]].map(([a, y]) => lock(a * 0.4 + 0.42, 0.9, a, y, 0.42))),
    ...both(lock(2.1, 0.2, 2.16, -0.7, 0.44, { flow: 0.2 }), lock(2.6, 0.2, 2.66, -0.82, 0.46, { flow: 0.24 })), lock(B, 0.2, B, -0.86, 0.48, { flow: 0.24 }),
  ] },
}
