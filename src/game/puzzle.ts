import type { Pose } from '../rider/pose'

/** Lost: standing still, looking around, and scratching their head about it. t: seconds since they stopped. */
const [LEFT, RIGHT, SCRATCH] = [0.35, 1.25, 2.2]
/** When the picture may change: the hand is still up there. */
export const PUZZLED = 3.9

const part = (v: number) => Math.max(0, Math.min(1, v))
const smooth = (k: number) => k * k * (3 - 2 * k)

export function puzzled(t: number): NonNullable<Pose['puzzle']> {
  const to = (at: number, over = 0.3) => smooth(part((t - at) / over))
  const hand = to(SCRATCH, 0.4)
  // Scratches in two goes, with a moment to think in between.
  const s = t - SCRATCH - 0.4
  const busy = s > 0 && (s % 1.05) < 0.75 ? 1 : 0
  return {
    // Left, all the way right, and back to what is in front of them.
    turn: -to(LEFT) + 2 * to(RIGHT, 0.45) - 1.15 * to(SCRATCH, 0.35),
    tilt: hand, hand, rub: busy * Math.sin(s * 24),
  }
}
