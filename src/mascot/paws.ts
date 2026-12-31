import { solidsNear } from '../world/layout'
import { gait } from './acts'

/** An angle within half a turn of nothing. */
export const short = (a: number) => ((((a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI
export interface At { x: number; y: number; z: number }

/** Closer than this he is there, and further than this he isn't any more. */
const [THERE, GONE] = [0.14, 0.55]
/** How hard he can push off, in metres a second, every second. */
const PUSH = 15

/** Pushes someone out of whatever hard thing they are in. */
export function outOf(at: At, room: number) {
  for (const s of solidsNear(at.x, at.z)) {
    const [dx, dz] = [at.x - s.x, at.z - s.z]
    const [far, least] = [Math.hypot(dx, dz), s.r + room]
    if (far >= least) continue
    const k = least / Math.max(far, 0.01)
    at.x = s.x + dx * k
    at.z = s.z + dz * k
  }
}

/** Getting somewhere on his own legs, any way over the snow. */
export class Paws {
  vx = 0
  vz = 0
  yaw = 0
  stride = 0
  /** How fast the legs go, in metres a second. */
  gait = 0
  there = false
  /** Longer legs take fewer steps. */
  size = 1
  /** Metres a second. */
  get speed() { return Math.hypot(this.vx, this.vz) }

  /** One step towards a place that moves along with drift. facing: which way he turns once he is there. */
  step(dt: number, at: At, to: { x: number; z: number }, drift: { x: number; z: number }, top: number, facing: number) {
    const [dx, dz] = [to.x - at.x, to.z - at.z]
    const far = Math.hypot(dx, dz)
    const facingIt = Math.abs(short(facing - this.yaw)) < (this.there ? 1.2 : 0.3)
    this.there = facingIt && far < (this.there ? GONE : THERE) && Math.hypot(drift.x, drift.z) < 1.5
    // Near enough, only turning round is left.
    const near = far < THERE
    // Fast until close, and never past it.
    const pace = this.there || near ? 0 : Math.min(top, 0.45 + far * 2)
    let [wx, wz] = [drift.x + (dx / Math.max(far, 1e-3)) * pace, drift.z + (dz / Math.max(far, 1e-3)) * pace]
    const much = Math.hypot(wx, wz)
    if (much > top) { wx *= top / much; wz *= top / much }
    const [ax, az] = [wx - this.vx, wz - this.vz]
    const push = Math.min(1, (PUSH * dt) / Math.max(1e-6, Math.hypot(ax, az)))
    this.vx += ax * push
    this.vz += az * push
    at.x += this.vx * dt
    at.z += this.vz * dt
    outOf(at, 0.3)
    const { speed } = this
    const way = speed > 0.45 && !this.there && !near ? Math.atan2(-this.vx, -this.vz) : facing
    const turn = short(way - this.yaw)
    const by = Math.sign(turn) * Math.min(Math.abs(turn), Math.abs(turn) * 8 * dt + 0.6 * dt)
    this.yaw = short(this.yaw + by)
    // Turning on the spot takes steps too.
    this.gait = Math.max(speed, dt ? Math.min(1.2, Math.abs(by / dt) * 0.3) : 0)
    this.stride += gait(this.gait / this.size).rate * dt
  }
}
