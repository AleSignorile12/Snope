import type { Look } from '../rider/pose'

/** Seconds without looking around before the view starts to wander by itself. */
const WAIT = 5
/** Where it wanders: right, up, seconds to get there, seconds to stay. Ends where it starts. */
const WANDER = [
  [-0.75, 0.15, 5, 2.5], [-0.35, 0.6, 3.5, 2], [0.45, 0.35, 5, 1.5], [0.85, 0.1, 3.5, 2.5], [0.2, -0.25, 4, 1.5], [0, 0, 3, 4],
]
/** A finger crosses this share of the screen to look all the way to one side. */
const SWIPE = 0.38

const clamp = (v: number) => Math.max(-1, Math.min(1, v))
const smooth = (k: number) => k * k * k * (k * (k * 6 - 15) + 10)

/** Looking around while sitting: by mouse, by finger, or by itself after a while. Knows nothing about drawing. */
export class Gaze {
  readonly look: Look = { x: 0, y: 0 }
  private to = { x: 0, y: 0 }
  private from = { x: 0, y: 0 }
  private quiet = 0
  private leg = -1
  private legT = 0
  private sitting = false

  /** calm: never moves unless you move it. */
  constructor(private calm: () => boolean) {}

  /** The mouse is here, as shares of the screen from its middle: -1 to 1, right and down. */
  point(x: number, y: number) {
    if (this.sitting) this.aim(x, -y)
  }

  /** A finger moved by this share of the screen. */
  swipe(dx: number, dy: number) {
    if (this.sitting) this.aim(this.to.x + dx / SWIPE, this.to.y - dy / SWIPE)
  }

  /** A finger is on the view: hold still, and carry on from what is on screen now. */
  touch() {
    this.aim(this.look.x, this.look.y)
  }

  /** A new picture: straight ahead again, at once. */
  centre() {
    this.look.x = this.look.y = 0
    this.aim(0, 0)
  }

  private aim(x: number, y: number) {
    this.to = { x: clamp(x), y: clamp(y) }
    this.quiet = 0
    this.leg = -1
  }

  step(dt: number, sitting: boolean, held: boolean) {
    if (sitting !== this.sitting) {
      this.sitting = sitting
      this.aim(0, 0)
    }
    this.quiet = held ? 0 : this.quiet + dt
    if (sitting && !this.calm() && this.quiet > WAIT) this.wander(dt)
    // Slow and soft while sitting. Back behind the rider quickly when the ride goes on.
    const k = 1 - Math.exp(-(sitting ? (held ? 9 : 3.2) : 6) * dt)
    this.look.x += (this.to.x - this.look.x) * k
    this.look.y += (this.to.y - this.look.y) * k
  }

  private wander(dt: number) {
    this.legT += dt
    const now = WANDER[this.leg]
    if (!now || this.legT > now[2] + now[3]) {
      this.leg = (this.leg + 1) % WANDER.length
      this.legT = 0
      this.from = { ...this.to }
    }
    const [x, y, time] = WANDER[this.leg]
    const k = smooth(Math.min(1, this.legT / time))
    this.to = { x: this.from.x + (x - this.from.x) * k, y: this.from.y + (y - this.from.y) * k }
  }
}
