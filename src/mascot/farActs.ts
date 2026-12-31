import { away, dice, hill, part, steps, toward, type Moves } from './acts'
import { looks } from './coldActs'
import { STAND, type Stand } from './joints'
import { blink, feet, hands, strut, within } from './uprightActs'

const { sin, PI, min, max, floor, abs } = Math

// ---- Espresso, the tortoise: sixty years of standing still, and now this.

export const TORTOISE_STAND: Stand = { ...STAND, high: 0.155, back: 0, pitch: 0, mouth: 0, tail: 0, side: 0, flx: -0.2, fly: 0.042, flz: -0.2, frx: 0.2, fry: 0.042, frz: -0.2, hlx: -0.2, hly: 0.042, hlz: 0.23, hrx: 0.2, hry: 0.042, hrz: 0.23 }
/** Nobody home: head and legs go under the cover. */
const tuck = (s: Stand, k: number, legs = k) => {
  s.neck += 2.45 * k; s.nod *= 1 - k; s.turn *= 1 - k
  toward(s, { ...s, flx: -0.12, frx: 0.12, hlx: -0.12, hrx: 0.12, fly: 0.17, fry: 0.17, hly: 0.17, hry: 0.17, flz: -0.12, frz: -0.12, hlz: 0.14, hrz: 0.14 }, legs)
  s.high -= legs * 0.045
}
/** All four out, swimming in air. */
const swim = (s: Stand, t: number, high: number) => (['fl', 'fr', 'hl', 'hr'] as const).forEach((leg, i) => {
  s[`${leg}x`] = (i % 2 ? 1 : -1) * 0.33; s[`${leg}y`] = high + sin(t + i * 1.9) * 0.035; s[`${leg}z`] = (i < 2 ? -0.24 : 0.28) + sin(t + i * 1.9 + 1.4) * 0.05
})

export const TORTOISE_MOVES: Moves = {
  run: (s, _k, a) => {
    const { fast, much, rock } = steps(s, a)
    s.high += abs(sin(rock)) * 0.02 * much; s.lean = sin(rock) * 0.1 * much; s.pitch = sin(rock + 0.7) * 0.06 * fast
    s.neck = -0.3 * fast + sin(rock * 0.5) * 0.06; s.mouth = 0.7 * fast; s.wag = -sin(rock) * 0.6; s.turn = within(a.you, 0.5) * 0.7; s.shut = fast ? 0 : blink(a.t)
  },
  // Turns to you. It takes as long as it takes.
  ask: (s, k, a) => {
    const slow = part(0.3, 2.4, k)
    s.turn = a.you * slow; s.neck = 0.18 * slow; s.tilt = part(2.6, 3.4, k) * (1 - part(5, 6, k)) * 0.25
    s.shut = k % 5 > 3.6 && k % 5 < 4.3 ? 1 : 0; s.nod = 0.05 - hill(3.6, 4.3, k % 5) * 0.12
  },
  // Neck out, eyes wide, all four legs flying.
  ride: (s, k, a) => {
    const fast = min(1, a.speed / 14)
    s.board = part(0.05, 0.3, k); s.y = hill(0, 0.36, k) * 0.14; s.high = 0.13
    s.lean = -a.carve * 0.24; s.boardRoll = -a.carve * 0.2; s.tilt = a.carve * 0.1
    const legs = { ...s }
    swim(legs, a.t * 5, 0.11)
    legs.fly += a.carve * 0.05; legs.hly += a.carve * 0.05; legs.fry -= a.carve * 0.05; legs.hry -= a.carve * 0.05
    toward(s, legs, part(0.2, 0.5, k))
    s.neck = 0.05 - 0.22 * fast + sin(a.t * 2.7) * 0.06; s.turn = -a.carve * 0.35 + sin(a.t * 1.3) * 0.2; s.mouth = 0.3 + 0.5 * fast; s.nod = 0.1; s.wag = sin(a.t * 9) * 0.5
  },
  jump: (s, k, a) => {
    TORTOISE_MOVES.ride(s, 1, { ...a, carve: 0, t: 0.2 })
    const up = part(0, 0.15, k)
    swim(s, k * 22, 0.11 + up * 0.06)
    s.boardTip = up * (0.16 - part(0.4, 0.95, k) * 0.26); s.pitch = s.boardTip; s.neck = up * 0.28 - part(0.4, 0.9, k) * 0.4; s.mouth = 0.3 + up; s.turn = 0
  },
  // On a rail nobody is home. After a while two eyes come out to see how it's going.
  slide: (s, k, a) => {
    TORTOISE_MOVES.ride(s, 1, { ...a, carve: 0, t: 0.2 })
    const peek = part(0.55, 0.75, k) * (1 - part(1.3, 1.4, k))
    const inside = part(0, 0.16, k)
    tuck(s, inside * (1 - peek), inside); s.high += inside * 0.035
    s.lean = sin(a.t * 5) * 0.05 * inside; s.mouth = 0
  },
  // You fell? It fell too. This is the best day of its life.
  call: (s, k, a) => {
    const over = part(0, 0.35, k)
    s.roll = PI * over; s.y = -0.085 * over + hill(0, 0.4, k) * 0.12
    // Round and round, slower and slower.
    s.yaw = over * 9 * (1 - 1 / (1 + k * 0.7)) * -away(a); s.lean = sin(k * 6) * 0.14 / (1 + k * 0.4)
    const legs = { ...s }
    swim(legs, k * 9, 0.15); toward(s, legs, over)
    s.neck = 0.1 + sin(k * 3) * 0.12; s.mouth = 1; s.voice = k % 1.6 < 0.4 && k > 0.4 ? 0.8 : 0; s.shut = 0
  },
  sit: (s, k, a) => {
    s.board = a.board
    // Everything a third as fast as anybody else.
    s.turn = looks(a.t, 6, (n) => (n % 2 ? a.you * 0.9 : (dice(n) - 0.5) * 1.6 - a.look.x * 0.3), 3); s.neck = 0.06 + sin(a.t * 0.9) * 0.05; s.nod = a.look.y * 0.2
    s.high = 0.13 + sin(a.t * 1.3) * 0.004; s.shut = a.t % 5 < 0.6 ? 1 : 0
    s.mouth = max(0, sin(a.t * 2.2)) * 0.4 * part(2, 3, k % 9) * (1 - part(5, 6, k % 9))
  },
  // First the head, then the lights.
  sleep: (s, k, a) => {
    s.board = a.board
    s.shut = k > 0.4 ? 1 : 0; s.neck = -0.25 * part(0.2, 1.1, k) * (1 - part(1.3, 1.5, k))
    tuck(s, part(1.4, 2, k), part(1.7, 2.3, k)); s.high += sin(a.t * 1.2) * 0.007
  },
}

// ---- Cannoli, the rabbit: shy on the ground. The ears are not.

export const RABBIT_STAND: Stand = { ...STAND, high: 0.26, back: -0.04, pitch: 0, mouth: 0, tail: 0, side: 0.272, flx: -0.065, flz: -0.17, frx: 0.065, frz: -0.17, hlx: -0.135, hlz: 0.08, hrx: 0.135, hrz: 0.08 }
/** 0 hanging beside the cheeks, 0.5 straight back, 1 up in the air. */
const ears = (s: Stand, right: number, left = right) => { s.up = right * -2.9; s.fold = left * -3.73 }

export const RABBIT_MOVES: Moves = {
  // In hops, the ears half a beat late.
  run: (s, _k, a) => {
    const much = min(1, a.speed / 1.2)
    const rock = a.stride * PI * 2
    const hop = max(0, sin(rock)) * much
    s.y = hop * 0.09; s.pitch = sin(rock + 1.2) * 0.22 * much; s.bend = -sin(rock + 0.5) * 0.3 * much; s.high -= max(0, -sin(rock)) * 0.03 * much
    hands(s, 0.065, 0.032, -0.17 - sin(rock + 0.6) * 0.1 * much); feet(s, 0.135, 0.08 + sin(rock + 0.4) * 0.13 * much)
    ears(s, 0.12 * much - sin(rock - 0.9) * 0.16 * much + 0.14 * much); s.turn = within(a.you, 0.5) * 0.6; s.shut = blink(a.t)
  },
  // It would like to ask you something. It would rather not be seen asking.
  ask: (s, k, a) => {
    const c = k % 5
    const shy = part(0.2, 0.6, c) * (1 - part(2.6, 3.1, c))
    const peek = hill(1.3, 2.1, c)
    s.turn = a.you * (0.9 - shy * 0.7 + peek * 0.4); s.nod = -0.38 * shy + peek * 0.2; s.high -= shy * 0.03
    toward(s, { ...s, flx: -0.06, frx: 0.06, fly: 0.36, fry: 0.36, flz: -0.27, frz: -0.27 }, shy * (1 - peek * 0.45))
    ears(s, -0.02, peek * 0.18 + part(3.2, 3.5, c) * (1 - part(4.3, 4.6, c)) * 0.75); s.shut = shy > 0.6 && peek < 0.3 ? 1 : 0
  },
  ride: (s, k, a) => {
    const fast = min(1, a.speed / 14)
    s.board = part(0.05, 0.3, k); s.y = hill(0, 0.36, k) * 0.18; s.high = 0.25 - abs(a.carve) * 0.015
    hands(s, 0.1, 0.032, -0.2); feet(s, 0.145, 0.12)
    s.lean = -a.carve * 0.28; s.boardRoll = -a.carve * 0.2; s.tilt = a.carve * 0.14; s.pitch = -0.08 * fast
    // The wind has them. They don't always agree which way it blows.
    ears(s, fast * 0.52 + sin(a.t * 9) * 0.06 * fast - a.carve * 0.1, fast * 0.52 + sin(a.t * 9 + 1.1) * 0.06 * fast + a.carve * 0.1)
    const n = floor(a.t / 3.2)
    s.turn = dice(n) > 0.6 ? a.you * 0.8 * min(1, hill(0.3, 2, a.t % 3.2) * 2) : -a.carve * 0.2; s.shut = blink(a.t); s.wag = sin(a.t * 12) * 0.1
  },
  // Ears up, once all the way round. Nobody asked.
  jump: (s, k, a) => {
    RABBIT_MOVES.ride(s, 1, { ...a, carve: 0, t: 0.2 })
    const up = part(0, 0.14, k)
    const over = part(0.12, 0.72, k)
    s.yaw = over < 1 ? over * PI * 2 : 0
    ears(s, 0.52 + up * 0.56 * (1 - part(0.7, 1, k)), 0.52 + up * 0.5 * (1 - part(0.7, 1, k)))
    s.high -= up * 0.02; s.boardTip = up * (0.12 - part(0.4, 0.95, k) * 0.2); s.pitch = up * 0.12; s.turn = 0; s.mouth = up; s.shut = 0; s.nod = 0.1 * up
  },
  // Very small, very flat, ears out like a pole.
  slide: (s, k, a) => {
    RABBIT_MOVES.ride(s, 1, { ...a, carve: 0, t: 0.2 })
    const on = part(0, 0.2, k)
    const sway = sin(a.t * 5)
    s.high -= on * 0.05; s.lean = sway * 0.12 * on; s.boardRoll = -sway * 0.04 * on; s.tilt = -sway * 0.1 * on; s.turn = 0; s.nod = -0.1 * on
    ears(s, 0.5 + sway * 0.13 * on, 0.5 - sway * 0.13 * on)
  },
  // Thump, thump. In rabbit that is an ambulance.
  call: (s, k, a) => {
    const beat = k % 2.6
    const thump = hill(0.35, 0.6, beat) + hill(0.7, 0.95, beat) + hill(1.05, 1.3, beat)
    s.turn = a.you * 0.85; s.high += 0.02; s.pitch = 0.1; s.hry += thump * 0.09; s.hrz += thump * 0.03; s.lean = thump * 0.05
    ears(s, 0.78 - thump * 0.05, 0.1 + part(1.5, 1.8, beat) * (1 - part(2.2, 2.5, beat)) * 0.7); s.shut = blink(a.t)
  },
  sit: (s, k, a) => {
    s.board = a.board
    s.turn = looks(a.t, 2.4, (n) => (n % 3 ? (dice(n) - 0.5) * 1.5 - a.look.x * 0.3 : a.you * 0.7), 0.18); s.nod = a.look.y * 0.2 + sin(a.t * 19) * 0.018; s.high += sin(a.t * 2.4) * 0.004; s.shut = blink(a.t)
    // One ear hears something. It goes to look.
    const c = k % 7
    const hear = part(1.8, 2, c) * (1 - part(3.2, 3.6, c))
    const both = part(4.6, 4.8, c) * (1 - part(5.4, 5.9, c))
    ears(s, both * 0.8, max(hear, both) * 0.8); s.pitch = both * 0.14; s.high += both * 0.02
  },
  // A loaf with a blanket of its own.
  sleep: (s, k, a) => {
    s.board = a.board
    const deep = part(0.2, 1.3, k)
    s.high -= deep * 0.06 - sin(a.t * 1.6) * 0.006; s.nod = -0.25 * deep; s.neck = -0.45 * deep; s.turn = a.you * 0.2 * (1 - deep); s.shut = k > 0.6 ? 1 : 0
    s.flz += 0.04 * deep; s.frz += 0.04 * deep
    const dream = hill(0, 0.9, (a.t + 1) % 6)
    ears(s, dream * (0.18 + sin(a.t * 17) * 0.05) * deep, 0); s.hry += abs(sin(a.t * 17)) * 0.02 * dream * deep
  },
}

// ---- Contessa, the hen: she isn't here. This isn't happening.

export const HEN_STAND: Stand = { ...STAND, high: 0.29, back: 0, pitch: 0, mouth: 0, tail: 0, side: 0, flx: -0.2, fly: 0.22, flz: 0.07, frx: 0.2, fry: 0.22, frz: 0.07, hlx: -0.075, hly: 0.03, hlz: 0, hrx: 0.075, hry: 0.03, hrz: 0 }
/** The body goes wherever it goes: over to the side by over, nose up by tip. The head hears nothing of it. */
const swing = (s: Stand, over: number, tip: number) => { s.roll = over; s.lean = over; s.tilt = -over; s.pitch = tip; s.high -= sin(tip) * 0.13; s.neck -= tip * 0.1; s.hlx += over * 0.2; s.hrx += over * 0.2 }
/** Wings out, this high. */
const wings = (s: Stand, k: number, left: number, right = left) => toward(s, { ...s, flx: -0.34, frx: 0.34, fly: left, fry: right, flz: 0.02, frz: 0.02 }, k)

export const HEN_MOVES: Moves = {
  // One can hurry with dignity. This isn't it.
  run: (s, _k, a) => {
    const { fast, much, rock } = strut(s, a, 0.8)
    s.neck = -0.12 * fast + sin(rock * 2) * 0.14 * much; s.nod = 0.1 * fast; s.pitch = -0.12 * fast + sin(rock * 2 + 1) * 0.05 * much; s.lean = sin(rock) * 0.07 * much
    wings(s, 0.75 * fast, 0.33 + sin(rock * 2) * 0.06, 0.33 - sin(rock * 2) * 0.06); s.turn = within(a.you, 0.5) * 0.5; s.tail = sin(rock * 2) * 0.12 * much
  },
  // Looks you up and down. Left eye, right eye.
  ask: (s, k, a) => {
    const c = k % 4.4
    s.turn = a.you + (part(0.4, 0.5, c) - part(1.5, 1.6, c) * 2 + part(2.7, 2.8, c)) * 0.55; s.nod = -hill(2.9, 4, c) * 0.35 + 0.08; s.tilt = (part(0.4, 0.5, c) - part(2.7, 2.8, c)) * 0.18
    // The bag moves to the far side, just in case.
    s.fry += hill(3, 4.2, c) * 0.09; s.frx += hill(3, 4.2, c) * 0.03; s.mouth = hill(4, 4.3, c)
  },
  ride: (s, k, a) => {
    const fast = min(1, a.speed / 14)
    s.board = part(0.05, 0.3, k); s.y = hill(0, 0.36, k) * 0.16; feet(s, 0.115, 0, 0.03)
    const bump = sin(a.t * 3.3) * 0.07 * fast
    const over = -a.carve * 0.26 + bump
    swing(s, over, sin(a.t * 4.1) * 0.16 * fast); s.boardRoll = -a.carve * 0.22
    wings(s, part(0.15, 0.4, k), 0.36 - over * 0.35 + sin(a.t * 6) * 0.015, 0.36 + over * 0.35 + sin(a.t * 6 + 1) * 0.015)
    s.tail = sin(a.t * 5) * 0.1; s.wag = -a.carve * 0.2; s.nod = 0
  },
  // Flying, technically.
  jump: (s, k, a) => {
    HEN_MOVES.ride(s, 1, { ...a, carve: 0, t: 0, speed: 0 })
    const up = part(0, 0.12, k)
    const flap = sin(k * 34)
    s.boardTip = up * (0.14 - part(0.4, 0.95, k) * 0.22); s.high += up * flap * 0.012; s.pitch = up * 0.18; s.high -= up * 0.02
    wings(s, 1, 0.38 + flap * 0.15 * up); s.hly += up * 0.03; s.hry += up * 0.03; s.tail = up * 0.25
  },
  // Sideways, on tiptoe, looking ahead as if it were a carpet.
  slide: (s, k, a) => {
    HEN_MOVES.ride(s, 1, { ...a, carve: 0, t: 0, speed: 0 })
    const on = part(0, 0.22, k)
    swing(s, sin(a.t * 4.8) * 0.13 * on, 0); s.stance = -0.9 * on; s.turn = 0.9 * on; feet(s, 0.1, 0, 0.03); s.high += on * 0.02
    s.boardRoll = sin(a.t * 4.8) * -0.04 * on; s.fly -= sin(a.t * 4.8) * 0.08 * on; s.fry += sin(a.t * 4.8) * 0.08 * on
  },
  // You are lying down. In public.
  call: (s, k, a) => {
    const beat = k % 3.6
    s.turn = a.you * (1 - part(1.7, 1.8, beat) * 1.9 * (1 - part(3.3, 3.5, beat))); s.tilt = part(0.2, 0.3, beat) * (1 - part(1.6, 1.7, beat)) * 0.4
    s.neck = -hill(0.3, 1.5, beat) * 0.14; const tut = hill(0.7, 0.88, beat) + hill(1.05, 1.23, beat)
    s.mouth = tut; s.voice = tut > 0.3 ? 0.7 : 0; s.nod = part(1.75, 1.95, beat) * (1 - part(3.3, 3.5, beat)) * 0.2
  },
  sit: (s, k, a) => {
    s.board = a.board
    // Hens don't turn their heads. They change the picture.
    s.turn = looks(a.t, 1.7, (n) => (n % 4 ? (dice(n) - 0.5) * 2 - a.look.x * 0.3 : a.you * 0.85), 0.07); s.tilt = looks(a.t, 1.7, (n) => (dice(n + 3) - 0.5) * 0.4, 0.07); s.nod = a.look.y * 0.15
    s.high += sin(a.t * 2) * 0.004; s.tail = sin(a.t * 1.7) * 0.05
    // Puts the wings straight, and the bag.
    const tidy = hill(4, 5, k % 8)
    s.fly += tidy * 0.07; s.fry += tidy * 0.07; s.flx -= tidy * 0.05; s.frx += tidy * 0.05
    const shuffle = hill(5, 5.5, k % 8)
    s.hly += shuffle * 0.05
  },
  // One leg up. The glasses stay on, so it isn't sleeping.
  sleep: (s, k, a) => {
    s.board = a.board
    const deep = part(0.3, 1.2, k)
    s.hry += deep * 0.12; s.hrx -= deep * 0.02; s.lean = deep * 0.06; s.tilt = -deep * 0.05; s.hlx += deep * 0.045
    s.high -= deep * 0.025 - sin(a.t * 1.4) * 0.006
    s.nod = -0.32 * part(1.4, 3, k) * (1 - part(3.4, 3.5, k)) - 0.4 * part(4.2, 6, k); s.neck = -0.12 * part(4.2, 6, k); s.turn = a.you * 0.2 * (1 - deep)
  },
}
