import { nearest, type Air } from './air'
import type { Controls } from './controls'
import type { Landed } from './tricks'

/** Radians a second at full steer, and how quickly that gets going. */
const [SPIN, HEAVE] = [5.4, 7]
/** Let go of down this shortly before the jump and it still counts. */
const LATE = 0.3

/** Butter: crouched, weight on the tail, spinning on the snow. Jump out of it and the spin goes on in the air. */
export class Butter {
  on = false
  private low = false
  private from = 0
  private rate = 0
  private since = 9
  private turned = false
  /** Radians so far. Without a bit of a turn it is just a crouch. */
  private went = 0

  /** Down has to come after the crouch: braking first and then crouching is just braking. Returns what was done once it is over. */
  step(dt: number, c: Controls, body: Air): Landed | null {
    const low = c.push < -0.4
    if (!this.on && low && !this.low && c.jump) {
      this.on = this.turned = true
      this.from = nearest(body.spin, Math.PI)
      this.rate = this.went = 0
    }
    this.low = low
    if (this.on && low && c.jump) {
      this.since = 0
      this.rate += (-c.steer * SPIN - this.rate) * (1 - Math.exp(-HEAVE * dt))
      body.spin += this.rate * dt
      this.went += this.rate * dt
      return null
    }
    this.on = false
    this.since += dt
    if (!this.turned || this.since < LATE || c.jump) return null
    this.turned = false
    const half = Math.abs(Math.round((nearest(body.spin, Math.PI) - this.from) / Math.PI))
    return half ? { name: `Tail butter ${half * 180}`, points: 40 + 60 * half, ids: ['butter'] } : null
  }

  /** At the moment of a jump: where the turn began and how fast it is going, if it came out of a butter. */
  pop() {
    const out = this.turned && this.since < LATE && Math.abs(this.went) > 1 ? { from: this.from, rate: this.rate } : null
    this.on = this.turned = false
    return out
  }
}
