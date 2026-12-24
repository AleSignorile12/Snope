import type { Ride } from '../rider/board'
import { NO_TRACK, type Pose } from '../rider/pose'
import { actPose, type Act } from '../rider/preview'
import { DOWN, RISE, Settling } from '../game/settling'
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
const ease = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt)

/** The rider playing in the snow at the bottom of the page. Widths are in picture pixels; knows nothing about drawing. */
export class Romp {
  x: number
  way = 1
  heading = 0
  /** Seconds of sitting left. They start out admiring the view. */
  rest = 4
  private act: { act: Act; t: number } | null = null
  private down = 0
  private speed = 0
  private turns = 0
  private hits = 0
  private sinceHit = 99
  private cross = false
  private next = 0
  private settling = new Settling()
  private picker = new Picker()

  constructor(private wide: number, private ride: () => Ride, private tell: (what: 'land' | 'up') => void) {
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
    return this.down > 0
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
    this.act = null
    this.down = DOWN
    return true
  }

  step(dt: number): Pose {
    this.sinceHit += dt
    this.rest = Math.max(0, this.rest - dt)
    const before = this.heading
    if (this.down > 0) {
      this.down -= dt
      this.speed = ease(this.speed, 0, 3, dt)
      if (this.down < RISE) this.heading = ease(this.heading, 0, 3, dt)
      if (this.down <= 0 && this.cross) {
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
    this.x += this.going * dt
    this.x = Math.max(20, Math.min(this.wide - 20, this.x))

    const lying = this.down > 0
    const air = this.flying
    this.settling.step(dt, { air, down: this.down, resting: this.rest > 0 && this.speed < 0.15 })
    const slow = this.settling.pose
    const base = actPose(this.act?.act ?? {}, this.act ? this.act.t : OVER)
    const pose: Pose = {
      ...base, ...slow,
      // Metres for the wind in the scarf: more than on screen, so it streams.
      x: this.x / 14, speed: this.speed * 8, heading: this.heading, trailX: () => NO_TRACK,
      carve: air || lying ? 0 : Math.max(-1, Math.min(1, ((before - this.heading) / Math.max(dt, 0.001)) * 0.45)),
      land: Math.max(base.land ?? 0, slow.land ?? 0), take: this.picker.take,
    }
    this.picker.step(pose)
    return pose
  }
}
