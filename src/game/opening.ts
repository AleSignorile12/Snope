import type { Pose } from '../rider/pose'
import { layout } from '../world/layout'
import { SIZES } from '../world/park'
import type { Flight } from '../world/stage'
import { clockAt, demoPose, SPEED } from './demo'

/** Seconds from the first picture to the edge of the jump. The rider lands about two seconds later. */
const JUMP = 5.2
/** How much time stretches at the top of the jump. */
const SLOW = 0.55
/** Metres between the camera and the rider: at the start, and when riding. */
const [FAR, NEAR] = [90, 5.9]

const smooth = (a: number, b: number, t: number) => {
  const k = Math.max(0, Math.min(1, (t - a) / (b - a)))
  return k * k * k * (k * (k * 6 - 15) + 10)
}

/**
 * The website's opening shot. High over the slope, looking out at the peaks; then the camera tips over,
 * glides down the run through the gates and catches up with the rider just as they leave the jump.
 * The rider is on the self-riding run all along, so the shot ends in that run without a cut.
 */
export class Opening {
  /** Clock of the self-riding run. Carry on from here. */
  clock: number
  t = 0
  flight: Flight = { back: FAR, above: 34, look: 1, share: 1 }
  /** Back on the snow: time for the sign, and the end of the shot. */
  landed = false
  private flew = false

  constructor() {
    const edge = Math.max(...layout.ramps.filter((r) => r.main && r.z < -690).map((r) => r.z)) - SIZES.small.long
    this.clock = clockAt(edge) - JUMP
  }

  step(dt: number): Pose {
    this.t += dt
    const { t } = this
    const now = demoPose(this.clock)
    const pace = now.air && t > JUMP - 0.5 ? 1 - SLOW * now.grab : 1
    this.clock += dt * pace
    this.flight = {
      // Closes in by ratio, not by metres: the rider grows at an even pace and is never rushed at.
      back: FAR * (NEAR / FAR) ** smooth(0.3, JUMP + 0.8, t),
      above: 34 + (2.4 - 34) * smooth(0.4, 4, t),
      look: 1 - smooth(0.3, 2.8, t),
      share: 1 - smooth(JUMP - 1.4, JUMP + 1.3, t),
    }
    const pose = demoPose(this.clock)
    // Not the hop off a rail on the way there.
    if (pose.air && t > JUMP - 0.5) this.flew = true
    else if (this.flew) this.landed = true
    return { ...pose, speed: SPEED * pace }
  }
}
