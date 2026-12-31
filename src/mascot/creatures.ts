import { DodecahedronGeometry, IcosahedronGeometry } from 'three'
import { ball, box, padded, Piece, pillow, tube, type P3 } from '../rider/cloth'
import { still } from './body'
import { CAT_DYES } from './cat'
import { DOG_DYES } from './dog'
import { both, eyes, type Creature, type Mode } from './drawn'
import { NATIVES } from './natives'
import { told } from './pets'
import { SHEPHERD_DYES } from './shepherd'

export type { Creature, Mode }

function mitten() {
  const p = new Piece(1)
  // Thin wool (the extra slot): its shade stays warm.
  const rings: [number, number][] = [[0, 0.1], [0.03, 0.16], [0.16, 0.2], [0.32, 0.19], [0.42, 0.165]]
  p.add(padded(rings, 0, 0, 14), 'extra', [0, 0, 0], [1, 1, 0.8])
  // One knitted band.
  p.add(padded([[0.17, 0.207], [0.27, 0.203]], 0, 0, 14), 'metal', [0, 0, 0], [1, 1, 0.8], [0, 0, 0], 5)
  // The thumb is its only arm.
  p.add(ball, 'extra', [0.235, 0.3, 0], [0.072, 0.16, 0.078], [0, 0, -0.55], 2)
  p.add(padded([[0.39, 0.16], [0.42, 0.215], [0.51, 0.22], [0.55, 0.17]], 0, 0, 14), 'shirt', [0, 0, 0], [1, 1, 0.86], [0, 0, 0], 3)
  p.add(ball, 'jacket', [0, 0.58, 0], [0.15, 0.135, 0.135], [0, 0, 0], 4)
  // One ear up, one ear down.
  p.add(ball, 'jacket', [-0.085, 0.74, 0.01], [0.045, 0.11, 0.035], [0, 0, 0.15], 4)
  p.add(ball, 'jacket', [0.09, 0.71, 0.01], [0.045, 0.075, 0.035], [0, 0, -0.2], 4).add(ball, 'jacket', [0.145, 0.735, 0.01], [0.075, 0.038, 0.035], [0, 0, -0.45], 2)
  both((s) => p.add(ball, 'white', [s * 0.058, 0.61, -0.118], [0.043, 0.048, 0.03]).add(ball, 'dark', [s * 0.05, 0.61, -0.148], [0.02, 0.026, 0.015]))
  return p
}

function ibex() {
  const p = new Piece(1)
  p.add(ball, 'jacket', [0, 0.31, 0.03], [0.155, 0.145, 0.22])
  both((s) => { for (const z of [-0.09, 0.15]) p.add(tube(0.05, 0.042, 0.2, 7), 'jacket', [s * 0.085, 0.14, z]).add(tube(0.047, 0.05, 0.05, 7), 'dark', [s * 0.085, 0.025, z]) })
  p.add(ball, 'jacket2', [0, 0.38, 0.25], [0.045, 0.06, 0.05])
  p.add(ball, 'jacket', [0, 0.45, -0.2], [0.115, 0.115, 0.13], [0, 0, 0], 2)
  p.add(ball, 'jacket2', [0, 0.405, -0.3], [0.075, 0.06, 0.075], [0, 0, 0], 2).add(ball, 'dark', [0, 0.43, -0.37], [0.03, 0.022, 0.02])
  p.add(tube(0.035, 0, 0.09, 5), 'jacket2', [0, 0.32, -0.3])
  both((s) => p.add(ball, 'jacket', [s * 0.15, 0.45, -0.17], [0.06, 0.03, 0.035], [0, 0, s * -0.35], 3))
  eyes(p, 0.475, -0.3, 0.07, 0.027)
  // Horns twice the size they should be, growing back and apart in a V. Upside down they are its sledge.
  both((s) => {
    for (let i = 0; i < 13; i++) {
      const k = i / 12
      const a = 0.35 + k * 2.55
      const r = 0.062 * (1 - k * 0.6)
      p.add(ball, i % 3 === 2 ? 'metal' : 'extra', [s * (0.055 + k * 0.23), 0.47 + Math.sin(a) * 0.29, 0.06 - Math.cos(a) * 0.27], [r, r, r], [0, 0, 0], 4)
    }
  })
  return p
}

function bird(mode: Mode) {
  const ride = mode === 'ride'
  const p = new Piece(1)
  const y = ride ? -0.06 : 0
  p.add(ball, 'jacket', [0, 0.36 + y, 0.02], [0.2, 0.2, 0.22])
  p.add(ball, 'extra', [0, 0.33 + y, -0.05], [0.165, 0.165, 0.175], [0, 0, 0], 2)
  p.add(ball, 'jacket', [0, 0.59 + y, -0.07], [0.135, 0.13, 0.135], [0, 0, 0], 3)
  p.add(tube(0, 0.035, 0.09, 6), 'dark', [0, 0.575 + y, -0.22], [1, 1, 1], [-Math.PI / 2 - 0.25, 0, 0], 3)
  eyes(p, 0.61 + y, -0.185, 0.068, 0.026)
  both((s) => p.add(box, 'metal', [s * 0.075, 0.667 + y, -0.165], [0.075, 0.03, 0.035], [0, s * -0.3, s * -0.25], 4))
  for (const a of [-0.35, 0, 0.35]) p.add(pillow(0.09, 0.03, 0.24), a ? 'jacket2' : 'extra', [Math.sin(a) * 0.12, 0.44 + y, 0.27], [1, 1, 1], [-0.7, a, 0], 4)
  both((s) => {
    if (ride) p.add(pillow(0.3, 0.05, 0.17), 'jacket2', [s * 0.29, 0.45 + y, 0], [1, 1, 1], [0, s * -0.2, s * 0.5], 5)
    else p.add(ball, 'jacket2', [s * 0.19, 0.37, 0.04], [0.045, 0.13, 0.14], [0.3, 0, 0], 5)
    p.add(tube(0.06, 0.075, 0.14, 7), 'extra', [s * 0.105, 0.12, 0], [1, 1, 1], [0, 0, 0], 2)
    // Feet like snowshoes. Going down they are skis.
    p.add(pillow(0.17, 0.075, ride ? 0.72 : 0.42), 'extra', [s * 0.115, 0.04, -0.07], [1, 1, 1], [ride ? 0.05 : 0, s * (ride ? 0 : -0.16), 0], 4)
  })
  return p
}

/** Evenly spread places on a ball. */
const spots = (n: number): P3[] => Array.from({ length: n }, (_, i) => { const y = 1 - ((i + 0.5) / n) * 2, a = i * 2.39996, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r] })

function dumpling(mode: Mode) {
  const p = new Piece(1)
  const ride = mode === 'ride'
  const [r, y] = ride ? [0.36, 0.36] : [0.2, 0.28]
  // Snow is in the extra slot, whose shade stays pale.
  p.add(ball, ride ? 'extra' : 'jacket', [0, y, 0], [r, r, r])
  // Curls of wool, or snow that stuck to it with some wool still showing.
  const curl = ride ? 0.07 : 0.085
  spots(ride ? 22 : 20).forEach(([a, b, c], i) => { if (c > -0.62) p.add(ball, ride && i % 4 ? 'extra' : 'jacket', [a * r * 0.93, y + b * r * 0.93, c * r * 0.93], [curl, curl, curl]) })
  const [f, k] = [ride ? -0.3 : -0.155, ride ? 0.04 : 0]
  p.add(ball, 'jacket2', [0, y + k, f], [0.135, 0.115, 0.09], [0, 0, 0], 2)
  eyes(p, y + k + 0.025, f - 0.078, 0.06, 0.03)
  p.add(ball, 'dark', [0, y + k - 0.025, f - 0.095], [0.026, 0.02, 0.02])
  // A pale tail and ears that stand clear of the wool: from behind that is all there is to know it by.
  p.add(ball, 'jacket2', [0, y - 0.02, r + (ride ? 0.02 : 0.05)], [0.075, 0.075, 0.06], [0, 0, 0], 3)
  both((s) => {
    p.add(ball, 'jacket', [s * r * 0.8, y + r * 1.08, 0], [0.105, 0.105, 0.05], [0, 0, 0], 3)
    for (const z of [-0.035, 0.035]) p.add(ball, 'jacket2', [s * r * 0.8, y + r * 1.08, z], [0.062, 0.062, 0.025], [0, 0, 0], 4)
    p.add(ball, 'metal', [s * (ride ? 0.2 : 0.1), ride ? 0.12 : 0.04, ride ? -0.31 : -0.07], [0.07, 0.045, 0.1], [ride ? 1.1 : 0, 0, 0], 3)
  })
  return p
}

function stone(mode: Mode) {
  const p = new Piece(1)
  const still = mode === 'ride'
  const y = still ? 0.23 : 0.29
  p.add(new DodecahedronGeometry(1, 0), 'jacket', [0, y, 0], [0.27, 0.25, 0.235], [0.3, 0.45, 0.1])
  p.add(new IcosahedronGeometry(1, 0), 'jacket', [0.17, y - 0.1, 0.06], [0.14, 0.14, 0.15], [0.4, 0, 0.5], 2)
  for (const [x, u, z, r] of [[0, 0.21, 0.02, 0.17], [-0.11, 0.18, 0.05, 0.11], [0.11, 0.17, 0, 0.12], [0.03, 0.2, -0.1, 0.1]]) p.add(ball, 'jacket2', [x, y + u, z], [r, r * 0.45, r], [0, 0, 0], 3)
  // One flower. It has been told not to mention it.
  p.add(tube(0.013, 0.013, 0.14, 5), 'jacket2', [0.05, y + 0.32, 0.02], [1, 1, 1], [0, 0, -0.15], 4)
  for (let i = 0; i < 5; i++) p.add(ball, 'extra', [0.06 + Math.cos(i * 1.257) * 0.05, y + 0.41 + Math.sin(i * 1.257) * 0.05, 0.02], [0.04, 0.04, 0.03], [0, 0, 0], 4)
  p.add(ball, 'metal', [0.06, y + 0.41, 0.02], [0.032, 0.032, 0.045], [0, 0, 0], 5)
  if (still) both((s) => p.add(box, 'dark', [s * 0.085, y + 0.02, -0.226], [0.075, 0.02, 0.03]))
  else {
    eyes(p, y + 0.03, -0.215, 0.085, 0.03, true)
    both((s) => p.add(new IcosahedronGeometry(1, 0), 'jacket', [s * 0.12, 0.045, -0.06], [0.085, 0.055, 0.1], [0, s, 0], 4))
  }
  p.add(box, 'dark', [0, y - 0.075, -0.22], [0.09, 0.018, 0.03])
  return p
}

function cloud(mode: Mode) {
  const p = new Piece(1)
  for (const [x, y, z, r] of [[0, 0.44, 0, 0.19], [-0.19, 0.4, 0.02, 0.135], [0.2, 0.41, 0.01, 0.145], [-0.1, 0.54, 0.02, 0.14], [0.09, 0.57, 0.02, 0.155], [0.02, 0.43, 0.12, 0.15]]) p.add(ball, 'jacket', [x, y, z], [r, r * 0.92, r])
  eyes(p, 0.45, -0.175, 0.07, 0.03)
  both((s) => {
    p.add(ball, 'extra', [s * 0.125, 0.4, -0.15], [0.032, 0.022, 0.02])
    p.add(tube(0.02, 0.02, 0.16, 5), 'dark', [s * 0.07, 0.2, 0], [1, 1, 1], [mode === 'ride' ? 0.5 : 0, 0, 0], 2)
    p.add(pillow(0.085, 0.075, 0.13), 'metal', [s * 0.07, 0.11, mode === 'ride' ? -0.07 : -0.02], [1, 1, 1], [0, 0, 0], 3)
  })
  // Its own weather.
  for (const [x, y, z] of [[-0.2, 0.17, 0.05], [0.2, 0.2, 0.03], [-0.17, 0.05, -0.05], [0.18, 0.03, 0.1], [0, 0.03, 0.12]]) p.add(ball, 'white', [x, y, z], [0.02, 0.02, 0.02])
  // On a string, tied to the rider's pack.
  if (mode === 'ride') {
    const [dx, dy, dz] = [-0.78, -0.5, -0.35]
    for (let i = 0; i < 24; i++) p.add(ball, 'dark', [dx * i / 23, 0.36 + dy * i / 23 - Math.sin(i / 23 * 3.14) * 0.09, dz * i / 23], [0.022, 0.018, 0.018], [0, 0, 0], 4)
  }
  return p
}

export const CREATURES = {
  chicco: {
    ...told('chicco'),
    dyes: DOG_DYES, build: (mode) => (mode === 'ride' ? still('ride', 1) : still('sit', 1)),
  },
  oscar: {
    ...told('oscar'),
    dyes: CAT_DYES, build: (mode) => (mode === 'ride' ? still('ride', 1, 'oscar') : still('sit', 1, 'oscar')),
  },
  aki: {
    ...told('aki'),
    dyes: SHEPHERD_DYES, build: (mode) => (mode === 'ride' ? still('ride', 1, 'aki') : still('sit', 1, 'aki')),
  },
  moffo: {
    name: 'Moffo', what: 'Something small that lives in a lost mitten. Nobody has seen the rest of it.',
    habit: 'Its thumb is its only arm. It says everything with it, mostly thumbs up.', down: 'Slides headfirst on its belly, thumb out for balance.',
    dyes: { extra: '#f0b23c', metal: '#e0483e', shirt: '#fff3dd', jacket: '#4b3a72', dark: '#1c1533' }, turn: [-1.05, 0, 0], build: mitten,
  },
  stambo: {
    name: 'Stambo', what: 'A very young ibex with fully grown horns.',
    habit: 'Has to stand on the highest thing around. When you sit, that is your head.', down: 'Flips over and rides its own horns like a sledge.',
    dyes: { jacket: '#a8694a', jacket2: '#f3dcb8', extra: '#54406b', metal: '#7a6391', dark: '#2a1c36' }, turn: [0.12, 0, Math.PI], build: ibex,
  },
  ptolemy: {
    name: 'Ptolemy', what: 'A snow bird with feet the size of snowshoes. The P is silent, the bird is not.',
    habit: 'Can fly. Refuses. Flaps at the last second anyway.', down: 'Skis on its own feet.',
    dyes: { jacket: '#7381b8', jacket2: '#474b8c', extra: '#fff3dd', metal: '#e0483e', dark: '#1c1533' }, build: bird,
  },
  gnocco: {
    name: 'Gnocco', what: 'A ball of brown wool with ears.',
    habit: 'Shakes all the snow off when it stops, always right next to you.', down: 'Rolls. Snow sticks to it, so it arrives twice the size and white.',
    dyes: { jacket: '#8a5a4e', jacket2: '#f6d9b4', extra: '#f4f7fb', metal: '#5b3a44', dark: '#2a1c36' }, build: dumpling,
  },
  sasso: {
    name: 'Sasso', what: 'A stone with moss, one flower and nothing to hide.',
    habit: 'Pretends to be a normal stone whenever you look.', down: 'You never see it move. It is just always there before you.',
    dyes: { jacket: '#8b90a8', jacket2: '#5f9a5c', extra: '#ee7f9b', metal: '#f0b23c', dark: '#2a2140' }, build: stone,
  },
  nim: {
    name: 'Nim', what: 'A small cloud that lost its mountain.',
    habit: 'Snows a little on whoever it likes. Lights up from inside at night.', down: 'Floats behind you on a string, boots dangling.',
    dyes: { jacket: '#b7b3ea', extra: '#ee7f9b', metal: '#e0483e', dark: '#3b3470', white: '#ffffff' }, floats: [0.12, 1.1], beside: [0.85, 0.35], build: cloud,
  },
  ...NATIVES,
} satisfies Record<string, Creature>
export type CreatureId = keyof typeof CREATURES
