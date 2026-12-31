import type { Pose } from '../rider/pose'
import { DOWN, RISE, TUMBLE } from './settling'

/** Scoops it takes to dig someone out, the least time between two, and how long before they get up without. */
export const SCOOPS = 5
const [SCOOP, WAIT] = [0.09, 5]
/** Knocked out of the air, a fall gets no further than this share of the tumble until the snow is there to end in. */
const HANG = 0.34

/** The snow a fall ends in: how long they are down, how deep they lie and how far they are dug out. Same in the game and in the clearing at the end of the page. */
export class Drift {
  /** Seconds left lying in the snow. */
  down = 0
  /** Scoops still to go before they can get up. */
  stuck = 0
  private lying = 0
  private dug = 9
  private deep = 0

  fall() {
    this.down = DOWN
    this.stuck = SCOOPS
    this.lying = 0
    this.dug = 9
  }

  /** Lying still under the snow, waiting to be dug out. */
  get digging() {
    return this.stuck > 0 && this.lying > 0
  }

  /** press: one scoop. high: still up in the air, so there is no snow on them yet. Says when they are free, and whether they were dug out or got tired of waiting. */
  step(dt: number, press: boolean, high = false): 'dug' | 'tired' | null {
    let free: 'dug' | 'tired' | null = null
    this.down -= high ? dt * Math.max(0, 1 - (DOWN - this.down) / TUMBLE / HANG) : dt
    this.dug += dt
    // Lies there until dug out, just before getting up.
    if (!high && this.stuck && this.down < RISE + 0.02) {
      this.down = RISE + 0.02
      this.lying += dt
      if (press && this.dug > SCOOP) {
        this.stuck--
        this.dug = 0
      }
      const tired = this.lying > WAIT
      if (tired) this.stuck = 0
      if (!this.stuck) free = tired ? 'tired' : 'dug'
    }
    const snow = !high && this.down < DOWN - TUMBLE * 0.85 ? this.stuck / SCOOPS : 0
    const to = snow && 0.25 + 0.75 * snow
    this.deep = to + (this.deep - to) * Math.exp(-16 * dt)
    return free
  }

  get pose(): Pick<Pose, 'buried' | 'dug'> {
    return this.down > 0 ? { buried: this.deep, dug: this.dug } : { buried: 0, dug: 9 }
  }
}
