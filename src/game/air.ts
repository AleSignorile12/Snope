import type { Ride } from '../rider/board'
import { MOVES, pickMove, type Move, type MoveId, type Way } from '../rider/moves'
import type { Controls } from './run'
import { trick, type Landed } from './tricks'

const TAU = Math.PI * 2
const QUARTER = Math.PI / 2
/** Radians a second at full input. */
const SPIN = 7.1
const FLIP = 6.4
/** Stay tucked in this long and you turn faster and faster, over so many seconds, up to this much. Only big jumps have the time. */
const WIND = { from: 0.6, over: 1.3, more: 0.5 }
/** How quickly a turn gets going: a body has weight. */
const HEAVE = 11
/** A turn let go of this recently still carries into a grab. */
const CARRY = 0.35
/** How briskly the body rights itself once you let go: on the way up, on the way down, just above the snow. Low on purpose, so letting go late costs you the landing. */
const RIGHT = { up: 2.6, down: 4.2, near: 5.5 }
/** How quickly the hands come back up after a grab. */
const RELEASE = 4.5
/** A grab still held this far, after this long in the air, has no hands to land with. */
const HANGING = { grab: 0.5, time: 0.6 }
/** Seconds a grab is held before it turns into its bigger version, and the least that counts. */
const TWEAK = 0.55
const LEAST = 0.22

const ease = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt)
export const nearest = (angle: number, step: number) => Math.round(angle / step) * step

const wayOf = (c: Controls): Way => {
  if (Math.max(Math.abs(c.steer), Math.abs(c.push)) < 0.4) return ''
  return Math.abs(c.steer) > Math.abs(c.push) ? (c.steer < 0 ? 'left' : 'right') : c.push > 0 ? 'up' : 'down'
}

/** Everything the rider does between take-off and landing. */
export class Air {
  /** Thrown in from above. That is no jump, so its air time pays nothing. */
  thrown = false
  /** Half a turn while riding switch, so it carries from one jump to the next. */
  spin = 0
  flip = 0
  grab = 0
  tweak = 0
  /** 0 to 1, pulled in tight while turning. */
  curl = 0
  move: MoveId | undefined
  /** The grab asked for. The hand lets go of the last one before it becomes the move. */
  private want: MoveId | undefined
  /** Seconds since takeoff. */
  time = 0
  /** Seconds since touching down. */
  private landed = 9
  private from = 0
  private rate = { spin: 0, flip: 0 }
  private since = { spin: 9, flip: 9 }
  /** Seconds of turning without letting go. */
  private wound = { spin: 0, flip: 0 }
  /** Left a rail, and the way the spin onto it went. */
  private off270 = false
  private came = 0
  private butter = false
  private key: Move['key'] | null = null
  private way: Way = ''
  private held = 0
  private done = new Map<MoveId, number>()

  get switch() {
    return Math.abs(Math.round(this.spin / Math.PI)) % 2 === 1
  }

  /** rail: straight off a rail, where the board may still be sideways. butter: out of one, with the turn it has already made. */
  leave(rail = false, butter: { from: number; rate: number } | null = null) {
    this.time = this.held = this.landed = 0
    this.thrown = false
    this.off270 = rail
    if (!rail) this.came = 0
    this.butter = !!butter
    this.from = butter ? butter.from : nearest(this.spin, rail ? QUARTER : Math.PI)
    this.rate = { spin: butter ? butter.rate : 0, flip: 0 }
    this.since = { spin: butter ? 0 : 9, flip: 9 }
    this.wound = { spin: 0, flip: 0 }
    this.key = null
    this.done.clear()
  }

  /** soon: the snow is close, so everything straightens out for the landing. rail: coming down on one, where sideways is fine too. */
  step(dt: number, c: Controls, ride: Ride, rising: boolean, soon: boolean, rail: boolean) {
    this.time += dt
    const key = c.grab ? 'grab' : c.style ? 'style' : null
    if (key) this.reach(dt, c, ride, key)
    else {
      this.key = null
      this.grab = ease(this.grab, 0, RELEASE, dt)
    }
    const settle = soon ? RIGHT.near : rising ? RIGHT.up : RIGHT.down
    this.turn('spin', -c.steer * SPIN, rail ? QUARTER : Math.PI, settle, dt, key !== null, soon)
    this.turn('flip', -c.push * FLIP, TAU, settle, dt, key !== null, soon)
    this.curl = ease(this.curl, !key && !soon && (c.steer || c.push) ? 1 : 0, 9, dt)
  }

  /** Arrows turn you while your hands are free. During a grab the last turn just keeps going. */
  private turn(axis: 'spin' | 'flip', ask: number, step: number, settle: number, dt: number, busy: boolean, soon: boolean) {
    const { rate, since } = this
    if (ask && !busy) {
      this.wound[axis] += dt
      const more = 1 + WIND.more * Math.max(0, Math.min(1, (this.wound[axis] - WIND.from) / WIND.over))
      rate[axis] = ease(rate[axis], ask * more, HEAVE, dt)
      since[axis] = 0
      this[axis] += rate[axis] * dt
      return
    }
    if (busy && !soon && since[axis] < CARRY) {
      rate[axis] *= Math.exp(-0.35 * dt)
      this[axis] += rate[axis] * dt
      return
    }
    since[axis] += dt
    this.wound[axis] = 0
    // The turn runs out of swing while the body rights itself, instead of stopping dead.
    const pace = settle
    const to = nearest(this[axis] + rate[axis] * 0.15, step)
    rate[axis] += ((to - this[axis]) * pace * pace - 2 * pace * rate[axis]) * dt
    this[axis] += rate[axis] * dt
  }

  private reach(dt: number, c: Controls, ride: Ride, key: Move['key']) {
    const way = wayOf(c)
    // A new button, or a new direction while holding it, is a new grab.
    if (key !== this.key || (way && way !== this.way)) {
      const next = pickMove(ride, key, way)
      if (next !== this.base()) this.held = 0
      this.want = next
      this.key = key
      this.way = way
    }
    if (this.want !== this.move) {
      if (this.grab > 0.04) {
        this.grab = ease(this.grab, 0, 18, dt)
        return
      }
      this.move = this.want
      this.tweak = 0
    }
    this.grab = ease(this.grab, 1, 13, dt)
    this.held += dt
    const bigger = (MOVES[this.move!] as Move).held as MoveId | undefined
    const big = bigger && this.held > TWEAK
    this.tweak = ease(this.tweak, big ? 1 : 0, 9, dt)
    const now = big ? bigger : this.move!
    this.done.set(now, (this.done.get(now) ?? 0) + dt)
  }
  private base() {
    return this.key ? this.want : undefined
  }

  /** How far off a clean landing: spin, flip. */
  get off(): [number, number] {
    return [Math.abs(this.spin - nearest(this.spin, Math.PI)), Math.abs(this.flip - nearest(this.flip, TAU))]
  }

  /** Coming down with a hand still on the board or the skis. */
  get hanging() {
    return this.grab > HANGING.grab && this.time > HANGING.time
  }

  /** rail: onto a rail, where a quarter turn is as good as a half. */
  land(ride: Ride, rail = false): Landed | null {
    const grabs = [...this.done].filter(([, s]) => s >= LEAST)
    // A method was a melon first; only the bigger one counts.
    const list = grabs.filter(([id]) => !grabs.some(([other]) => (MOVES[id] as Move).held === other))
    const done = trick({ ride, switch: Math.abs(Math.round(this.from / QUARTER)) % 4 === 2, spin: nearest(this.spin, rail ? QUARTER : Math.PI) - this.from, flip: this.flip, grabs: list, time: this.thrown ? 0 : this.time, butter: this.butter, on: rail, off: this.off270, came: this.came })
    this.came = rail ? Math.sign(Math.round((this.spin - this.from) / QUARTER)) : 0
    // What is left of the flip straightens out on the snow.
    this.flip -= nearest(this.flip, TAU)
    return done
  }

  /** On the snow: hands back up, and after a while turn round to face forwards again. */
  ride(dt: number, revert: boolean) {
    this.curl = ease(this.curl, 0, 12, dt)
    this.landed += dt
    this.grab = ease(this.grab, 0, 9 * Math.min(1, this.landed / 0.12), dt)
    this.flip = ease(this.flip, 0, 5, dt)
    this.spin = ease(this.spin, nearest(this.spin, revert ? TAU : Math.PI), 4, dt)
    if (Math.abs(this.spin - nearest(this.spin, TAU)) < 0.01) this.spin -= nearest(this.spin, TAU)
  }

  /** Lying in the snow, then up again facing forwards. */
  tumble(dt: number, left: number) {
    this.grab = ease(this.grab, 0, 12, dt)
    this.spin = ease(this.spin, nearest(this.spin, TAU), 3, dt)
    this.curl = ease(this.curl, 0, 12, dt)
    this.flip = ease(this.flip, nearest(this.flip, TAU), 8, dt)
    if (left <= 0) this.flip = this.spin = 0
  }
}
