import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { ball, bead, box, Piece, pillow, tube, type P3, type Slot, type Weave } from '../rider/cloth'

/** On its feet, or on its own way down the mountain. */
export type Mode = 'stand' | 'ride'
export interface Creature {
  name: string
  /** What it is, its one odd habit, and how it gets down. Read by the player. */
  what: string
  habit: string
  down: string
  /** Its colours, in the slots the clothes use. Pale parts go in extra or shirt, where the shade stays clean. */
  dyes: Partial<Record<Slot, string>>
  weave?: Weave
  /** Turned this way while riding, then set down on the snow again. */
  turn?: P3
  /** How far it floats above the snow, standing and riding. */
  floats?: [number, number]
  /** Metres to the right of the rider and behind them. */
  beside?: [number, number]
  build: (mode: Mode) => Piece
}

// Everything looks towards minus z, like the rider, and stands on y = 0. About 0.7 m tall: 20 to 26 game pixels.
export const NO: P3 = [0, 0, 0]
export const both = (add: (side: number) => void) => [-1, 1].forEach(add)

/** Two eyes. Dark on light fur; on dark fur they get a white ring. */
export const eyes = (p: Piece, y: number, z: number, gap: number, r = 0.032, ring = false) => both((s) => {
  if (ring) p.add(ball, 'white', [s * gap, y, z], [r * 1.5, r * 1.5, r])
  p.add(ball, 'dark', [s * gap, y, z - (ring ? r * 0.8 : 0)], [r, r * 1.15, r * 0.7])
  p.add(ball, 'white', [s * gap - r * 0.35, y + r * 0.5, z - r * (ring ? 1.4 : 0.7)], [r * 0.4, r * 0.4, r * 0.3])
})

/** A leg, an arm or a neck from one place to another, round at both ends. */
export function limb(p: Piece, slot: Slot, from: P3, to: P3, r0: number, r1: number, part = 3) {
  const [a, b] = [new Vector3(...from), new Vector3(...to)]
  const way = b.clone().sub(a)
  const turn = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.clone().normalize()))
  p.add(tube(r1, r0, way.length(), 7), slot, a.clone().addScaledVector(way, 0.5).toArray() as P3, [1, 1, 1], [turn.x, turn.y, turn.z], part)
  return p.add(bead, slot, from, [r0, r0, r0], NO, part).add(bead, slot, to, [r1, r1, r1], NO, part)
}

/** Something long and round along a line of places, each with its own thickness: a tail, a neck, an ear. */
export function chain(p: Piece, slot: Slot, line: [x: number, y: number, z: number, r: number][], part = 4, each = 4) {
  for (let i = 0; i < line.length - 1; i++) for (let k = i ? 1 : 0; k <= each; k++) {
    const [x, y, z, r] = line[i].map((v, n) => v + ((line[i + 1][n] - v) * k) / each)
    p.add(bead, slot, [x, y, z], [r, r, r], NO, part)
  }
  return p
}

/** A drawing moved and turned into another one. */
export const put = (into: Piece, it: Piece, at: P3 = NO, turn: P3 = NO) => into.join(it, new Matrix4().makeRotationFromEuler(new Euler(...turn)).setPosition(...at))

/** Somebody on a board of their own (slots pack and pack2), the size of Chicco's. */
export function aboard(it: Piece, at: P3 = NO, turn: P3 = NO) {
  const p = new Piece(1).add(pillow(0.32, 0.045, 0.98, 0.75), 'pack', [0, 0.025, 0.02], [1, 1, 1], NO, 6)
  for (const z of [-0.33, 0.37]) p.add(box, 'pack2', [0, 0.04, z], [0.3, 0.02, 0.07], NO, 6)
  return put(p, it, [at[0], at[1] + 0.045, at[2]], turn)
}
