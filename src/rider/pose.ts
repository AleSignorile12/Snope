import type { Object3D } from 'three'
import type { Ride } from './board'
import type { Outfit } from './rider'
import type { MoveId } from './moves'
import type { Action } from './stances/stance'

/** Which version of each action to play. Any number will do; it wraps round. */
export type Take = Partial<Record<Action | 'fall' | 'look', number>>

/** Where a sitting rider looks: -1 to 1, right and up. */
export interface Look { x: number; y: number }

/** Anything that can act out a Pose. */
export interface Actor {
  readonly root: Object3D
  readonly ride: Ride
  wear(outfit: Outfit): void
  update(t: number, pose: Pose): void
  /** What presses on the snow, straight after an update. */
  prints(pose: Pose): Print[]
}

/** The sole of the board or one ski: its middle, the way it points over the ground, and half its length and width. */
export interface Print { x: number; y: number; z: number; dx: number; dz: number; half: number; wide: number }

/** Everything the renderer needs to know about the rider this frame. */
export interface Pose {
  x: number
  y: number
  /** Wrapped into one repeat of the slope. */
  z: number
  speed: number
  heading: number
  pitch: number
  /** Tilt of the ground from side to side, plus when it is higher on the right. */
  bank?: number
  /** -1 left to 1 right. */
  carve: number
  brake: number
  /** 0 standing, 1 deep crouch. */
  crouch: number
  /** 0 to 1, hand to board. */
  grab: number
  /** Which grab or style move. The plain grab if left out. */
  move?: MoveId
  /** 0 to 1, how far a held move has turned into its bigger version. */
  tweak?: number
  /** 0 riding, 1 sitting in the snow. */
  sit: number
  /** Straight ahead if left out. */
  look?: Look
  /** On the snow: 0 riding forwards, half a turn riding switch. */
  spin: number
  flip: number
  air: boolean
  /** The next five are 0 to 1 and may be left out. How far off the ground it feels: eases in and out of `air`. */
  lift?: number
  /** Pulled in tight for a spin or a flip. */
  curl?: number
  /** Soaking up a landing. */
  land?: number
  take?: Take
  /** How far through rolling head over heels, from tripping to lying still. */
  tumble?: number
  /** Lying in the snow after a fall. On the way back to 0 the rider gets up on hands and knees. */
  fall?: number
  /** Sideways position of the track this far behind the rider; NO_TRACK where there is none. */
  trailX: (behind: number) => number
}

export const NO_TRACK = 1e6
