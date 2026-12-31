import { demoPose } from '../game/demo'
import type { Buddy } from '../mascot/buddy'
import type { Pose } from '../rider/pose'

const ease = (k: number) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c) }
/** When things happen, in seconds: he comes, he may stay, the rider goes, stops again, looks around, and sends him home. */
export const TIMES = { come: 1, join: 6.5, stand: 8.5, off: 9.5, brake: 57, still: 59, look: 79, go: 83, end: 87 }
const [START, UP] = [0.4, 2]

/** Metres-free clock of the self-riding run: standing, speeding up, riding, braking. */
const clock = (t: number) => {
  const { off, brake, still } = TIMES
  const from = Math.min(Math.max(t - off, 0), UP)
  const to = Math.min(Math.max(t - brake, 0), still - brake)
  return START + (from * from) / (2 * UP) + Math.max(0, Math.min(t, brake) - off - UP) + to - (to * to) / (2 * (still - brake))
}

/** The whole visit as one film: a pure function of time. */
export function story(t: number): Pose {
  const { stand, off, still, look } = TIMES
  const pose = demoPose(clock(t))
  const speed = (clock(t + 0.01) - clock(t)) / 0.01
  const sit = t < off ? 1 - ease((t - stand) / 0.9) : ease((t - still) / 1.1)
  const glance = ease((t - look) / 0.8) * (1 - ease((t - look - 2.5) / 0.8))
  return { ...pose, speed: pose.speed * speed, carve: pose.carve * speed, crouch: pose.crouch * speed, heading: pose.heading * Math.min(1, speed * 2 + (1 - sit)), sit, brake: t > TIMES.brake && t < still ? 0.5 * hill((t - TIMES.brake) / (still - TIMES.brake)) : 0, look: { x: glance * -0.8, y: glance * 0.3 } }
}
const hill = (k: number) => Math.sin(Math.max(0, Math.min(1, k)) * Math.PI)

/** What is asked of him between two moments. */
export function cue(dog: Buddy, was: number, now: number) {
  for (const n of ['come', 'join', 'go'] as const) if (was < TIMES[n] && now >= TIMES[n]) dog[n]()
}
