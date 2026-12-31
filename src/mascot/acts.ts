import { STAND, type Stand } from './joints'

/** Everything he can be busy with. */
export const ACTS = ['run', 'ask', 'ride', 'jump', 'slide', 'call', 'sit', 'sleep'] as const
export type Act = (typeof ACTS)[number]

/** What an act may want to know. */
export interface Around {
  /** The clock, for what never stops: wagging, panting, breathing. */
  t: number
  speed: number
  carve: number
  /** Which way his rider is, turned from straight ahead: minus is right. */
  you: number
  /** Where the rider looks while sitting: -1 to 1, right and up. */
  look: { x: number; y: number }
  /** How far through his strides he is, in strides. */
  stride: number
  /** Sitting on his board, or 0: in the snow. */
  board: number
}

const { sin, PI, max, min, floor } = Math
export const part = (a: number, b: number, k: number) => { const c = max(0, min(1, (k - a) / (b - a))); return c * c * (3 - 2 * c) }
/** Up and down again between a and b. */
export const hill = (a: number, b: number, k: number) => (k <= a || k >= b ? 0 : sin(((k - a) / (b - a)) * PI))
/** A number that stays the same for one beat, 0 to 1. */
export const dice = (n: number) => { const x = sin(n * 127.1 + 3.7) * 43758.5; return x - floor(x) }

/** How the legs go at a speed. A paw on the snow stays where it is while the dog moves over it: so many strides a second, no more and no less.
    reach: how far a paw swings to the front and the back; duty: the part of a stride it stands; off: when each paw begins. */
export function gait(speed: number) {
  const fast = part(1.8, 4.5, speed)
  const reach = 0.1 + 0.1 * fast + 0.03 * part(5, 9, speed)
  const duty = 0.56 - 0.32 * fast
  const off = [[0, 0], [0.5, 0.13], [0.5, 0.52], [0, 0.64]].map(([trot, gallop]) => trot + (gallop - trot) * fast)
  return { fast, reach, duty, off, rate: (speed * duty) / (2 * reach) }
}
/** Where a leg is in its own stride, 0 to 1: it stands until duty. */
export const legAt = (stride: number, off: number) => { const u = stride + off; return u - floor(u) }

/** From one stand to another, in place. */
export const toward = (s: Stand, to: Stand, k: number) => { for (const n of Object.keys(s) as (keyof Stand)[]) s[n] += (to[n] - s[n]) * k }
/** Shaking the snow off, from the head down to the tail. */
const shake = (s: Stand, k: number, from: number, to: number) => {
  const much = hill(from, to, k)
  const w = (late: number) => sin((k - from) * 34 - late) * much
  s.tilt += w(0) * 0.5; s.lean += w(0.9) * 0.3; s.wag += w(2) * 0.9; s.up += w(0.5) * 0.7; s.fold += w(0.8) * 0.8
  if (much > 0.2) s.shut = 1
}
/** Sitting: a round behind, a straight front, the tail on the snow. */
export const seated = (s: Stand) => Object.assign(s, {
  high: 0.262, back: 0.04, pitch: 1.0, bend: -0.6, neck: 0.12, tail: 0.12, curl: 0.18, flx: -0.095, flz: -0.13, frx: 0.095, frz: -0.13, hlx: -0.155, hlz: -0.01, hrx: 0.155, hrz: -0.01,
})
/** The side his tail goes to when he sits by you: not under your board. */
export const away = (a: Around) => (a.you < 0 ? -1 : 1)
const blink = (t: number) => (t % 3.7 < 0.13 ? 1 : 0)

/** The four paws through one stride, on the snow and over it. Returns what the rest of the body goes by. */
export function steps(s: Stand, a: Around) {
  const { fast, reach, duty, off } = gait(a.speed)
  const much = min(1, a.speed / 0.5)
  ;(['fl', 'fr', 'hl', 'hr'] as const).forEach((leg, i) => {
    const u = legAt(a.stride, off[i])
    // Standing it goes back as fast as the animal goes on; then it is picked up and thrown forward.
    const w = part(0, 1, (u - duty) / (1 - duty))
    s[`${leg}z`] += (u < duty ? (u / duty) * 2 - 1 : 1 - 2 * w) * reach * much
    s[`${leg}y`] += u < duty ? 0 : sin(PI * min(1, (u - duty) / (1 - duty))) * (0.055 + 0.055 * fast) * much
  })
  return { fast, much, rock: a.stride * PI * 2 }
}

/** Every act: the seconds since it began, to a stand. */
export type Moves = Record<Act, (s: Stand, k: number, a: Around) => void>

/** A dog's own ways only: four paws down, nothing a person would do. */
export const DOG_MOVES: Moves = {
  // Trotting when slow, front legs and back legs in turn when fast, all four off the snow in between.
  run: (s, _k, a) => {
    const { fast, much, rock } = steps(s, a)
    // His back sinks as the paws take his weight. The paws themselves never leave the snow with it.
    s.high = 0.298 - 0.022 * fast + sin(rock + 0.6) * 0.024 * fast + Math.abs(sin(rock)) * 0.01 * much
    s.pitch = 0.04 + sin(rock + 0.9) * 0.15 * fast; s.bend = -sin(rock + 0.4) * 0.26 * fast
    s.neck = -0.22 * fast + sin(rock) * 0.06; s.nod = 0.06 * fast
    s.turn = max(-0.5, min(0.5, a.you)) * 0.6
    s.up = 0.45 * fast + sin(rock) * 0.25 * fast; s.fold = 0.3 * fast + sin(rock + 0.8) * 0.55 * fast
    s.tail = 0.6 - 0.2 * fast + sin(rock + 1.5) * 0.12; s.wag = sin(rock * 0.5) * 0.3
    s.mouth = 0.55 + 0.4 * fast; s.shut = blink(a.t)
  },
  // Shakes himself, then asks the way dogs ask: chest down, rump up, tail going. In between he stands and watches you. In the end he sits.
  ask: (s, k, a) => {
    const beat = (k - 0.9) % 3.4
    const bow = k < 0.9 ? 0 : part(0, 0.25, beat) * (1 - part(1.5, 1.8, beat))
    const low = { ...s, high: 0.245, back: 0.1, pitch: -0.46, bend: 0.1, neck: 0.42, flx: -0.13, flz: -0.33, frx: 0.13, frz: -0.33, tail: 1.05 }
    toward(s, low, bow)
    // Two little bounces with the front, as if you hadn't seen it.
    const bounce = hill(0.5, 0.72, beat) + hill(0.8, 1.02, beat)
    s.y += bow * bounce * 0.035; s.fly += bow * bounce * 0.05; s.fry += bow * bounce * 0.05
    const tired = part(10.6, 11.2, k)
    if (tired) toward(s, seated({ ...STAND }), tired)
    s.turn = a.you * 0.8 * part(0.7, 1, k)
    s.tilt = 0.32 * part(2, 2.3, beat) * (1 - part(3.1, 3.4, beat)) * (floor((k - 0.9) / 3.4) % 2 ? -1 : 1)
    s.wag = sin(a.t * (12 + bow * 8)) * 0.6
    s.up = -0.15; s.mouth = 0.6 + sin(a.t * 9) * 0.25; s.shut = blink(a.t)
    shake(s, k, 0.1, 0.85)
  },
  // Four paws on his own board, low, nose first, ears in the wind. He hops on as it starts to slide.
  ride: (s, k, a) => {
    const fast = min(1, a.speed / 14)
    s.board = part(0.05, 0.3, k); s.y = hill(0, 0.36, k) * 0.16
    s.high = 0.285 - fast * 0.035 - Math.abs(a.carve) * 0.03
    s.lean = -a.carve * 0.32; s.boardRoll = -a.carve * 0.2
    s.flx -= 0.012; s.frx += 0.012; s.flz -= 0.03; s.frz -= 0.03; s.hlz += 0.02; s.hrz += 0.02
    s.pitch = 0.02 - fast * 0.08
    const n = floor(a.t / 4.4)
    const glance = hill(0.5, 2.1, a.t % 4.4) > 0.35 && dice(n) > 0.55 ? 1 : 0
    s.turn = glance * a.you * 0.7 - a.carve * 0.25 * (1 - glance)
    s.tilt = -a.carve * 0.12
    s.neck = -0.24 * fast; s.nod = 0.05 * fast
    const flutter = sin(a.t * 23) * 0.12 * fast
    s.up = fast * 0.5 + flutter; s.fold = fast * 0.75 + sin(a.t * 19 + 1) * 0.2 * fast
    s.tail = 0.6 - a.carve * 0.1; s.wag = sin(a.t * 8.5) * 0.25 - a.carve * 0.5
    s.mouth = 0.75 + sin(a.t * 10) * 0.25; s.shut = blink(a.t)
  },
  // A leap like over a ditch: long, front first, legs tucked, all four paws where the board is.
  jump: (s, k, a) => {
    DOG_MOVES.ride(s, 1, a)
    const up = part(0, 0.15, k)
    const over = part(0.1, 0.9, k)
    s.high = 0.285 - up * 0.045; s.pitch = up * (0.2 - over * 0.3); s.bend = up * 0.12; s.boardTip = up * (0.16 - over * 0.24)
    s.lean = 0; s.boardRoll = 0; s.neck = -0.1 + up * 0.1; s.turn = 0
    s.flz -= up * 0.05; s.frz -= up * 0.05; s.hlz += up * 0.03; s.hrz += up * 0.03
    s.up = -0.1 * up; s.fold = -0.9 * up + sin(a.t * 15) * 0.15
    s.tail = 0.5 + up * 0.25; s.wag = sin(a.t * 6) * 0.15; s.mouth = 0.6
  },
  // On a rail: flat as a cat, eyes on it, tail out to keep his balance.
  slide: (s, k, a) => {
    DOG_MOVES.ride(s, 1, a)
    const on = part(0, 0.2, k)
    const sway = sin(a.t * 5.1)
    s.high -= on * 0.035; s.neck = -0.34 * on; s.nod = -0.12 * on; s.turn = 0; s.lean = sway * 0.07; s.boardRoll = sway * -0.04
    s.flx += on * 0.025; s.frx -= on * 0.025; s.hlx += on * 0.02; s.hrx -= on * 0.02
    s.tail = 0.3; s.curl = 0.1; s.wag = sway * -0.5
    s.up = -0.1; s.mouth = 0.15
  },
  // You fell. From where you can see each other he barks twice, front paws off the snow with every bark, then tilts his head and listens.
  call: (s, k, a) => {
    const beat = k % 2.5
    const bark = hill(0.3, 0.55, beat) + hill(0.7, 0.95, beat)
    const listen = part(1.1, 1.35, beat) * (1 - part(2.2, 2.45, beat))
    s.high = 0.3 + bark * 0.012; s.pitch = -0.06 + bark * 0.2; s.back = 0.06 + bark * 0.02
    s.fly += bark * 0.055; s.fry += bark * 0.055; s.flz -= 0.03; s.frz -= 0.03
    s.turn = a.you * 0.85; s.nod = bark * 0.22; s.neck = 0.1 + bark * 0.12
    s.tilt = listen * 0.42 * (floor(k / 2.5) % 2 ? -1 : 1)
    s.mouth = 0.1 + bark * 1.3; s.voice = bark > 0.25 ? 1 : 0
    s.up = -0.15 + bark * 0.4; s.fold = bark * 0.5
    s.tail = 0.95; s.wag = sin(a.t * 11) * 0.4; s.shut = blink(a.t)
  },
  // Beside you, looking at what you look at, and sometimes at you. Now and then something itches.
  sit: (s, k, a) => {
    seated(s)
    const n = floor(a.t / 3.1)
    const [now, was] = [dice(n), dice(n - 1)]
    const eye = (d: number) => (d > 0.62 ? a.you * 0.9 : (d - 0.3) * 1.5 - a.look.x * 0.5)
    s.board = a.board
    s.turn = eye(was) + (eye(now) - eye(was)) * part(0, 0.45, a.t % 3.1)
    s.nod = a.look.y * 0.25; s.tilt = now > 0.8 ? 0.22 * part(0, 0.45, a.t % 3.1) : 0
    s.high += sin(a.t * 2.4) * 0.004
    const glad = now > 0.62 ? 1 : 0.25
    s.wag = away(a) * 0.55 + sin(a.t * 6) * 0.35 * glad; s.up = hill(0.6, 0.8, a.t % 5.3) * 0.6
    s.mouth = 0.35 + sin(a.t * 6) * 0.15; s.shut = blink(a.t)
    const itch = part(5, 5.35, k) * (1 - part(6.6, 6.9, k))
    if (itch) {
      const kick = sin(a.t * 38) * 0.03
      s.hrx += itch * 0.05; s.hry += itch * (0.27 + kick); s.hrz += itch * (-0.1 + kick)
      s.lean += itch * 0.14; s.tilt -= itch * 0.5; s.turn *= 1 - itch; s.nod -= itch * 0.15; s.up += itch * (0.5 + kick * 6)
      if (itch > 0.6) s.shut = 1
    }
  },
  // Turns round once on the spot, the way they all do, lies down with his chin on his paws, and that was it.
  sleep: (s, k, a) => {
    const round = part(0.1, 1.5, k)
    const down = part(1.5, 2.5, k)
    s.board = a.board
    if (k < 1.6) { DOG_MOVES.run(s, k, { ...a, speed: hill(0, 1.6, k) * 1.6, stride: k * 2.2, you: 0 }); toward(s, seated({ ...STAND }), 1 - part(0, 0.25, k)); s.board = a.board }
    s.yaw = away(a) * round * PI * 2 * (k < 1.6 ? 1 : 0)
    const lying = { ...s, high: 0.135 + sin(a.t * 1.7) * 0.006, back: 0.02, pitch: 0.04, bend: 0.05, neck: -1.02, nod: 0.02, tilt: 0.12, turn: a.you * 0.35, mouth: 0, up: 0.45, fold: 0.1, tail: -0.05, curl: 0, wag: away(a) * 1.15,
      flx: -0.07, flz: -0.34, frx: 0.08, frz: -0.35, hlx: -0.16, hlz: 0.08, hrx: 0.16, hrz: 0.08 }
    toward(s, lying, down)
    s.shut = k > 2.4 ? 1 : 0
    // An ear that is still on duty.
    s.up -= hill(0, 0.25, (a.t + 1) % 4.7) * 0.7 * down
  },
}
