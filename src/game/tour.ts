import type { TimeId } from '../look/palettes'
import { NO_TRACK, type Pose } from '../rider/pose'
import { layout, regionAt, regions } from '../world/layout'
import { SIZES } from '../world/park'
import { height, pathX } from '../world/terrain'

type P = { x: number; y: number; z: number }
/** One picture from the air: the camera drifts from one place to another and looks at something. */
interface Shot { from: P; to: P; look: P; end?: P; time: number; words: string }

/** The day goes by on the way: in the middle of these pictures the light changes. Seconds into the picture, and how long it takes. */
const TURNS: Record<number, [from: TimeId, to: TimeId]> = { 1: ['day', 'golden'], 3: ['golden', 'night'] }
const [TURN, SLOW] = [0.95, 1.5]
/** Which of the ten finds are shown, from top to bottom. The rest stay a secret. */
const SHOWN = [1, 4, 7]
const high = (x: number, z: number, up: number): P => ({ x, z, y: height(x, z) + up })
const mix = (a: P, b: P, k: number): P => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k })
/** Never still, never sudden: it is already moving when the picture opens, and slows a little at the end. */
const drift = (k: number) => k * (1.35 - 0.35 * k)

/** Over the mountain in use, right after it was opened: the way down, a few places worth finding, and its biggest jump. */
function shots(news: string): Shot[] {
  const list: Shot[] = [{
    from: high(pathX(40), 40, 46), to: high(pathX(-70), -70, 34), time: 4.4, words: '',
    look: { ...high(pathX(-160), -160, 60) }, end: high(pathX(-190), -190, 2),
  }]
  for (const i of SHOWN) {
    const f = layout.finds[i]
    // From the side of the run, so you see which way to leave it.
    const side = Math.sign(pathX(f.z) - f.x) || 1
    const over = (aside: number, back: number, up: number): P => {
      const [x, z] = [f.x + side * aside, f.z + back]
      return { x, z, y: Math.max(height(x, z) + 15, height(f.x, f.z) + up) }
    }
    list.push({ from: over(34, 92, 34), to: over(20, 58, 24), look: high(f.x, f.z, 5), time: 3.4, words: `${regions()[regionAt(f.z)].name}. Look for the tall gold flag.` })
  }
  const main = layout.ramps.filter((r) => r.main)
  const jump = main.reduce((a, b) => (SIZES[b.size].rise > SIZES[a.size].rise ? b : a))
  list.push({ from: high(jump.x + 13, jump.z + 46, 19), to: high(jump.x + 8, jump.z + 20, 15), look: high(jump.x, jump.z - 26, 4), time: 3, words: news })
  return list
}

/** The short film when a new mountain opens. Nobody is in it. */
export class Tour {
  private shots: Shot[]
  private n = 0
  private t = 0
  done = false

  constructor(news: string) {
    this.shots = shots(news)
  }

  /** True when the next picture begins, so whoever draws can wipe. */
  step(dt: number): boolean {
    this.t += dt
    if (this.done || this.t < this.shots[this.n].time) return false
    if (this.n === this.shots.length - 1) {
      this.done = true
      return false
    }
    this.n++
    this.t = 0
    return true
  }

  /** One light is wiped away by the next: 0 to 1. The same light twice when nothing changes. */
  get light(): { from: TimeId; to: TimeId; k: number } {
    const turn = TURNS[this.n]
    if (turn) return { from: turn[0], to: turn[1], k: Math.max(0, Math.min(1, (this.t - TURN) / SLOW)) }
    const now: TimeId = this.n < 1 ? 'day' : this.n < 3 ? 'golden' : 'night'
    return { from: now, to: now, k: 1 }
  }
  get words() {
    return this.shots[this.n].words
  }
  /** Nobody, standing under the camera: what is near and far is worked out from there. */
  get pose(): Pose {
    const { eye } = this.view
    return { x: eye.x, y: height(eye.x, eye.z), z: eye.z, speed: 0, heading: 0, pitch: 0, carve: 0, brake: 0, crouch: 0, grab: 0, sit: 0, spin: 0, flip: 0, air: false, lift: 0, curl: 0, land: 0, take: {}, trailX: () => NO_TRACK }
  }
  get view(): { eye: P; aim: P } {
    const { from, to, look, end, time } = this.shots[this.n]
    const k = drift(Math.min(1, this.t / time))
    return { eye: mix(from, to, k), aim: end ? mix(look, end, k * k * (3 - 2 * k)) : look }
  }
}
