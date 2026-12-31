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
  /** Wearing lamps that light the snow. */
  readonly glows?: boolean
  wear(outfit: Outfit): void
  update(t: number, pose: Pose): void
  /** What presses on the snow, straight after an update. */
  prints(pose: Pose): Print[]
  /** Whoever is with them now: two at most. */
  readonly pals?: Pal[]
  /** Told when the picture is taller than wide: little room to the sides. */
  narrow?: boolean
}

/** Someone riding along, who leaves marks of their own. */
export interface Pal { pose: Pose; prints: Print[] }

/** The sole of the board or one ski: its middle, the way it points over the ground, and half its length and width. */
export interface Print { x: number; y: number; z: number; dx: number; dz: number; half: number; wide: number }

/** A pet's place in the cabin or the cannon. way: how far it has hopped there from where it sat, 0 to 1. high: how high that hop goes.
    tip: nose up, in radians. fly: in the air, not sitting. */
export interface Berth { x: number; y: number; z: number; way: number; high: number; heading: number; tip: number; fly: boolean }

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
  /** Weight on one end, on a rail or on the snow: 1 the nose, -1 the tail. */
  press?: number
  /** 0 to 1, hand to board. */
  grab: number
  /** Which grab or style move. The plain grab if left out. */
  move?: MoveId
  /** 0 to 1, how far a held move has turned into its bigger version. */
  tweak?: number
  /** 0 riding, 1 sitting in the snow. */
  sit: number
  /** Reaching out to somebody beside you while sitting: with the left (0) or right hand (1), to this place in the world, and how far on the way, 0 to 1. */
  stroke?: { hand: 0 | 1; x: number; y: number; z: number; k: number }
  /** No idea where they are. turn: the head, -1 left to 1 right. tilt: to one side, hand: up to the head, both 0 to 1. rub: that hand, -1 to 1. */
  puzzle?: { turn: number; tilt: number; hand: number; rub: number }
  /** Sitting on a bench instead of in the snow. */
  bench?: boolean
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
  /** Just landed a trick: 1, then fading. Some clothes join in. */
  cheer?: number
  /** Soaking up a landing. */
  land?: number
  take?: Take
  /** How far through rolling head over heels, from tripping to lying still. */
  tumble?: number
  /** Lying in the snow after a fall. On the way back to 0 the rider gets up on hands and knees. */
  fall?: number
  /** How freely the view turns with the look, 0 to 1. Left out, that is only while sitting. */
  free?: number
  /** Being carried up: the picture looks up the mountain, from behind a rider who faces it. */
  uphill?: boolean
  /** The camera keeps to this place instead of the rider. */
  seen?: { x: number; y: number; z: number }
  /** The camera starts anew from here, instead of gliding on. */
  fresh?: boolean
  /** Nothing of the rider shows below this plane: y and z are its direction, at is how far along it lies. */
  cut?: { y: number; z: number; at: number }
  /** On the way up: the places of the pets that came along, the first one's first. */
  aboard?: Berth[]
  /** Height of the snow at any place. Left out, the rider stands on a plane. */
  ground?: (x: number, z: number) => number
  /** Up on the roof of this house. */
  roof?: { x: number; z: number; w: number }
  /** Sliding along a rail: no snow under the board. */
  rail?: boolean
  /** Snow on top of someone lying in it, 1 to 0, and the seconds since they last dug at it. */
  buried?: number
  dug?: number
  /** Sideways position of the track this far behind the rider; NO_TRACK where there is none. */
  trailX: (behind: number) => number
}

export const NO_TRACK = 1e6
