import { away, dice, gait, hill, legAt, part, steps, toward, type Around, type Moves } from './acts'
import { STAND, type Stand } from './joints'

const { sin, PI, min, max, floor, abs } = Math

export const blink = (t: number) => (t % 4.1 < 0.13 ? 1 : 0)
export const within = (v: number, most: number) => max(-most, min(most, v))
/** Both front paws, or hands: the same on each side. */
export const hands = (s: Stand, x: number, y: number, z: number) => Object.assign(s, { flx: -x, frx: x, fly: y, fry: y, flz: z, frz: z })
export const feet = (s: Stand, x: number, z: number, y = 0.032) => Object.assign(s, { hlx: -x, hrx: x, hly: y, hry: y, hlz: z, hrz: z })

/** Walking on two legs: one foot stands while the other one swings. Returns what the rest of the body goes by. */
export function strut(s: Stand, a: Around, wide = 0.75) {
  const { fast, reach } = gait(a.speed)
  const much = min(1, a.speed / 0.5)
  ;(['hl', 'hr'] as const).forEach((leg, i) => {
    const u = legAt(a.stride, i * 0.5)
    s[`${leg}z`] += (u < 0.5 ? u * 4 - 1 : 1 - 2 * part(0, 1, u * 2 - 1)) * reach * wide * much
    s[`${leg}y`] += u < 0.5 ? 0 : sin(PI * (u * 2 - 1)) * (0.05 + 0.04 * fast) * much
  })
  return { fast, much, rock: a.stride * PI * 2 }
}

// ---- Tappo, the marmot: upright, and off to sleep in the middle of things.

/** Up like a cork, hands folded on the belly, as if waiting for the bill. */
export const MARMOT_STAND: Stand = { ...STAND, high: 0.12, back: 0, pitch: 0, neck: 0, mouth: 0, tail: 0.1, curl: 0.25, link: 0.08, side: 0.5, flx: -0.045, fly: 0.28, flz: -0.2, frx: 0.045, fry: 0.28, frz: -0.2, hlx: -0.085, hlz: -0.11, hrx: 0.085, hrz: -0.11 }
/** Down on all fours, the way he gets anywhere. */
const prone = (s: Stand) => { Object.assign(s, { high: 0.2, back: 0.1, pitch: -1.2, tail: 0.25 }); hands(s, 0.12, 0.032, -0.22); feet(s, 0.12, 0.12) }
/** How deep he is asleep at this moment of a nap that starts now, and whether he has just jumped awake. */
const nap = (k: number) => ({ off: part(0, 0.9, k) * (1 - part(1.7, 1.78, k)), start: hill(1.72, 2.15, k) })
/** Wide awake again: hands up, hat nearly off, nothing happened. */
const jolt = (s: Stand, { off, start }: ReturnType<typeof nap>) => {
  s.nod -= off * 0.42; s.tilt += off * 0.3; s.lean += off * 0.13; s.turn *= 1 - off
  if (off > 0.45) s.shut = 1
  s.high += start * 0.05; s.fly += start * 0.16; s.fry += start * 0.16; s.nod += start * 0.2
  if (start) s.shut = 0
}

export const MARMOT_MOVES: Moves = {
  run: (s, _k, a) => {
    prone(s)
    const { fast, rock } = steps(s, a)
    s.high += sin(rock + 0.6) * 0.03 * fast + abs(sin(rock)) * 0.012; s.pitch += sin(rock + 0.9) * 0.2 * fast
    s.turn = within(a.you, 0.5) * 0.6; s.nod = sin(rock) * 0.08
    s.tail = 0.35 + sin(rock + 1.5) * 0.3; s.wag = sin(rock * 0.5) * 0.3; s.shut = blink(a.t)
  },
  ask: (s, k, a) => MARMOT_MOVES.sit(s, k, a),
  // On guard: left, right, left. Every nine seconds the guard is asleep, and denies it.
  ride: (s, k, a) => {
    const fast = min(1, a.speed / 14)
    const wind = sin(a.t * 7) * 0.02 * fast
    s.board = part(0.05, 0.3, k); s.y = hill(0, 0.36, k) * 0.16; s.stance = 0.3
    s.high = 0.135 - abs(a.carve) * 0.012; s.pitch = -0.1 * fast
    s.lean = -a.carve * 0.34; s.boardRoll = -a.carve * 0.2; s.tilt = a.carve * 0.12
    s.flx = -0.27 - a.carve * 0.02; s.frx = 0.27 - a.carve * 0.02; s.flz = s.frz = -0.05
    s.fly = 0.3 + a.carve * 0.09 + wind; s.fry = 0.3 - a.carve * 0.09 - wind
    feet(s, 0.1, -0.03)
    const n = floor(a.t / 1.5)
    const look = (i: number) => (i % 3 === 2 ? 0 : (i % 3 ? 0.8 : -0.8) * (0.5 + dice(i) * 0.5))
    s.turn = look(n - 1) + (look(n) - look(n - 1)) * part(0, 0.22, a.t % 1.5) - s.stance
    s.tail = 0.15 + fast * 0.2; s.wag = -a.carve * 0.5; s.shut = blink(a.t)
    if (abs(a.carve) < 0.5) { const z = nap((a.t % 9.3) - 6.4); s.fly -= z.off * 0.07; s.fry -= z.off * 0.07; jolt(s, z) }
  },
  // Pop.
  jump: (s, k, a) => {
    MARMOT_MOVES.ride(s, 1, { ...a, carve: 0, t: 0.4 })
    const up = part(0, 0.13, k)
    const over = part(0.45, 0.95, k)
    s.high += up * 0.05; s.pitch = -0.05 * up; s.boardTip = up * (0.16 - over * 0.24)
    s.fly += up * (0.26 - over * 0.12); s.fry += up * (0.26 - over * 0.12); s.flx += up * 0.03; s.frx -= up * 0.03
    s.nod = 0.22 * up * (1 - over) - over * 0.2; s.turn = -s.stance; s.shut = 0
    s.hly += up * 0.02; s.hry += up * 0.02; s.tail = 0.1 + up * 0.7
  },
  // Flat on the board with both arms round it. This is not in the job description.
  slide: (s, k, a) => {
    MARMOT_MOVES.ride(s, 1, { ...a, carve: 0, t: 0.4 })
    const down = { ...s }
    prone(down)
    Object.assign(down, { high: 0.185, pitch: -1.36, stance: 0, turn: 0, nod: 0.06, tail: 0.55 + sin(a.t * 9) * 0.12, wag: sin(a.t * 4.6) * 0.3, lean: sin(a.t * 5.1) * 0.08, boardRoll: sin(a.t * 5.1) * -0.04 })
    hands(down, 0.17, 0.02, -0.24)
    toward(s, down, part(0, 0.22, k))
  },
  // The whistle: as tall as he gets, twice, hands beside the mouth. Then he counts who is left.
  call: (s, k, a) => {
    const beat = k % 3
    const whistle = hill(0.3, 0.72, beat) + hill(0.85, 1.27, beat)
    const tall = part(0.05, 0.3, beat) * (1 - part(1.5, 1.8, beat))
    s.high += tall * 0.035 + whistle * 0.012; s.pitch = tall * 0.06
    hands(s, 0.045 + tall * 0.075, 0.28 + tall * 0.14, -0.2 + tall * 0.02)
    s.turn = a.you * 0.8 * (1 - part(1.8, 2.1, beat) * (1 - part(2.5, 2.8, beat)))
    s.nod = tall * 0.12 + whistle * 0.1; s.mouth = 0.2 + whistle * 1.2; s.voice = whistle > 0.3 ? 1 : 0
    s.wag = sin(a.t * 14) * 0.3 * tall; s.shut = whistle > 0.3 ? 1 : blink(a.t)
  },
  sit: (s, k, a) => {
    s.board = a.board
    const n = floor(a.t / 2.3)
    const eye = (i: number) => (i % 3 === 0 ? a.you * 0.85 : (i % 3 === 1 ? 0.7 : -0.7) * (0.5 + dice(i) * 0.5) - a.look.x * 0.3)
    s.turn = eye(n - 1) + (eye(n) - eye(n - 1)) * part(0, 0.25, a.t % 2.3)
    s.nod = a.look.y * 0.25; s.high += sin(a.t * 2) * 0.004
    // One foot taps. He has been here since eight.
    s.hry += n % 3 === 0 ? abs(sin(a.t * 6)) * 0.02 : 0
    s.wag = sin(a.t * 3) * 0.12; s.shut = blink(a.t)
    jolt(s, nap((k % 6.2) - 3.2))
  },
  // Goes over like a tree, hat and all, and stays there.
  sleep: (s, k, a) => {
    s.board = a.board
    const side = away(a)
    jolt(s, { off: part(0, 0.8, k) * (1 - part(1.2, 1.5, k)), start: 0 })
    const over = part(0.9, 1.45, k) ** 2
    const rock = part(1.45, 1.5, k) * (1 - part(1.5, 2.4, k)) * sin((k - 1.45) * 11) * 0.12
    s.shut = k > 0.4 ? 1 : 0
    s.roll = side * (over * PI * 0.48 + rock)
    s.y = -0.095 * over; s.boardY = s.y
    s.high += sin(a.t * 1.5) * 0.006
    toward(s, { ...s, fly: 0.24, fry: 0.24, hly: 0.05, hry: 0.05, tail: 0.3, nod: -0.12, tilt: -side * 0.1, turn: 0 }, over)
    s.hry += hill(0, 0.5, (a.t + 2) % 5.7) * abs(sin(a.t * 22)) * 0.025 * over
  },
}

// ---- Sento, the monkey: whatever happens, the towel stays level.

export const MACAQUE_STAND: Stand = { ...STAND, high: 0.2, back: 0.03, pitch: 0, neck: 0, mouth: 0, tail: 0, side: 0.3, flx: -0.15, fly: 0.13, flz: -0.13, frx: 0.15, fry: 0.13, frz: -0.13, hlx: -0.115, hlz: -0.14, hrx: 0.115, hrz: -0.14 }
/** Sitting, a hand rests on each knee. Slow and even, in and out, wherever he is. */
const calm = (s: Stand, a: Around) => { s.high += sin(a.t * 1.6) * 0.005; s.tilt = 0; s.nod = 0; s.shut = blink(a.t) }

export const MACAQUE_MOVES: Moves = {
  // On all fours, taking his time even when he is quick.
  run: (s, _k, a) => {
    Object.assign(s, { high: 0.23, back: 0.09, pitch: -0.95 }); hands(s, 0.14, 0.032, -0.18); feet(s, 0.12, 0.16)
    const { fast, rock } = steps(s, a)
    calm(s, a)
    s.high += sin(rock + 0.6) * 0.018 * fast; s.pitch += sin(rock + 0.9) * 0.1 * fast; s.lean = sin(rock) * 0.05
    s.turn = within(a.you, 0.5) * 0.6
  },
  ask: (s, k, a) => MACAQUE_MOVES.sit(s, k, a),
  // Sideways, knees soft, arms loose.
  ride: (s, k, a) => {
    s.board = part(0.05, 0.3, k); s.y = hill(0, 0.36, k) * 0.12; s.stance = -1.15
    s.high = 0.27 - abs(a.carve) * 0.02
    calm(s, a)
    // Turned on the board, leaning to the side means tipping to the front or the back.
    s.pitch = -a.carve * 0.24; s.lean = -a.carve * 0.1; s.boardRoll = -a.carve * 0.2
    hands(s, 0.25, 0.27, -0.04); s.fly += sin(a.t * 1.6) * 0.012; s.fry += sin(a.t * 1.6 + 0.8) * 0.012
    feet(s, 0.13, -0.01)
    const n = floor(a.t / 4)
    const you = dice(n) > 0.6 ? hill(0.2, 3.2, a.t % 4) > 0.3 ? 1 : 0 : 0
    s.turn = within(0.95 + (you ? a.you * 0.6 : 0), 1.35)
    // Long blinks. He knows the way.
    if (dice(n + 9) > 0.55 && a.t % 4 > 1 && a.t % 4 < 2.6) s.shut = 1
  },
  // Exactly the same, only higher up.
  jump: (s, k, a) => {
    MACAQUE_MOVES.ride(s, 1, { ...a, carve: 0 })
    const up = part(0, 0.16, k)
    s.boardTip = up * (0.14 - part(0.1, 0.9, k) * 0.2); s.high -= up * 0.03
    hands(s, 0.25, 0.27 + up * 0.03, -0.04); s.shut = k > 0.25 && k < 0.8 ? 1 : 0
  },
  // Sits down for it, hands on the knees. It is nearly a bench.
  slide: (s, k, a) => {
    MACAQUE_MOVES.ride(s, 1, { ...a, carve: 0 })
    const sway = sin(a.t * 4.2)
    const down = { ...s, high: 0.205, turn: s.turn, lean: sway * 0.04, boardRoll: sway * -0.03, shut: a.t % 3 < 1.9 ? 1 : 0 }
    hands(down, 0.15, 0.135, -0.13); feet(down, 0.115, -0.14)
    toward(s, down, part(0, 0.3, k)); s.shut = down.shut
  },
  // You fell. One hand goes up, comes down again. He has all day.
  call: (s, k, a) => {
    calm(s, a)
    const beat = k % 4.4
    const up = part(0.2, 0.7, beat) * (1 - part(2.5, 3, beat))
    s.turn = a.you * 0.85
    s.frx += up * 0.1; s.fry += up * 0.37; s.frz += up * 0.06; s.frx += sin((beat - 0.7) * 6) * 0.035 * up
  },
  // The hot spring is anywhere, if you sit right.
  sit: (s, k, a) => {
    s.board = a.board
    calm(s, a)
    const n = floor(a.t / 4.6)
    const eye = (i: number) => (dice(i) > 0.5 ? a.you * 0.8 : -a.look.x * 0.4)
    s.turn = eye(n - 1) + (eye(n) - eye(n - 1)) * part(0, 1.1, a.t % 4.6)
    if (dice(n) < 0.5 && a.t % 4.6 > 1.2) s.shut = 1
    // Now and then he feels whether the towel is still there. It is.
    const feel = part(6, 6.6, k % 13) * (1 - part(7.5, 8.1, k % 13))
    s.fry += feel * 0.49; s.frx += feel * 0.03; s.frz += feel * 0.09
  },
  // Hardly anything changes.
  sleep: (s, k, a) => {
    s.board = a.board
    const deep = part(0.2, 2.2, k)
    s.high += sin(a.t * 1.1) * 0.009 - deep * 0.012; s.pitch = -deep * 0.12; s.turn = a.you * 0.2 * (1 - deep)
    s.shut = k > 0.7 ? 1 : 0; s.lean = sin(a.t * 0.55) * 0.05 * deep
  },
}
