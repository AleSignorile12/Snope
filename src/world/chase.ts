import * as THREE from 'three'
import type { Pose } from '../rider/pose'
import { height } from './terrain'

/** Metres the camera stays behind the rider. */
const BACK = 5.9
/** How far down a sitting rider can look, in radians, and how much of a look to the side is the camera going round. */
export const DOWN = 0.1
const SWING = 0.82
/** The furthest the rider's feet or head may be from the middle of the picture, in radians. */
const KEEP = 0.385
/** How much of that room the rider may use before the camera starts to go along. */
const FREE = 0.35

/** Follows a value the way a heavy thing would: it starts and stops gently, and never overshoots. */
class Glide {
  private v = 0
  constructor(public x = 0, private pace = 3) {}
  set(x: number) { this.x = x; this.v = 0; return x }
  to(goal: number, dt: number) {
    const e = Math.exp(-this.pace * dt)
    const off = this.x - goal
    const push = (this.v + this.pace * off) * dt
    this.v = (this.v - this.pace * push) * e
    return (this.x = goal + (off + push) * e)
  }
}

/** Follows something on a slope: it learns how fast the thing is going, so it isn't left behind, and rolls over the bumps. */
class Roll {
  private v = 0
  x = 0
  set(x: number) { this.x = x; this.v = 0; return x }
  to(goal: number, dt: number, pace: number) {
    if (dt <= 0) return this.x
    const e = Math.exp(-pace * dt)
    this.x += this.v * dt
    const off = goal - this.x
    this.x += (1 - e * e) * off
    this.v += ((1 - e) ** 2 / dt) * off
    return this.x
  }
}

/** The riding camera: behind the rider, a little to the inside of the turn, rising with jumps.
    By itself it depends on the pose alone, so sheets repeat exactly. Set smooth where someone plays: then it
    glides, because a camera that copies every twitch of the rider makes people ill. */
export class Chase {
  smooth = false
  /** How far a sitting rider can look, in radians. */
  reach = { side: 0.5, up: 0.2 }
  readonly eye = new THREE.Vector3()
  readonly aim = new THREE.Vector3()
  /** How far it has swung round a sitting rider. */
  side = 0
  private turn = new Glide(0, 0.8)
  private tilt = new Glide(0, 0.8)
  private lift = new Glide(0, 5)
  private ride = new Roll()
  private cushion = new Roll()
  private last = { t: NaN, x: 0, z: 0 }

  update(t: number, pose: Pose) {
    const { x, y, z } = pose
    const ground = height(x, z)
    const dt = t - this.last.t
    // A new ride, a lift back up or another mountain: start from there, don't fly over.
    const cut = !this.smooth || !(dt >= 0 && dt < 0.25) || Math.hypot(x - this.last.x, z - this.last.z) > 8
    this.last = { t, x, z }

    // Riding across the hill turns the view, but only so far.
    const want = this.smooth ? 0.36 * Math.tanh(-pose.heading / 0.6) : Math.max(-1.1, Math.min(1.1, -pose.heading))
    const turn = cut ? this.turn.set(want) : this.turn.to(want, dt)
    const up = Math.max(0, y - ground)
    const lift = cut ? this.lift.set(up) : this.lift.to(up, dt)

    // Sitting, it swings round the rider as they look about, but always stays behind them.
    const side = (this.side = -(pose.look?.x ?? 0) * pose.sit * this.reach.side)
    const swing = { x: Math.sin(side * SWING) * BACK, z: (Math.cos(side * SWING) - 1) * BACK }
    const back = z + BACK + swing.z
    const cx = x - Math.sin(this.smooth ? turn : -pose.heading) * BACK * 0.45 + swing.x
    let floor = 0
    for (let i = -2; i <= 2; i++) floor += height(cx, back + i * 2.5) / 5
    let high = Math.max(floor + 2.15, height(cx, back) + 1.3)
    // Never lose the rider behind a bump: rise until the line to their back is clear.
    for (const k of [0.25, 0.5, 0.75]) {
      const bump = height(cx + (x - cx) * k, back - BACK * k) + 0.35
      high = Math.max(high, (bump - (ground + 0.9) * k) / (1 - k))
    }
    // Look where the ground goes: down into dips, out over the flat.
    let next = 0
    for (let i = 0; i < 4; i++) next += height(x, z - 8 - i * 5) / 4
    const fall = Math.max(-4.5, Math.min(0.6, (next + 2.05 - ground) * 0.75 - 0.26))
    // But keep the rider in the lower half of the picture, however steep it gets.
    const feet = Math.atan2(ground - high, BACK)
    const down = Math.max(feet + 0.12, Math.min(feet + 0.33, Math.atan2(ground + fall - high, 19.9)))
    const tilt = cut ? this.tilt.set(down) : this.tilt.to(down, dt)
    // Whatever the smoothing says, it never goes into the snow.
    const eye = cut ? this.ride.set(high) : Math.max(this.ride.to(high, dt, 2.6), height(cx, back) + 0.9)

    this.eye.set(cx, eye + lift * 0.62, back)
    const look = this.smooth ? tilt : Math.atan2(Math.tan(tilt) * 19.9 - lift * 0.12, 19.9)
    // Gliding, it may fall behind in a wild jump. Then it slides up or down with the rider: tipping is what makes people ill.
    if (this.smooth) {
      const low = y + 1.75 - BACK * Math.tan(look + KEEP)
      const top = y - BACK * Math.tan(look - KEEP)
      const [middle, room] = [(low + top) / 2, (top - low) / 2]
      // The nearer the edge, the more it goes along, so there is no jolt when it starts.
      const off = Math.abs(this.eye.y - middle) / room
      const kept = off < FREE ? off : FREE + (1 - FREE) * Math.tanh((off - FREE) / (1 - FREE))
      const goal = middle + Math.sign(this.eye.y - middle) * kept * room
      // The rider lands from one frame to the next. The camera cushions it.
      const soft = cut ? this.cushion.set(goal) : this.cushion.to(goal, dt, 7)
      this.eye.y = Math.max(height(cx, back) + 0.9, soft)
    }
    this.aim.set(x + swing.x + Math.tan(turn) * 4.5, this.eye.y + Math.tan(look) * 19.9, z - 14 + swing.z)
  }
}
