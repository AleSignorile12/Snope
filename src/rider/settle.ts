import type { Ride } from './board'
import { MOVES, type Move, type Tilt } from './moves'
import type { Pose } from './pose'
import { BOARD_TAKES } from './stances/board'
import { FALLS, type Fall, type Step } from './stances/falls'
import { SKI_TAKES } from './stances/skis'
import { BENCHES } from './stances/bench'
import { blend, type Action, type Arms, type Stance, type Takes } from './stances/stance'

export const TAKES: Record<Ride, Takes> = { board: BOARD_TAKES, skis: SKI_TAKES }
/** Seconds before riding straight ahead changes to another way of standing. */
const RESTLESS = 7

export const part = (v: number) => Math.max(0, Math.min(1, v))
export const smooth = (k: number) => k * k * (3 - 2 * k)

/** The grab in hand, and the bigger one it turns into. */
export function grabOf(pose: Pose, ride: Ride): { move: Move; more: Move } {
  const move: Move = MOVES[pose.move ?? (ride === 'skis' ? 'safety' : 'indy')]
  return { move, more: move.held ? MOVES[move.held as keyof typeof MOVES] : move }
}

export const fallOf = (pose: Pose, ride: Ride): Fall => FALLS[ride][(pose.take?.fall ?? 0) % FALLS[ride].length]

// What the arms do while looking at the view: nothing, a hand over the eyes, or pointing at it.
const SHADE = { elbow: [0.24, 0.1, -0.14], hand: [-0.08, 0.38, -0.3] } as const
const POINT = { elbow: [0.24, 0.02, -0.16], hand: [0.46, 0.14, -0.4] } as const

/** Works out how the body is held right now, from everything the pose asks for at once. */
export function settle(t: number, pose: Pose, ride: Ride): Stance {
  const all = TAKES[ride]
  const { tweak = 0, land = 0, curl = 0, tumble = 0, fall = 0 } = pose
  const of = (a: Action) => all[a][(pose.take?.[a] ?? 0) % all[a].length]
  // Riding switch, turns and leans swap sides.
  const lean = pose.carve * Math.cos(pose.spin)
  const n = Math.floor(t / RESTLESS) + 300
  const still = (i: number) => all.ride[i % all.ride.length]
  let s = pose.take?.ride === undefined ? blend(still(n - 1), still(n), smooth(part((t % RESTLESS) / 1.4))) : of('ride')
  s = blend(s, of(lean > 0 ? 'right' : 'left'), part(Math.abs(lean)))
  s = blend(s, of('brake'), smooth(part(pose.brake)))
  s = blend(s, of('tuck'), part(pose.crouch))
  s = blend(s, of('air'), part(pose.lift ?? (pose.air ? 1 : 0)) * 0.95)
  if (curl > 0) s = blend(s, blend(of('spin'), of('flip'), smooth(part(Math.abs(pose.flip) * 2))), part(curl) * 0.95)
  if (pose.grab > 0) s = blend(s, held(all.air[0], pose, ride, tweak), smooth(part(pose.grab)))
  s = blend(s, of('land'), smooth(part(land)))
  if (pose.press) s = pressed(s, pose.press, ride)
  const crash = fallOf(pose, ride)
  if (crash.steps) s = tumble < 1 ? staged(s, crash, tumble) : s
  else if (crash.flail) s = blend(s, crash.flail, smooth(part(tumble / 0.12)) * smooth(part((1 - tumble) / 0.2)))
  // A crash goes straight down. Getting up from it, and sitting down or standing up, go by way of hands on the ground.
  if (fall > 0 && tumble < 1 && !crash.steps) s = blend(s, crash.lie, smooth(fall))
  // Onto a bench and up again there is nothing to push off from.
  if (pose.bench) s = blend(s, BENCHES[ride], smooth(pose.sit))
  for (const [by, end, k] of [[of('push'), of('sit'), pose.bench ? 0 : pose.sit], [of('kneel'), crash.lie, tumble < 1 ? 0 : fall]] as const) {
    if (k > 0) s = k < 0.5 ? blend(s, by, smooth(k * 2)) : blend(by, end, smooth(k * 2 - 1))
  }
  const gesture = [null, SHADE, POINT][((pose.take?.look ?? 0) + ((pose.look?.x ?? 0) > 0 ? 1 : 0)) % 3]
  if (gesture && pose.sit > 0) s = { ...s, arms: wave(s.arms, gesture, pose) }
  // The body goes along with a hand that reaches out.
  if (pose.stroke) s = { ...s, roll: s.roll + (pose.stroke.hand ? -0.3 : 0.3) * smooth(pose.stroke.k) }
  return s
}

const WIDE: Arms = [[0.27, 0.12, 0.04], [0.52, 0.36, 0.06], [0.27, 0.12, 0.04], [0.52, 0.36, 0.06]]
const mixArms = (a: Arms, b: Arms, k: number) => a.map((p, i) => p.map((v, n) => v + (b[i][n] - v) * k)) as Arms

/** The body part of the way down, between two stages of a fall. */
function staged(start: Stance, { steps = [], lie }: Fall, at: number): Stance {
  let [t0, a] = [0, start]
  for (const [t1, b, drop] of [...steps, [1, lie] as Step]) {
    if (at < t1) {
      const k = (at - t0) / (t1 - t0)
      return blend(a, b, drop ? k * k : smooth(k))
    }
    ;[t0, a] = [t1, b]
  }
  return a
}

/** Raises the hand on the side you look at. */
function wave(arms: Arms, to: typeof SHADE | typeof POINT, pose: Pose): Arms {
  const x = pose.look?.x ?? 0
  const amount = (side: number) => smooth(part((x * side - 0.3) / 0.35)) * smooth(part(pose.sit * 2 - 1))
  const towards = (a: readonly number[], b: readonly number[], k: number) => a.map((v, i) => v + (b[i] - v) * k) as Arms[0]
  const [l, r] = [amount(-1), amount(1)]
  return [towards(arms[0], to.elbow, l), towards(arms[1], to.hand, l), towards(arms[2], to.elbow, r), towards(arms[3], to.hand, r)]
}

/** Leaning over one end, so the other comes up. */
function pressed(s: Stance, press: number, ride: Ride): Stance {
  const skis = ride === 'skis'
  const gear = s.gear.map((g) => ({ ...g, pitch: g.pitch - (skis ? press * 0.34 : 0), roll: g.roll + (skis ? 0 : press * 0.36) })) as Stance['gear']
  return { ...s, gear, hip: s.hip * 0.94, back: s.back - (skis ? press * 0.16 : 0), fold: s.fold + (skis ? press * 0.3 : 0), roll: s.roll + (skis ? 0 : press * 0.34) }
}

function held(air: Stance, pose: Pose, ride: Ride, tweak: number): Stance {
  const { move, more } = grabOf(pose, ride)
  const mix = (a: number, b: number) => a + (b - a) * tweak
  const gear = [0, 1].map((i) => {
    const [a, b]: Tilt[] = [move.gear[i] ?? {}, more.gear[i] ?? {}]
    return Object.fromEntries((['x', 'y', 'z', 'pitch', 'yaw', 'roll'] as const).map((n) => [n, mix(a[n] ?? 0, b[n] ?? 0)])) as Required<Tilt>
  }) as Stance['gear']
  // Tip towards the hand that reaches, so the body opens up instead of balling up.
  const reach = (move.left ? 1 : 0) - (move.right ? 1 : 0)
  return {
    ...air, gear,
    hip: mix(move.hips ?? 0.66, more.hips ?? 0.66) / 0.75,
    fold: mix(move.fold, more.fold),
    open: air.open + mix(move === MOVES.shifty ? -0.7 : 0, more === MOVES.coffin ? 0 : move === MOVES.shifty ? -0.7 : 0),
    roll: reach * 0.22,
    arms: tweak && more.arms ? mixArms(move.arms ?? WIDE, more.arms, tweak) : move.arms ?? WIDE,
  }
}
