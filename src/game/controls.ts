import type { Feature } from './line'

/** What the player is asking for this frame. */
export interface Controls {
  /** -1 left to 1 right. Spins in the air. */
  steer: number
  /** -1 slow down (backflip in the air) to 1 go faster (front flip in the air). */
  push: number
  /** Held to crouch, released to jump. */
  jump: boolean
  grab: boolean
  /** The other family of moves in the air. Pressing jump again up there does the same. */
  style?: boolean
  /** Anything was pressed or tapped just now. Digs you out of the snow. */
  press?: boolean
}

export type RunEvent =
  | { kind: 'gate'; points: number; streak: number }
  | { kind: 'miss' }
  | { kind: 'trick'; name: string; points: number; /** On its own, before a row or gates make it more. */ worth: number; ids: string[]; flips?: number; chain: number; times: number; /** What the song made of it: 3 on a drop, a little over 1 on any beat, else 1. Already in the points. */ boost: number; /** Ramps and rails taken in one go, this one last. Empty when it stands alone. */ line: Feature[]; air?: { seconds: number; points: number } }
  | { kind: 'land'; hard: number }
  | { kind: 'fall' }
  /** Out of the snow again: by yourself, or because you lay there long enough. */
  | { kind: 'free'; dug: boolean }
  | { kind: 'find'; name: string }
  | { kind: 'bottom' }
