import type { Ride } from '../board'
import { board } from './board'
import { skis } from './skis'
import { both, type Arms, type Stance } from './stance'

/** Where the whole body is, part of the way through: forward over the feet, round, sideways (radians), and up (metres). */
export type Key = [at: number, over: number, round: number, side: number, up: number]

/** How the body is held at this share of the way. A drop speeds up until it hits, as weight does; the rest eases in and out. */
export type Step = [at: number, stance: Stance, drop?: 'drop']

/** One way to crash: how the body turns, how it flails on the way, and how it ends up in the snow. */
export interface Fall {
  name: string
  keys: Key[]
  flail?: Stance
  /** Instead of one flail: the body at each stage of going down, one after the other. */
  steps?: Step[]
  lie: Stance
  /** When snow flies, as shares of the way through. */
  hits: [number, number, number]
  /** How hard the legs kick while lying there. */
  kick?: number
}

const T = Math.PI * 2
const MOTION = {
  // Trips over the front, once round in the air, then flat on the face with a bounce.
  somersault: { name: 'Somersault', keys: [[0, 0, 0, 0, 0], [0.36, -T * 0.5, 0.35, 0.5, 0.2], [0.72, -T, 0, 0, 0], [0.86, -T, 0, 0, 0.12], [1, -T, 0, 0, 0]], hits: [0, 0.4, 0.72] },
  // The feet slide away: down on the bottom, rocks onto the back with the legs up, and rocks up to sitting.
  bottom: { name: 'Sits down', keys: [[0, 0, 0, 0, 0], [0.34, 0, 0, 0, 0], [0.42, 0, 0.06, 0, 0.05], [0.5, 0, 0.12, 0, 0], [1, 0, 0.35, 0, 0]], hits: [0.02, 0.34, 0.54] },
  // The front edge bites: knees, hands, chest, then slides to a stop on the belly.
  knees: { name: 'Knees and hands', keys: [[0, 0, 0, 0, 0], [0.66, 0, 0, 0, 0], [0.75, 0, 0.05, 0, 0.05], [0.84, 0, 0.1, 0, 0], [1, 0, 0.2, 0, 0]], hits: [0.3, 0.48, 0.66] },
  // The skis slide out from under: down on the hip, one hand in the snow, sliding sideways to a stop.
  hip: { name: 'Hip slide', keys: [[0, 0, 0, 0, 0], [0.2, 0, -0.05, -0.3, -0.04], [0.42, 0, -0.15, -1.28, -0.57], [0.52, 0, -0.2, -1.2, -0.52], [0.62, 0, -0.26, -1.3, -0.58], [1, 0, -0.45, -1.3, -0.58]], hits: [0.1, 0.42, 0.62] },
  // Tips over sideways and rolls down the hill like a log, twice.
  log: { name: 'Log roll', keys: [[0, 0, 0, 0, 0], [0.18, -0.5, 0, -1.5, -0.38], [0.84, -T * 2, 0, -1.5, -0.38], [1, -T * 2, 0, 0, 0]], hits: [0.12, 0.42, 0.7] },
  // Dives in head first and gets stuck, legs in the air.
  dive: { name: 'Head first', keys: [[0, 0, 0, 0, 0], [0.3, -0.9, 0, 0, 0.4], [0.62, -2.95, 0, 0, -0.16], [0.74, -3.05, 0, 0, -0.3], [1, -3, 0, 0, -0.26]], hits: [0, 0.6, 0.66], kick: 0.3 },
} satisfies Record<string, Omit<Fall, 'flail' | 'steps' | 'lie'>>

const WILD: Arms = [[0.24, 0.12, -0.08], [0.46, 0.4, -0.2], [0.26, 0.02, -0.1], [0.56, 0.1, -0.3]]
const FACE: Arms = [[0.24, 0.16, 0.02], [0.42, 0.42, -0.06], [0.28, -0.02, 0.02], [0.58, 0.08, -0.06]]
// Fighting for balance: one arm swings up and back, the other reaches forward.
const BALANCE: Arms = [[0.27, 0.08, 0.04], [0.54, 0.2, 0.08], [0.24, -0.06, -0.16], [0.44, 0, -0.46]]
const BEHIND = both([0.24, -0.18, 0.1], [0.42, -0.36, 0.16])
const AHEAD = both([0.18, -0.04, -0.28], [0.22, -0.06, -0.62])
const REACH = both([0.18, 0.28, -0.04], [0.26, 0.58, -0.08])
const LONG = both([0.12, 0.26, -0.02], [0.14, 0.56, -0.02])

export const FALLS: Record<Ride, Fall[]> = {
  board: [
    { ...MOTION.somersault,
      flail: board({ hip: 0.8, back: 0.06, yaw: -0.9, fold: 0.75, open: 0, roll: 0.2, gaze: 0.2, nod: 0.3, arms: WILD, gear: [{ y: 0.2, z: 0.1, pitch: -0.3, roll: 0.2 }] }),
      lie: board({ hip: 0.24, back: -0.05, yaw: -0.38, fold: 1.42, open: 0, roll: 0.12, gaze: 0, nod: 0.6, knee: [0.4, -0.1, 0], arms: FACE, gear: [{ y: 0.12, z: 0.66, pitch: -1.05, yaw: 0.5, roll: 0.1 }] }) },
    { ...MOTION.bottom,
      steps: [
        [0.16, board({ hip: 0.8, back: 0.3, yaw: -0.6, fold: 0.15, open: 0, gaze: 0.4, nod: 0.5, knee: [0.3, 0.6, -0.5], arms: BALANCE, gear: [{ z: -0.1, pitch: 0.3 }] })],
        [0.34, board({ hip: 0.24, back: 0.5, yaw: -0.3, fold: 0.4, open: 0, gaze: 0.2, nod: 0.6, knee: [0.2, 0.9, 0], arms: BEHIND, gear: [{ z: -0.2, y: 0.04, pitch: 0.45 }] }), 'drop'],
        [0.56, board({ hip: 0.24, back: 0.5, yaw: -0.3, fold: -1.05, open: 0, gaze: 0, nod: 0.45, knee: [0.25, 0.9, 0.3], arms: FACE, gear: [{ y: 0.4, z: -0.12, pitch: 1 }] })],
        [0.82, board({ hip: 0.26, back: 0.46, yaw: -0.25, fold: 0.32, open: 0, gaze: 0, nod: 0.7, knee: [0.2, 0.9, 0], arms: both([0.22, -0.16, -0.12], [0.34, -0.24, -0.38]), gear: [{ pitch: 0.3 }] })],
      ],
      lie: board({ hip: 0.26, back: 0.46, yaw: -0.2, fold: -0.2, open: 0, roll: 0.08, gaze: 0, nod: 0.6, knee: [0.2, 0.8, 0.1], arms: BEHIND, gear: [{ pitch: 0.35, z: -0.04 }] }) },
    { ...MOTION.knees,
      steps: [
        [0.14, board({ hip: 0.82, back: -0.04, fold: 0.6, nod: 0.8, arms: BALANCE, gear: [{ pitch: -0.25, z: 0.04 }] })],
        [0.3, board({ hip: 0.46, back: 0, fold: 0.55, nod: 0.7, knee: [0.3, -0.3, -1], arms: AHEAD, gear: [{ z: 0.28, y: 0.04, pitch: -0.5 }] }), 'drop'],
        [0.48, board({ hip: 0.44, back: 0, fold: 1.2, gaze: 0.5, nod: 0.7, knee: [0.3, -0.3, -1], arms: both([0.16, 0.02, -0.3], [0.22, 0.08, -0.64]), gear: [{ z: 0.32, y: 0.06, pitch: -0.6 }] }), 'drop'],
        [0.66, board({ hip: 0.24, back: -0.05, fold: 1.44, open: 0, gaze: 0.2, nod: 0.8, knee: [0.4, -0.1, 0], arms: REACH, gear: [{ y: 0.3, z: 0.6, pitch: -1.35 }] }), 'drop'],
      ],
      lie: board({ hip: 0.24, back: -0.05, fold: 1.42, open: 0, roll: 0.08, gaze: 0, nod: 0.55, knee: [0.4, -0.1, 0], arms: REACH, gear: [{ y: 0.12, z: 0.66, pitch: -1.05, roll: 0.08 }] }) },
    { ...MOTION.log,
      flail: board({ hip: 1.05, back: 0, yaw: -0.3, fold: 0, open: 0, gaze: 0, nod: 0, arms: LONG }),
      lie: board({ hip: 0.24, back: 0.1, yaw: 1.25, fold: 1.3, open: 0, roll: -0.15, gaze: 0, nod: 0.5, knee: [0.4, 0, 0], arms: both([0.2, 0.2, 0], [0.34, 0.5, -0.04]), gear: [{ y: 0.12, z: 0.72, pitch: -1.05, roll: -0.2 }] }) },
    { ...MOTION.dive,
      flail: board({ hip: 1, back: 0.05, yaw: -0.5, fold: 0.5, open: 0, gaze: 0, nod: 0.6, arms: LONG }),
      lie: board({ hip: 1.02, back: 0, yaw: -0.45, fold: 0, open: 0, gaze: 0, nod: 0, knee: [0.35, 0, -1], arms: both([0.26, 0.06, -0.06], [0.5, 0.22, -0.14]), gear: [{ y: 0.1, roll: 0.25 }] }) },
  ],
  skis: [
    { ...MOTION.somersault,
      flail: skis({ hip: 0.8, back: 0.06, yaw: -0.3, fold: 0.75, open: 0, roll: 0.2, gaze: 0.2, nod: 0.3, arms: WILD, pole: [0.7, 0.5, 0.4], gear: [{ y: 0.26, pitch: 0.5, yaw: 0.5 }, { y: 0.1, z: 0.1, pitch: -0.5, yaw: -0.4 }] }),
      lie: skis({ hip: 0.24, back: -0.05, yaw: -0.25, fold: 1.42, open: 0, roll: 0.12, gaze: 0, nod: 0.6, knee: [0.4, 0.3, 0], arms: FACE, pole: [0.8, 0.5, 0.05], gear: [{ x: -0.12, y: 0.42, z: 0.55, pitch: -1.3, roll: 0.25 }, { x: 0.18, y: 0.1, z: 0.5, pitch: -0.5, yaw: -0.9 }] }) },
    { ...MOTION.bottom,
      steps: [
        [0.16, skis({ hip: 0.8, back: 0.3, fold: 0.15, open: 0, gaze: 0.4, nod: 0.5, knee: [0.2, 0.6, -0.6], arms: BALANCE, pole: [0.5, 0.5, -0.5], gear: [{ z: -0.14, pitch: 0.25 }, { z: -0.04, pitch: 0.12 }] })],
        [0.34, skis({ hip: 0.24, back: 0.5, yaw: -0.1, fold: 0.4, open: 0, gaze: 0.2, nod: 0.6, knee: [0.2, 0.9, 0], arms: BEHIND, pole: [0.9, 0.05, 0.3], gear: [{ x: -0.04, z: -0.2, y: 0.03, pitch: 0.3, yaw: 0.12 }, { x: 0.04, z: -0.12, pitch: 0.15, yaw: -0.15 }] }), 'drop'],
        [0.56, skis({ hip: 0.24, back: 0.5, yaw: -0.15, fold: -1.05, open: 0, gaze: 0, nod: 0.45, knee: [0.3, 0.9, 0.3], arms: FACE, pole: [0.9, 0.3, 0], gear: [{ x: -0.08, y: 0.36, z: -0.12, pitch: 0.75, yaw: 0.2 }, { x: 0.08, y: 0.24, z: -0.1, pitch: 0.5, yaw: -0.25 }] })],
        [0.82, skis({ hip: 0.26, back: 0.46, yaw: -0.12, fold: 0.32, open: 0, gaze: 0, nod: 0.7, knee: [0.2, 0.9, 0], arms: both([0.22, -0.16, -0.12], [0.34, -0.24, -0.38]), pole: [0.8, 0, -0.5], gear: [{ x: -0.08, yaw: 0.25, pitch: 0.08 }, { x: 0.08, yaw: -0.3 }] })],
      ],
      lie: skis({ hip: 0.26, back: 0.46, yaw: -0.1, fold: -0.2, open: 0, roll: 0.08, gaze: 0, nod: 0.6, knee: [0.2, 0.8, 0.1], arms: BEHIND, pole: [0.9, 0.12, 0.3], gear: [{ yaw: 0.35, x: -0.1 }, { yaw: -0.4, x: 0.1 }] }) },
    { ...MOTION.hip,
      steps: [
        [0.2, skis({ hip: 0.86, back: 0.16, fold: 0.4, open: 0, roll: 0.3, gaze: 0.6, arms: [[0.26, 0.16, -0.04], [0.5, 0.38, -0.08], [0.26, -0.1, -0.02], [0.52, -0.2, -0.02]], pole: [0.8, 0.1, 0.5], gear: [{ x: -0.04 }, { x: 0.02 }] })],
        [0.42, skis({ hip: 0.84, back: 0.26, fold: 0.55, open: 0, roll: 0.5, gaze: 0.3, knee: [0, 0.3, -1], arms: [[0.26, 0.04, -0.1], [0.46, 0.14, -0.28], [0.2, 0.2, 0.02], [0.3, 0.52, 0.04]], pole: [0.25, 0.3, 0.9], gear: [{ x: -0.06, z: -0.06, yaw: 0.06 }, { x: 0.02, z: 0.1, yaw: -0.05 }] }), 'drop'],
      ],
      lie: skis({ hip: 0.82, back: 0.28, fold: 0.45, open: -0.1, roll: 0.28, gaze: 0.1, knee: [0, 0.3, -1], arms: [[0.2, -0.16, -0.12], [0.18, -0.34, -0.36], [0.18, 0.24, 0], [0.24, 0.56, 0.02]], pole: [0.12, 0.3, 0.95], gear: [{ x: -0.08, z: -0.12, yaw: 0.12 }, { x: 0.02, z: 0.16, yaw: -0.08 }] }) },
    { ...MOTION.log,
      flail: skis({ hip: 1.06, back: 0, fold: 0, open: 0, gaze: 0, nod: 0, arms: LONG, pole: [0.1, 0.95, 0.1], gear: [{ yaw: 0.2 }, { yaw: -0.3 }] }),
      lie: skis({ hip: 0.24, back: 0.1, yaw: 1.25, fold: 1.3, open: 0, roll: -0.15, gaze: 0, nod: 0.5, knee: [0.4, 0, 0], arms: both([0.2, 0.2, 0], [0.34, 0.5, -0.04]), pole: [0.4, 0.9, 0], gear: [{ y: 0.12, z: 0.6, pitch: -0.6, yaw: 0.5 }, { x: 0.05, y: 0.2, z: 0.6, pitch: -0.9, yaw: -0.4 }] }) },
    { ...MOTION.dive,
      flail: skis({ hip: 1, back: 0.05, fold: 0.5, open: 0, gaze: 0, nod: 0.6, arms: LONG, pole: [0.3, 0.6, 0.7] }),
      lie: skis({ hip: 1.02, back: 0, yaw: -0.2, fold: 0, open: 0, gaze: 0, nod: 0, knee: [0.35, 0, -1], arms: both([0.26, 0.06, -0.06], [0.5, 0.22, -0.14]), pole: [0.85, 0.2, 0.3], gear: [{ x: -0.08, y: 0.06, yaw: 0.3, pitch: 0.3, roll: -0.2 }, { x: 0.12, y: 0.16, yaw: -0.4, pitch: -0.3, roll: 0.25 }] }) },
  ],
}

/** The body's turn at this point of a fall. */
export function turnAt({ keys }: Fall, at: number): [over: number, round: number, side: number, up: number] {
  const i = Math.max(1, keys.findIndex((k) => k[0] >= at))
  const [a, b] = [keys[i - 1], keys[i]]
  const k = Math.max(0, Math.min(1, (at - a[0]) / (b[0] - a[0])))
  const last = keys.length - 1
  // Turning keeps its pace through the middle of a roll, and only eases in and out at the ends.
  const go = (n: number) => {
    const slope = (j: number) => (j <= 0 || j >= last ? 0 : (keys[j + 1][n] - keys[j - 1][n]) / (keys[j + 1][0] - keys[j - 1][0]))
    const w = b[0] - a[0]
    const flat = (j: number) => (j > 0 && j < last && (keys[j][n] - keys[j - 1][n]) * (keys[j + 1][n] - keys[j][n]) <= 0 ? 0 : slope(j))
    const [k2, k3] = [k * k, k * k * k]
    return a[n] * (2 * k3 - 3 * k2 + 1) + flat(i - 1) * w * (k3 - 2 * k2 + k) + b[n] * (3 * k2 - 2 * k3) + flat(i) * w * (k3 - k2)
  }
  return [go(1), go(2), go(3), go(4)]
}
