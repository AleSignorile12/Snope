import type { Pose } from '../rider/pose'

const ease = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt)
/** Moves at a steady pace, so getting up takes as long as it says. */
const walk = (from: number, to: number, step: number) => (from < to ? Math.min(to, from + step) : Math.max(to, from - step))
/** Seconds to roll head over heels, to go flat at the end of it, to get up, and to sit down or stand up. */
export const TUMBLE = 1.05
const DROP = 0.34
export const RISE = 0.75
/** The whole fall, with a moment lying still. */
export const DOWN = TUMBLE + 0.4 + RISE
const SIT = 0.75

/** The slow parts of the body: what it does in between riding, flying, falling and sitting. Nothing here ever jumps. */
export class Settling {
  sit = 0
  private lift = 0
  private off = 0
  private fall = 0
  private tumble = 0
  private land = 0
  private hit = 0

  /** down: seconds left before riding on after a fall. */
  step(dt: number, now: { air: boolean; down: number; resting: boolean }) {
    this.sit = walk(this.sit, now.resting ? 1 : 0, dt / SIT)
    // Off the same clock as the snow, so both wait for the landing.
    this.tumble = now.down > 0 ? Math.min(1, (DOWN - now.down + dt) / TUMBLE) : 0
    if (now.down <= RISE) this.fall = walk(this.fall, 0, dt / RISE)
    else if (this.tumble > 0.55) this.fall = walk(this.fall, 1, dt / DROP)
    // In two steps, so it starts gently too.
    this.off = ease(this.off, now.air ? 1 : 0, now.air ? 16 : 24, dt)
    this.lift = ease(this.lift, this.off, now.air ? 16 : 24, dt)
    this.hit = now.air ? 0 : ease(this.hit, 0, 4.5, dt)
    this.land = ease(this.land, this.hit, 14, dt)
  }

  /** Touching down at this many metres a second. */
  touch(speed: number) {
    this.hit = Math.max(0.35, Math.min(1, speed / 8)) * 1.25
  }

  get pose(): Pick<Pose, 'sit' | 'lift' | 'tumble' | 'fall' | 'land'> {
    return { sit: this.sit, lift: this.lift, tumble: this.tumble, fall: this.fall, land: Math.min(1, this.land) }
  }
}
