import type { Tilt } from '../moves'

export type P3 = [x: number, y: number, z: number]

/** One way to hold the body. Poses are blends of these, so a new pose is a new entry. */
export interface Stance {
  /** Height of the hips against standing up straight, and how far back they are, in metres. */
  hip: number
  back: number
  /** The way the whole body and board face: 0 straight ahead, minus is to the right. */
  yaw: number
  /** The back: bent forward (minus is lying back), turned, and tipped to the left. */
  fold: number
  open: number
  roll: number
  /** How much the head looks where you're going, and how much it makes up for a bent back. */
  gaze: number
  nod: number
  /** The way knees point: outwards, up, back. */
  knee: P3
  /** Left elbow and hand, then right: outwards, up and back from the shoulder, in arm lengths. */
  arms: Arms
  /** The way a ski pole points from the hand: outwards, up, back. */
  pole: P3
  /** The board, or the left and right ski. */
  gear: [Required<Tilt>, Required<Tilt>]
}
export type Arms = [P3, P3, P3, P3]
type Change = Partial<Omit<Stance, 'gear'>> & { gear?: Tilt[] }

/** Everything the body can do. Each has a list of takes, so it never looks the same every time. */
export const ACTIONS = ['ride', 'left', 'right', 'tuck', 'brake', 'air', 'spin', 'flip', 'land', 'sit', 'push', 'kneel'] as const
export type Action = (typeof ACTIONS)[number]
export type Takes = Record<Action, Stance[]>

const FLAT: Required<Tilt> = { x: 0, y: 0, z: 0, pitch: 0, yaw: 0, roll: 0 }
export const tilts = (g: Tilt[] = []): Stance['gear'] => [{ ...FLAT, ...g[0] }, { ...FLAT, ...(g[1] ?? g[0]) }]
export const from = (base: Stance) => (c: Change): Stance => ({ ...base, ...c, gear: c.gear ? tilts(c.gear) : base.gear })
export const both = (elbow: P3, hand: P3): Arms => [elbow, hand, elbow, hand]

type Shape = number | Shape[] | { [k: string]: Shape }
const lerp = (a: Shape, b: Shape, k: number): Shape => {
  if (typeof a === 'number') return a + ((b as number) - a) * k
  if (Array.isArray(a)) return a.map((v, i) => lerp(v, (b as Shape[])[i], k))
  return Object.fromEntries(Object.keys(a).map((n) => [n, lerp(a[n], (b as { [k: string]: Shape })[n], k)]))
}
/** Part of the way from one stance to another. */
export const blend = (a: Stance, b: Stance, k: number): Stance =>
  k <= 0 ? a : k >= 1 ? b : (lerp(a as unknown as Shape, b as unknown as Shape, k) as unknown as Stance)
