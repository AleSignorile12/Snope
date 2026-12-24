import { DOWN, RISE, Settling } from '../game/settling'
import type { Pose } from '../rider/pose'

/** What a pose asks for. High is metres above the snow, slow is how much of the riding speed is left. */
export type Ask = Partial<Pick<Pose, 'carve' | 'brake' | 'crouch' | 'grab' | 'sit' | 'spin' | 'flip' | 'lift' | 'curl' | 'land' | 'tumble' | 'fall'>> & { high?: number; go?: number; lookX?: number; lookY?: number }
export interface Act {
  name: string
  /** The moment that shows it best on the sheet. */
  at: number
  /** Seconds before it starts over. Poses you hold have none. */
  loop?: number
  /** How many ways there are to do it. 3 if left out. */
  takes?: number
  ask: (t: number) => Ask
}

const part = (v: number) => Math.max(0, Math.min(1, v))
const smooth = (k: number) => k * k * (3 - 2 * k)
const hold = (name: string, ask: Ask): Act => ({ name, at: 0, ask: () => ask })
/** A jump of a second and a half, with a landing and a breather after it. */
const jump = (name: string, at: number, up: (k: number) => Ask): Act => ({
  name, at, loop: 3.2,
  ask: (t) => {
    const k = part((t - 0.5) / 1.4)
    const edge = part(k * 8) * part((1 - k) * 8)
    const soak = t < 1.9 ? 0 : part((t - 1.9) / 0.09) * (1 - smooth(part((t - 1.99) / 0.5)))
    return { crouch: t < 0.5 ? smooth(t / 0.5) * 0.8 : 0.8 * (1 - part(k * 8)), high: 6 * k * (1 - k), lift: edge, land: soak, ...up(k) }
  },
})
const turning = (k: number) => part(k / 0.12) * part((0.92 - k) / 0.14)
const turned = (k: number) => smooth(part((k - 0.04) / 0.86)) * Math.PI * 2

/** The game's own fall, t seconds after tripping. */
export function fallAt(t: number): Ask {
  const body = new Settling()
  for (let s = 0; s < t; s += 1 / 60) body.step(1 / 60, { air: false, down: Math.max(0, DOWN - s), resting: false })
  const { tumble, fall } = body.pose
  return { tumble, fall, go: t < 0 ? 1 : t > DOWN - 0.1 ? 0.4 : 0.8 * Math.exp(-(t < DOWN - RISE ? 1.8 * t : 9)) }
}

/** Every pose of the rider, for the sheet and the live page. */
export const ACTS: Act[] = [
  hold('Ride', {}),
  hold('Carve left', { carve: -1 }),
  hold('Carve right', { carve: 1 }),
  hold('Crouch', { crouch: 1 }),
  hold('Brake', { brake: 1, go: 0.35 }),
  jump('Air', 1.1, () => ({})),
  jump('Grab', 1.2, (k) => ({ grab: smooth(part((k - 0.12) / 0.16)) * smooth(part((0.9 - k) / 0.16)) })),
  jump('Spin', 1.02, (k) => ({ spin: turned(k), curl: turning(k) })),
  jump('Flip', 1.12, (k) => ({ flip: turned(k), curl: turning(k) })),
  jump('Land', 2.02, () => ({})),
  { name: 'Fall', takes: 5, at: 0.6 + DOWN - RISE - 0.1, loop: DOWN + 1.8, ask: (t) => fallAt(t - 0.6) },
  { name: 'Stand up', at: 0.7 + RISE * 0.5, loop: RISE + 2, ask: (t) => fallAt(Math.max(DOWN - RISE, t - 0.7 + DOWN - RISE)) },
  hold('Sit', { sit: 1, go: 0 }),
  { name: 'Look around', at: 1.6, loop: 8, ask: (t) => ({ sit: 1, go: 0, lookX: Math.sin((t / 8) * Math.PI * 2) * 0.95, lookY: Math.sin((t / 4) * Math.PI * 2) * 0.4 }) },
]
