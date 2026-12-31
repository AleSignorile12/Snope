import { away, dice, hill, part, steps, toward, type Moves } from './acts'
import { STAND, type Stand } from './joints'
import { blink, feet, hands, within } from './uprightActs'

const { sin, min, max, floor, abs } = Math

// ---- The two on four legs. Neither of them sits like a dog: they fold up.

/** Legs under, belly on the snow, neck up. low: how high the middle of the body stays. */
const folded = (s: Stand, low: number) => { s.high = low; s.pitch = 0; s.bend = 0; hands(s, 0.1, 0.036, -0.21); feet(s, 0.13, 0.12, 0.036) }
/** The front goes down first, then the back, like a table being folded. */
const fold = (s: Stand, low: number, k: number) => {
  const to = { ...s }
  folded(to, low)
  const [front, back] = [part(0, 0.45, k), part(0.35, 0.85, k)]
  toward(s, to, back)
  const only = front - back
  s.pitch -= only * 0.3; s.high -= only * 0.05; s.flz += (to.flz - s.flz) * only; s.frz += (to.frz - s.frz) * only
}

// ---- Viento, the guanaco: all neck. The sway in his frame leans it the other way.

export const GUANACO_STAND: Stand = { ...STAND, high: 0.36, back: 0.05, pitch: 0, mouth: 0, tail: 0.1, curl: -1.15, side: 0.5, flx: -0.075, flz: -0.09, frx: 0.075, frz: -0.09, hlx: -0.075, hlz: 0.18, hrx: 0.075, hrz: 0.18 }
/** Chewing on something since this morning. */
const chew = (t: number) => max(0, sin(t * 5.2)) * 0.45 * (t % 7 < 4.6 ? 1 : 0)
/** Two neighbours moving house: the ears never point the same way. */
const ears = (s: Stand, back: number, t: number) => { s.up = back + hill(0.4, 0.75, t % 4.3) * 0.5; s.fold = back + hill(2, 2.5, t % 5.1) * 0.6 }

export const GUANACO_MOVES: Moves = {
  run: (s, _k, a) => {
    const { fast, much, rock } = steps(s, a)
    s.high = 0.35 - 0.02 * fast + sin(rock + 0.6) * 0.03 * fast + abs(sin(rock)) * 0.01 * much
    s.pitch = sin(rock + 0.9) * 0.13 * fast; s.bend = -sin(rock + 0.4) * 0.2 * fast
    // The neck is always one step behind the legs.
    s.neck = -0.24 * fast + sin(rock - 0.9) * (0.05 * much + 0.13 * fast); s.nod = 0.1 * fast
    s.turn = within(a.you, 0.5) * 0.6; ears(s, 0.4 * fast, a.t); s.curl = -1.1 + fast + sin(rock) * 0.2 * fast; s.wag = sin(rock * 0.5) * 0.25; s.shut = blink(a.t)
  },
  ask: (s, k, a) => GUANACO_MOVES.sit(s, k, a),
  ride: (s, k, a) => {
    const fast = min(1, a.speed / 14)
    s.board = part(0.05, 0.3, k); s.y = hill(0, 0.36, k) * 0.16
    s.high = 0.335 - fast * 0.02 - abs(a.carve) * 0.02
    hands(s, 0.115, 0.032, -0.18); feet(s, 0.12, 0.29)
    s.lean = -a.carve * 0.26; s.boardRoll = -a.carve * 0.2; s.tilt = a.carve * 0.2
    s.neck = -0.12 * fast + sin(a.t * 3.1) * 0.035
    const n = floor(a.t / 4)
    s.turn = hill(0.4, 2, a.t % 4) > 0.35 && dice(n) > 0.5 ? a.you * 0.8 : -a.carve * 0.2
    ears(s, fast * 0.45 + sin(a.t * 21) * 0.08 * fast, a.t)
    s.curl = -0.9 + fast * 0.9 + sin(a.t * 11) * 0.1 * fast; s.wag = sin(a.t * 7) * 0.16 * fast - a.carve * 0.3
    s.mouth = chew(a.t); s.shut = blink(a.t)
  },
  // The body goes up at once. The head hears about it later.
  jump: (s, k, a) => {
    GUANACO_MOVES.ride(s, 1, { ...a, carve: 0, t: 0.2 })
    const up = part(0, 0.15, k)
    const over = part(0.12, 0.85, k)
    s.high -= up * 0.05; s.pitch = up * (0.16 - over * 0.26); s.boardTip = up * (0.16 - over * 0.24)
    s.neck = -0.5 * hill(0, 0.3, k) + up * (0.28 - over * 0.42); s.nod = up * 0.15; s.turn = 0
    ears(s, 0, 0); s.up = s.fold = -0.5 * up; s.curl = 0.15 * up; s.mouth = 0.5 * up; s.shut = 0
  },
  // On a rail the neck is the pole of a tightrope walker.
  slide: (s, k, a) => {
    GUANACO_MOVES.ride(s, 1, { ...a, carve: 0 })
    const on = part(0, 0.2, k)
    const sway = sin(a.t * 4.7)
    s.high -= on * 0.045; s.neck = -0.3 * on; s.nod = 0.1 * on; s.turn = 0; s.lean = sway * 0.16 * on; s.boardRoll = sway * -0.04; s.tilt = -sway * 0.14; s.mouth = 0
    s.flx += on * 0.03; s.frx -= on * 0.03; s.hlx += on * 0.03; s.hrx -= on * 0.03
  },
  // Guanacos laugh when something is wrong. It isn't meant like that.
  call: (s, k, a) => {
    const beat = k % 3
    const laugh = part(0.2, 0.4, beat) * (1 - part(1.4, 1.6, beat))
    const ha = max(0, sin((beat - 0.2) * 19)) * laugh
    s.turn = a.you * 0.85; s.neck = 0.12 * laugh - ha * 0.16; s.nod = ha * 0.3
    s.mouth = ha * 1.2; s.voice = ha > 0.4 ? 0.9 : 0
    s.tilt = (part(1.7, 2, beat) - part(2.7, 3, beat)) * 0.35; ears(s, laugh * 0.3, a.t); s.shut = laugh > 0.5 ? 1 : blink(a.t)
  },
  // A periscope with a hat.
  sit: (s, k, a) => {
    s.board = a.board
    fold(s, 0.155, k)
    const n = floor(a.t / 2.8)
    const eye = (i: number) => (i % 3 === 0 ? a.you * 0.9 : (i % 3 === 1 ? 1.1 : -1.1) * (0.4 + dice(i) * 0.6) - a.look.x * 0.3)
    s.turn = eye(n - 1) + (eye(n) - eye(n - 1)) * part(0, 0.4, a.t % 2.8)
    s.nod = a.look.y * 0.2; s.neck = 0.04 + sin(a.t * 1.9) * 0.025
    // When it is your turn to be looked at, he leans in for a better view.
    if (n % 3 === 0) s.lean = -within(a.you, 1) * 0.12 * hill(0.3, 2.8, a.t % 2.8)
    s.mouth = chew(a.t); ears(s, 0, a.t); s.shut = blink(a.t)
  },
  // It takes a while until all of the neck knows.
  sleep: (s, k, a) => {
    s.board = a.board
    fold(s, 0.155, 1)
    s.high += sin(a.t * 1.5) * 0.005
    s.neck = 0.04 - 0.5 * part(0.2, 1, k) * (1 - part(1.05, 1.2, k)) - 0.85 * part(1.5, 2.4, k) * (1 - part(2.45, 2.6, k)) - 1.6 * part(3, 4, k)
    s.nod = -0.1 * part(3, 4, k); s.turn = a.you * 0.2 * (1 - part(3, 4, k)); s.tilt = away(a) * 0.12 * part(3.4, 4, k)
    ears(s, 0.2, a.t); s.shut = k > 0.5 && !(k > 1.05 && k < 1.6) && !(k > 2.45 && k < 3.1) ? 1 : 0
  },
}

// ---- Brunost, the reindeer calf: four legs, four opinions. They agree in the air.

export const REINDEER_STAND: Stand = { ...STAND, high: 0.34, back: 0.06, pitch: 0, mouth: 0, tail: 0.2, side: 0.4, flx: -0.085, flz: -0.08, frx: 0.085, frz: -0.08, hlx: -0.09, hlz: 0.2, hrx: 0.09, hrz: 0.2 }
const LEGS = ['fl', 'fr', 'hl', 'hr'] as const
/** Where each leg would like to go. */
const WISH = [[-0.08, -0.13], [0.03, -0.03], [-0.02, 0.1], [0.1, 0.02]]
const flick = (s: Stand, t: number, back = 0) => { s.up = back + hill(0.5, 0.7, t % 3.7) * 0.7; s.fold = back + hill(1.6, 1.8, t % 4.9) * 0.8 }

export const REINDEER_MOVES: Moves = {
  // Lifts its feet as if every one of them had just been washed.
  run: (s, _k, a) => {
    const { fast, much, rock } = steps(s, a)
    for (const l of LEGS) s[`${l}y`] = 0.032 + (s[`${l}y`] - 0.032) * 1.5
    s.high = 0.335 - 0.02 * fast + abs(sin(rock)) * 0.014 * much + sin(rock + 0.6) * 0.022 * fast
    s.pitch = sin(rock + 0.9) * 0.14 * fast; s.bend = -sin(rock + 0.4) * 0.22 * fast; s.lean = sin(rock) * 0.05 * much
    s.neck = -0.2 * fast + sin(rock) * 0.07; s.nod = 0.06 * fast; s.turn = within(a.you, 0.5) * 0.6
    flick(s, a.t, 0.35 * fast); s.tail = 0.5 * fast; s.mouth = 0.3 * fast; s.shut = blink(a.t)
  },
  ask: (s, k, a) => REINDEER_MOVES.sit(s, k, a),
  ride: (s, k, a) => {
    const fast = min(1, a.speed / 14)
    s.board = part(0.05, 0.3, k); s.y = hill(0, 0.36, k) * 0.16
    let off = 0
    LEGS.forEach((l, i) => {
      // One after the other they wander off, and get called back.
      const time = a.t / 3.1 + i * 0.27
      const gone = part(0, 0.75, time % 1) * (1 - part(0.86, 0.95, time % 1))
      const [x, z] = WISH[i]
      s[`${l}x`] += x * (0.45 + gone * 0.8); s[`${l}z`] += z * (0.6 + gone * 0.7)
      s[`${l}y`] += hill(0.84, 0.98, time % 1) * 0.06
      off += gone * (i % 2 ? 1 : -1)
    })
    s.high = 0.3 - abs(a.carve) * 0.02; s.lean = -a.carve * 0.28 + off * 0.05; s.boardRoll = -a.carve * 0.2; s.tilt = -off * 0.05; s.bend = sin(a.t * 2.2) * 0.05
    s.neck = -0.18 * fast
    const n = floor(a.t / 4.2)
    s.turn = hill(0.4, 1.9, a.t % 4.2) > 0.35 && dice(n) > 0.5 ? a.you * 0.75 : -a.carve * 0.25
    // Down at its own feet, now and then. What are you all doing.
    s.nod = -0.35 * hill(2.6, 3.7, a.t % 4.2) * (dice(n + 4) > 0.4 ? 1 : 0)
    flick(s, a.t, fast * 0.4 + sin(a.t * 20) * 0.07 * fast); s.tail = 0.3; s.wag = sin(a.t * 6) * 0.3; s.shut = blink(a.t)
  },
  jump: (s, k, a) => {
    REINDEER_MOVES.ride(s, 1, { ...a, carve: 0, t: 0.2 })
    const up = part(0, 0.18, k)
    const over = part(0.12, 0.9, k)
    // Like the one on the road sign.
    const neat: Stand = { ...REINDEER_STAND, board: 1, high: 0.31, pitch: 0.2 - over * 0.32, boardTip: 0.16 - over * 0.24, neck: 0.12, nod: 0.05, tail: 0.8, up: -0.3, fold: -0.3 }
    hands(neat, 0.09, 0.032, -0.2); feet(neat, 0.09, 0.3)
    toward(s, neat, up); s.shut = 0
  },
  // All of them want to be in the middle.
  slide: (s, k, a) => {
    REINDEER_MOVES.ride(s, 1, { ...a, carve: 0, t: 0.2 })
    const on = part(0, 0.2, k)
    const [sway, shake] = [sin(a.t * 5.1), sin(a.t * 31) * 0.006]
    const thin: Stand = { ...s, high: 0.27, flx: 0.03 + shake, frx: -0.03, flz: -0.24, frz: -0.1, hlx: 0.03, hrx: -0.03 - shake, hlz: 0.16, hrz: 0.32, neck: -0.25, nod: -0.1, turn: 0, lean: sway * 0.1, boardRoll: sway * -0.04, tail: 0.7, wag: sway * -0.5, mouth: 0 }
    toward(s, thin, on); s.shut = 0
  },
  // Stamps with one foot, twice, then listens. It thinks you can hear that.
  call: (s, k, a) => {
    const beat = k % 2.8
    const stamp = hill(0.3, 0.6, beat) + hill(0.75, 1.05, beat)
    const listen = part(1.3, 1.6, beat) * (1 - part(2.4, 2.7, beat))
    s.fry += stamp * 0.11; s.frz -= stamp * 0.05; s.high += stamp * 0.008; s.pitch = stamp * 0.05
    s.turn = a.you * 0.85; s.tilt = listen * 0.35 * (floor(k / 2.8) % 2 ? -1 : 1); s.nod = -stamp * 0.12
    flick(s, a.t, -0.2 * listen); s.mouth = stamp * 0.6; s.voice = stamp > 0.6 ? 0.8 : 0; s.shut = blink(a.t)
  },
  sit: (s, k, a) => {
    s.board = a.board
    fold(s, 0.165, k)
    const n = floor(a.t / 3.3)
    const eye = (d: number) => (d > 0.5 ? a.you * 0.9 : (d - 0.25) * 2 - a.look.x * 0.4)
    s.turn = eye(dice(n - 1)) + (eye(dice(n)) - eye(dice(n - 1))) * part(0, 0.45, a.t % 3.3)
    s.nod = a.look.y * 0.25; s.high += sin(a.t * 2.2) * 0.004; s.tilt = dice(n) > 0.75 ? 0.25 * part(0, 0.45, a.t % 3.3) : 0
    // One leg was not told that everybody is sitting.
    const late = part(1, 1.2, k) * (1 - part(2.6, 2.9, k)) + part(8, 8.4, k % 11) * (1 - part(9.4, 9.8, k % 11))
    s.frz -= late * 0.17; s.fry += late * (0.03 + sin(a.t * 7) * 0.02); s.frx += late * 0.03
    s.mouth = max(0, sin(a.t * 4.4)) * 0.3; flick(s, a.t); s.wag = sin(a.t * 5) * 0.25; s.shut = blink(a.t)
  },
  // Head on its own back, as calves do. Three legs sleep.
  sleep: (s, k, a) => {
    s.board = a.board
    fold(s, 0.165, 1)
    const down = part(0.3, 1.7, k)
    s.high += sin(a.t * 1.6) * 0.006
    s.neck = -0.95 * down; s.nod = -0.08 * down; s.turn = away(a) * 0.55 * down; s.tilt = away(a) * 0.12 * down
    s.shut = k > 1.3 ? 1 : 0; flick(s, a.t, 0.3)
    const dream = down * hill(0, 1.4, (a.t + 1) % 5.2)
    s.frz -= dream * 0.13; s.fry += dream * (0.05 + sin(a.t * 16) * 0.025)
  },
}
