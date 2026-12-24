import type { Ride } from './board'

/** How a board or a ski is moved from under the rider: metres and radians. */
export interface Tilt { x?: number; y?: number; z?: number; pitch?: number; yaw?: number; roll?: number }
/** Which ski (0 left, 1 right; the board is 0) and where on it a hand holds. */
export type Reach = [gear: 0 | 1, x: number, y: number, z: number]
export type Way = '' | 'left' | 'right' | 'up' | 'down'

export interface Move {
  name: string
  ride: Ride
  /** Shift grabs. Space, pressed again in the air, is for style. */
  key: 'grab' | 'style'
  way: Way
  points: number
  /** What the body does, in one plain line. */
  how: string
  left?: Reach
  right?: Reach
  gear: Tilt[]
  /** How far the back bends forward. */
  fold: number
  hips?: number
  /** What it turns into when held. */
  held?: string
  /** Only reached by holding another one. */
  tweak?: true
}

// Regular stance: left foot in front. On the board -x is the nose and -z the toe edge; on a ski -z is the tip.
const board = (name: string, key: Move['key'], way: Way, points: number, how: string, more: Pick<Move, 'gear' | 'fold'> & Partial<Move>): Move => ({ name, ride: 'board', key, way, points, how, ...more })
const skis = (name: string, key: Move['key'], way: Way, points: number, how: string, more: Pick<Move, 'gear' | 'fold'> & Partial<Move>): Move => ({ name, ride: 'skis', key, way, points, how, ...more })

export const MOVES = {
  indy: board('Indy', 'grab', '', 100, 'Back hand on the toe edge, between your feet.', { right: [0, 0.1, 0.1, -0.17], gear: [{ y: 0.24 }], fold: 0.95 }),
  melon: board('Melon', 'grab', 'left', 120, 'Front hand on the heel edge, between your feet.', { left: [0, -0.1, 0.1, 0.17], gear: [{ y: 0.26, pitch: 0.25 }], fold: 0.7, held: 'method' }),
  method: board('Method', 'grab', 'left', 220, 'A melon with the board pulled up behind your back.', { left: [0, -0.12, 0.1, 0.17], gear: [{ y: 0.26, z: 0.3, pitch: -1 }], fold: 0.1, hips: 0.72, tweak: true }),
  mute: board('Mute', 'grab', 'right', 120, 'Front hand on the toe edge, between your feet.', { left: [0, -0.1, 0.1, -0.17], gear: [{ y: 0.24 }], fold: 0.95, held: 'japan' }),
  japan: board('Japan', 'grab', 'right', 220, 'A mute with the front knee dropped and the board pulled behind you.', { left: [0, -0.16, 0.1, -0.17], gear: [{ y: 0.2, z: 0.24, pitch: -0.8, yaw: -0.3 }], fold: 0.5, hips: 0.66, tweak: true }),
  nose: board('Nose grab', 'grab', 'up', 140, 'Front hand on the nose, back leg straight.', { left: [0, -0.74, 0.18, 0], gear: [{ x: 0.1, y: 0.2, roll: -0.5 }], fold: 0.8 }),
  tail: board('Tail grab', 'grab', 'down', 140, 'Back hand on the tail, front leg straight.', { right: [0, 0.74, 0.18, 0], gear: [{ x: -0.1, y: 0.2, roll: 0.5 }], fold: 0.8 }),
  shifty: board('Shifty', 'style', '', 90, 'Turn the board one way and your chest the other, then bring it back.', { gear: [{ y: 0.12, yaw: 1 }], fold: 0.35, hips: 0.72 }),
  rocket: board('Rocket air', 'style', 'up', 180, 'Both hands on the nose, board pointing at the sky.', { left: [0, -0.76, 0.18, 0.08], right: [0, -0.74, 0.18, -0.1], gear: [{ x: 0.12, y: 0.24, roll: -0.95 }], fold: 0.7 }),
  stale: board('Stalefish', 'style', 'down', 170, 'Back hand behind the back leg, on the heel edge.', { right: [0, 0.1, 0.1, 0.17], gear: [{ y: 0.26, pitch: 0.25 }], fold: 0.7 }),

  safety: skis('Safety', 'grab', '', 100, 'Hand on the ski of the same side, under the boot.', { right: [1, 0.09, 0.1, 0.02], gear: [{ y: 0.24, pitch: 0.12 }, { y: 0.28, pitch: 0.12 }], fold: 0.8 }),
  mute2: skis('Mute', 'grab', 'left', 140, 'Cross the skis. Opposite hand, in front of the binding.', { right: [0, 0.02, 0.1, -0.42], gear: [{ x: 0.06, y: 0.3, yaw: -0.38, pitch: 0.25 }, { x: -0.06, y: 0.22, yaw: 0.38, pitch: 0.25 }], fold: 1 }),
  japan2: skis('Japan', 'grab', 'right', 200, 'One leg straight, the other tucked. Reach behind to the opposite ski.', { left: [1, -0.02, 0.1, 0.36], gear: [{ y: 0.06, z: -0.12, pitch: 0.2 }, { x: -0.1, y: 0.36, z: 0.18, pitch: -0.35, yaw: 0.35 }], fold: 0.6 }),
  truck: skis('Truck driver', 'grab', 'up', 200, 'Both hands on the tips, legs straight. Like a very large steering wheel.', { left: [0, 0, 0.12, -0.78], right: [1, 0, 0.12, -0.78], gear: [{ y: 0.24, z: -0.2, pitch: 0.85 }, { y: 0.24, z: -0.2, pitch: 0.85 }], fold: 0.6 }),
  tail2: skis('Tail grab', 'grab', 'down', 160, 'Same-side hand all the way back to the tail.', { right: [1, 0.04, 0.08, 0.74], gear: [{ y: 0.14, pitch: -0.45 }, { y: 0.32, z: 0.12, pitch: -0.75 }], fold: 0.1, hips: 0.72 }),
  spread: skis('Spread eagle', 'style', '', 90, 'Legs and arms as wide as they go.', { gear: [{ x: -0.34, y: 0.16, roll: -0.35, yaw: 0.25 }, { x: 0.34, y: 0.16, roll: 0.35, yaw: -0.25 }], fold: 0.1, hips: 0.76 }),
  daffy: skis('Daffy', 'style', 'up', 150, 'One ski forward, one back. A very big step.', { gear: [{ y: 0.24, z: -0.4, pitch: 0.75 }, { y: 0.24, z: 0.4, pitch: -0.75 }], fold: 0.05, hips: 0.78 }),
  kosak: skis('Kosak', 'style', 'down', 160, 'Legs up in front and wide apart, hands down between them.', { left: [0, 0.2, 0.3, -0.1], right: [1, -0.2, 0.3, -0.1], gear: [{ x: -0.32, y: 0.42, z: -0.36, pitch: 0.5, yaw: 0.3 }, { x: 0.32, y: 0.42, z: -0.36, pitch: 0.5, yaw: -0.3 }], fold: 0.75, hips: 0.7 }),
} satisfies Record<string, Move>
export type MoveId = keyof typeof MOVES
export const moves = Object.entries(MOVES) as [MoveId, Move][]

/** The move a button and a direction ask for. Style has fewer, so other directions fall back to the plain one. */
export const pickMove = (ride: Ride, key: Move['key'], way: Way): MoveId => {
  const mine = moves.filter(([, m]) => m.ride === ride && m.key === key && !m.tweak)
  return (mine.find(([, m]) => m.way === way) ?? mine[0])[0]
}
