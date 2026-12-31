import type { Ride } from '../rider/board'
import { NO_TRACK, type Pose } from '../rider/pose'
import { actPose, type Act } from '../rider/preview'
import { Drift } from '../game/drift'
import { RISE, Settling } from '../game/settling'
import { Picker } from '../game/takes'

const TRICKS: Record<Ride, Act[]> = {
  board: [{ moves: ['indy'] }, { flip: 1 }, { half: 2 }, { moves: ['method'], tweak: true }, { flip: -1 }, { half: -4 }, { moves: ['rocket'] }],
  skis: [{ moves: ['daffy'] }, { flip: 1 }, { half: 2 }, { moves: ['spread'] }, { flip: -1 }, { half: -4 }, { moves: ['kosak'] }],
}
/** actPose crouches until UP and touches down at LAND; PACE plays it a little faster. */
const [UP, LAND, OVER, PACE] = [0.7, 2.5, 3.3, 1.3]
/** How far they turn to ride across the picture, in radians. Not all the way: we stay behind them. */
const ACROSS = 1.2
/** Hits this close together, in seconds, add up. The third one knocks them over. */
const PATIENCE = 6
/** Knocked out of the air they come down fast, in metres and seconds. */
const WEIGHT = 13
const round = (a: number) => Math.round(a / (Math.PI * 2)) * Math.PI * 2
const ease = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt)

/** The rider playing in the snow at the bottom of the page. Widths are in picture pixels; knows nothing about drawing. */
export class Romp {
  x: number
  way = 1
  heading = 0
  /** Seconds of sitting left. They start out admiring the view. */
  rest = 4
  private act: { act: Act; t: number } | null = null
  private drift = new Drift()
  private press = false
  /** What was still going on when they were knocked out of the air. */
  private loose = { y: 0, vy: 0, spin: 0, flip: 0, curl: 0, grab: 0 }
  private last: Pose | null = null
  private speed = 0
  private turns = 0
  private hits = 0
  private sinceHit = 99
  private cross = false
  private next = 0
  private settling = new Settling()
  private picker = new Picker()

  constructor(private wide: number, private ride: () => Ride, private tell: (what: 'land' | 'thud' | 'free' | 'up') => void) {
    this.x = wide * 0.3
  }

  size(wide: number) {
    this.x *= wide / this.wide
    this.wide = wide
  }

  /** The little jump in the middle: where it starts, on either side. */
  get jump() {
    return { x: this.wide * 0.56, half: 26 }
  }
  get pace() {
    return 26 + this.wide * 0.15
  }
  get flying() {
    return !!this.act && this.act.t > UP && this.act.t < LAND
  }
  get lying() {
    return this.drift.down > 0
  }
  /** Under the snow until someone digs. */
  get digging() {
    return this.drift.digging
  }
  /** One scoop, taken at the next step. */
  scoop() {
    this.press = true
  }
  /** Pixels a second, right is plus. */
  get going() {
    return this.speed * this.pace * (-Math.sin(this.heading) / Math.sin(ACROSS))
  }

  trick() {
    this.rest = 0
    if (this.act || this.lying) return false
    const list = TRICKS[this.ride()]
    this.act = { act: list[this.next++ % list.length], t: 0 }
    return true
  }

  /** A snowball landed on them. Returns whether it knocked them over. Every third quick one makes them throw back. */
  hit() {
    this.hits = this.sinceHit < PATIENCE ? this.hits + 1 : 1
    this.sinceHit = 0
    this.rest = 0
    const enough = this.hits >= 3
    if (enough) {
      this.cross = true
      this.hits = 0
    }
    if (this.lying) return false
    if (!enough && !this.flying) {
      this.settling.touch(7)
      return false
    }
    const { y = 0, spin = 0, flip = 0, curl = 0, grab = 0 } = this.last ?? {}
    this.loose = { y, vy: y > 0 ? -1.5 : 0, spin, flip, curl, grab }
    this.act = null
    this.drift.fall()
    return true
  }

  step(dt: number): Pose {
    this.sinceHit += dt
    this.rest = Math.max(0, this.rest - dt)
    const before = this.heading
    if (this.lying) {
      if (this.drift.step(dt, this.press, this.loose.y > 0)) this.tell('free')
      this.drop(dt)
      this.speed = ease(this.speed, 0, 3, dt)
      if (this.drift.down < RISE) this.heading = ease(this.heading, 0, 3, dt)
      if (!this.lying && this.cross) {
        this.cross = false
        this.tell('up')
      }
    } else {
      const edge = Math.max(30, Math.min(40, this.wide * 0.18))
      if ((this.way > 0 && this.x > this.wide - edge) || (this.way < 0 && this.x < edge)) {
        this.way = -this.way
        // Every few times across, a sit down to look at the moon.
        if (++this.turns % 5 === 0) this.rest = 5
      }
      if (!this.act) {
        this.heading = ease(this.heading, this.rest ? 0 : -this.way * ACROSS, this.rest ? 4 : 2.8, dt)
        this.speed = ease(this.speed, this.rest ? 0 : 1, this.rest ? 4 : 2, dt)
        const { x, half } = this.jump
        const gap = (x - this.way * half - this.x) * this.way
        if (!this.rest && gap > 0 && gap < Math.abs(this.going) * (UP / PACE)) this.trick()
      } else {
        this.act.t += dt * PACE
        if (this.act.t >= LAND && this.act.t - dt * PACE < LAND) this.tell('land')
        if (this.act.t > OVER) this.act = null
      }
    }
    this.press = false
    this.x += this.going * dt
    this.x = Math.max(20, Math.min(this.wide - 20, this.x))

    const { lying, loose } = this
    const air = this.flying || (lying && loose.y > 0)
    this.settling.step(dt, { air, down: this.drift.down, resting: this.rest > 0 && this.speed < 0.15 })
    const slow = this.settling.pose
    const base = actPose(this.act?.act ?? {}, this.act ? this.act.t : OVER)
    const pose: Pose = {
      ...base, ...slow, ...this.drift.pose, ...(lying ? { y: loose.y, spin: loose.spin, flip: loose.flip, curl: loose.curl, grab: loose.grab, move: this.last?.move, air } : {}),
      // Metres for the wind in the scarf: more than on screen, so it streams.
      x: this.x / 14, speed: this.speed * 8, heading: this.heading, trailX: () => NO_TRACK,
      carve: air || lying ? 0 : Math.max(-1, Math.min(1, ((before - this.heading) / Math.max(dt, 0.001)) * 0.45)),
      land: Math.max(base.land ?? 0, slow.land ?? 0), take: this.picker.take,
    }
    this.picker.step(pose)
    return (this.last = pose)
  }

  /** Out of the air and into the snow, while the turn they were in runs out. */
  private drop(dt: number) {
    const { loose } = this
    if (loose.y > 0) {
      loose.vy -= WEIGHT * dt
      loose.y = Math.max(0, loose.y + loose.vy * dt)
      if (!loose.y) this.tell('thud')
    }
    loose.spin = ease(loose.spin, round(loose.spin), 3, dt)
    loose.flip = ease(loose.flip, round(loose.flip), 8, dt)
    loose.curl = ease(loose.curl, 0, 12, dt)
    loose.grab = ease(loose.grab, 0, 12, dt)
  }
}
