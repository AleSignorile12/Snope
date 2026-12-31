import * as THREE from 'three'
import type { Pose } from '../rider/pose'
import { toRuns } from './bearings'
import { rampAt } from './props'
import { roofOf, slopeAt } from './roofs'
import { height } from './terrain'

/** Metres the camera stays behind the rider. */
const BACK = 5.9
/** How far down a sitting rider can look, in radians, and how much of a look to the side is the camera going round. */
export const DOWN = 0.1
const SWING = 0.82
/** Looking up the mountain: metres behind the rider and above the cabin's floor, and the tilt, so the summit shows above the roof. */
export const [BELOW, LOW, RAISED] = [7.6, 1.15, 0.16]
/** The furthest the rider's feet or head may be from the middle of the picture, in radians. */
const KEEP = 0.385
/** How much of that room the rider may use before the camera starts to go along. */
const FREE = 0.35
/** How far the view turns towards the runs, and at most how far the way they are pointing (radians) turns it as well. */
const [HOME, OWN] = [0.6, 0.1]
/** The view never turns further than this from straight down the mountain, nor from where they are heading: what they ride towards stays in sight. */
export const [ROUND, AWAY] = [0.9, 1.1]
/** The fastest the view turns, in radians a second. */
const PACE = 0.18

/** Follows a value the way a heavy thing would: it starts and stops gently, and never overshoots. most: its top speed. */
class Glide {
  private v = 0
  constructor(public x = 0, private pace = 3, private most = 1e9) {}
  set(x: number) { this.x = x; this.v = 0; return x }
  to(goal: number, dt: number) {
    const e = Math.exp(-this.pace * dt)
    // Far off, it goes after a goal that stays a fixed bit ahead: that is a steady pace.
    const far = (this.most * 2) / this.pace
    const off = Math.max(-far, Math.min(far, this.x - goal))
    goal = this.x - off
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

/** The riding camera: behind the rider, turned towards the runs so you always see the way, rising with jumps.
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
  /** Which way it looks: 0 straight down the mountain, plus to the right. */
  yaw = 0
  private turn = new Glide(0, 0.6, PACE)
  private tilt = new Glide(0, 0.8)
  private lift = new Glide(0, 5)
  private ride = new Roll()
  private cushion = new Roll()
  /** The roof they were last on: the camera crosses it too, not the attic. */
  private roof: Pose['roof']
  private last = { t: NaN, x: 0, z: 0 }

  update(t: number, pose: Pose) {
    if (pose.uphill) return this.climb(pose)
    const { x, y, z } = pose.seen ?? pose
    const ground = height(x, z)
    const dt = t - this.last.t
    // A new ride, a lift back up or another mountain: start from there, don't fly over.
    const cut = !this.smooth || pose.fresh || !(dt >= 0 && dt < 0.25) || Math.hypot(x - this.last.x, z - this.last.z) > 8
    this.last = { t, x, z }
    this.roof = pose.roof ?? (cut ? undefined : this.roof)

    // Towards the runs, and a little the way they're pointing. Sitting down to look at the view, it is the view again.
    const free = pose.free ?? pose.sit
    const own = -pose.heading
    const both = Math.max(own - AWAY, Math.min(own + AWAY, HOME * toRuns(x, z) + OWN * Math.tanh(own / 0.6)))
    const want = Math.max(-ROUND, Math.min(ROUND, both)) * (1 - free)
    const turn = (this.yaw = cut ? this.turn.set(want) : this.turn.to(want, dt))
    const up = Math.max(0, y - ground)
    const lift = cut ? this.lift.set(up) : this.lift.to(up, dt)

    // Sitting, it swings round the rider as they look about, but always stays behind them.
    const side = (this.side = -(pose.look?.x ?? 0) * free * this.reach.side)
    const [sin, cos] = [Math.sin(turn - side * SWING), Math.cos(turn - side * SWING)]
    /** The snow this far behind the rider. */
    const behind = (d: number) => height(x - sin * d, z + cos * d)
    const [cx, back] = [x - sin * BACK, z + cos * BACK]
    let floor = 0
    for (let i = -2; i <= 2; i++) floor += behind(BACK + i * 2.5) / 5
    let high = Math.max(floor + 2.15, height(cx, back) + 1.3)
    // Never lose the rider behind a bump: rise until the line to their back is clear.
    for (const k of [0.25, 0.5, 0.75]) {
      const bump = behind(BACK * (1 - k)) + 0.35
      high = Math.max(high, (bump - (ground + 0.9) * k) / (1 - k))
    }
    // Look where the ground goes: down into dips, out over the flat.
    let next = 0
    for (let i = 0; i < 4; i++) next += height(x + Math.sin(turn) * (8 + i * 5), z - Math.cos(turn) * (8 + i * 5)) / 4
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
      // Over a big jump it flies too, instead of going through it.
      // It starts rising before it gets to the edge, and past the end it comes down in a curve, like the rider.
      const h = this.roof
      const roof = h && Math.abs(cx - h.x) <= roofOf(h).half ? slopeAt(h, cx) - 0.16 * Math.max(0, roofOf(h).back - back) ** 2 : -1e9
      const goal = Math.max(roof + 1.3, middle + Math.sign(this.eye.y - middle) * kept * room, height(cx, back) + rampAt(cx, back) + 1.2)
      // The rider lands from one frame to the next. The camera cushions it.
      const soft = cut ? this.cushion.set(goal) : this.cushion.to(goal, dt, 7)
      this.eye.y = Math.max(height(cx, back) + rampAt(cx, back) * 0.9 + 0.7, height(cx, back) + 0.9, soft)
    }
    this.aim.set(cx + Math.sin(turn) * 19.9, this.eye.y + Math.tan(look) * 19.9, back - Math.cos(turn) * 19.9)
  }

  /** On the way up, the same seat turned round: the camera is downhill of the rider. */
  private climb({ look, free = 0, seen, ...pose }: Pose) {
    const { x, y, z } = seen ?? pose
    this.last.t = NaN
    this.yaw = 0
    this.side = -(look?.x ?? 0) * free * this.reach.side
    const [cx, cz] = [x - Math.sin(this.side * SWING) * BELOW, z - Math.cos(this.side * SWING) * BELOW]
    this.eye.set(cx, Math.max(y + LOW, height(cx, cz) + 0.9), cz)
    this.aim.set(cx, this.eye.y + Math.tan(RAISED) * 20, cz + 20)
  }
}
