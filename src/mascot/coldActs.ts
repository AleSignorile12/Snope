import { away, dice, hill, part, steps, toward, type Moves } from './acts'
import { STAND, type Stand } from './joints'
import { blink, feet, hands, strut, within } from './uprightActs'

const { sin, PI, min, max, floor, abs, exp } = Math

/** Looking from one place to the next, every so many seconds. */
export const looks = (t: number, every: number, eye: (n: number) => number, quick = 0.3) => { const n = floor(t / every); return eye(n - 1) + (eye(n) - eye(n - 1)) * part(0, quick, t % every) }

// ---- Vongola, the otter: everything with one clam.

export const OTTER_STAND: Stand = { ...STAND, high: 0.26, back: 0, pitch: 0, mouth: 0, tail: -0.25, curl: 0.12, link: 0.13, side: 0.5, flx: -0.06, fly: 0.31, flz: -0.175, frx: 0.055, fry: 0.31, frz: -0.175, hlx: -0.095, hlz: -0.07, hrx: 0.095, hrz: -0.07 }
/** On its back, feet first. down: how far down it has got. */
const onBack = (s: Stand, down: number, deep: number) => {
  s.tip = 1.34 * down; s.boardY = -deep * down; s.y += s.boardY
  toward(s, { ...s, tail: -1.95, curl: -0.08, hlx: -0.11, hrx: 0.11, hly: 0.03, hry: 0.03, hlz: -0.09, hrz: -0.09 }, down)
}
/** Holding it out: 0 at the chest, 1 as far as it goes. */
const offer = (s: Stand, k: number) => { s.flz -= k * 0.16; s.frz -= k * 0.16; s.fly += k * 0.05; s.fry += k * 0.05 }
/** Here, have it. No, wait. */
const share = (s: Stand, beat: number, you: number) => {
  const out = part(0.3, 0.8, beat) * (1 - part(1.9, 2.02, beat))
  const mine = part(1.9, 2.05, beat) * (1 - part(3.1, 3.5, beat))
  offer(s, out - mine * 0.15); s.pitch = -out * 0.12
  s.turn = you * (1 - mine * 1.5); s.nod = out * 0.1 - mine * 0.25; s.tilt = out * 0.2
  s.high -= mine * 0.02
}

export const OTTER_MOVES: Moves = {
  // Slowly it waddles. In a hurry it goes on its belly, clam first.
  run: (s, _k, a) => {
    const { rock } = strut(s, a, 0.6)
    s.lean = sin(rock) * 0.12; s.high += abs(sin(rock)) * 0.012; s.wag = -sin(rock) * 0.4
    s.turn = within(a.you, 0.5) * 0.6; s.shut = blink(a.t)
    const down = { ...s, high: 0.165 + sin(rock) * 0.012, back: 0.02, pitch: -1.4 + sin(rock) * 0.08, lean: sin(rock * 0.5) * 0.12, nod: 0.05, tail: 0.02 + sin(rock) * 0.15, curl: 0.1, wag: sin(rock * 0.5) * 0.35 }
    hands(down, 0.055, 0.1, -0.4); feet(down, 0.1, 0.27)
    down.hly += max(0, sin(rock)) * 0.09; down.hry += max(0, -sin(rock)) * 0.09
    toward(s, down, part(1.9, 3.2, a.speed))
  },
  ask: (s, k, a) => { s.shut = blink(a.t); share(s, k % 4.6, a.you * 0.9) },
  // Feet first, looking at the sky. The tail does the steering.
  ride: (s, k, a) => {
    const fast = min(1, a.speed / 14)
    s.board = part(0.05, 0.3, k); s.y = hill(0, 0.4, k) * 0.2
    onBack(s, part(0.08, 0.45, k), 0.125)
    s.roll = -a.carve * 0.22; s.boardRoll = -a.carve * 0.2; s.wag = a.carve * 0.6 + sin(a.t * 2.2) * 0.08
    hands(s, 0.055, 0.42 + sin(a.t * 1.7) * 0.01, -0.33); s.flx -= a.carve * 0.05; s.frx -= a.carve * 0.05
    s.hlz -= max(0, sin(a.t * 3)) * 0.05 * fast; s.hrz -= max(0, -sin(a.t * 3)) * 0.05 * fast
    // Now and then it checks where it's going. Not for long.
    const n = floor(a.t / 3.4)
    const check = dice(n) > 0.45 ? hill(0.4, 1.7, a.t % 3.4) : 0
    s.nod = -0.12 - check * 0.55; s.turn = a.carve * 0.2 + sin(a.t * 0.7) * 0.15; s.shut = blink(a.t)
  },
  // The clam goes up first.
  jump: (s, k, a) => {
    OTTER_MOVES.ride(s, 1, { ...a, carve: 0, t: 0.2 })
    const up = part(0, 0.16, k)
    const over = part(0.45, 0.95, k)
    s.boardTip = up * (0.18 - over * 0.28); s.tip += s.boardTip * 0.8
    const high = up * (1 - over)
    s.flz -= high * 0.06; s.frz -= high * 0.06; s.fly += high * 0.12; s.fry += high * 0.12
    s.hlz -= up * 0.08; s.hrz -= up * 0.08; s.hlx -= up * 0.04; s.hrx += up * 0.04; s.tail += up * 0.5; s.nod = -0.12 + high * 0.25; s.shut = 0
  },
  // Held tight, eyes closed. If it goes wrong, the clam lives.
  slide: (s, k, a) => {
    OTTER_MOVES.ride(s, 1, { ...a, carve: 0, t: 0.2 })
    const on = part(0, 0.2, k)
    s.roll = sin(a.t * 4.6) * 0.1 * on; s.boardRoll = sin(a.t * 4.6) * -0.05 * on
    toward(s, { ...s, flx: -0.055, frx: 0.055, fly: 0.33, fry: 0.33, flz: -0.185, frz: -0.185, nod: -0.35 }, on)
    s.wag = sin(a.t * 7) * 0.4 * on; s.shut = on > 0.5 && a.t % 1.6 < 1.2 ? 1 : 0
  },
  // You fell. That deserves a clam. For a moment.
  call: (s, k, a) => { s.shut = blink(a.t); share(s, k % 4.6, a.you * 0.9); const beat = k % 4.6; s.mouth = hill(0.8, 1.2, beat); s.voice = s.mouth > 0.4 ? 0.8 : 0 },
  sit: (s, k, a) => {
    s.board = a.board
    s.turn = looks(a.t, 2.7, (n) => (n % 3 ? (dice(n) - 0.5) * 1.6 - a.look.x * 0.3 : a.you * 0.85)); s.shut = blink(a.t); s.high += sin(a.t * 2) * 0.004
    // Knocks on it. Nobody opens.
    const c = k % 7
    const knock = hill(2, 4, c)
    const tap = max(0, sin(a.t * 15)) * min(1, knock * 3)
    s.nod = a.look.y * 0.2 - min(1, knock * 3) * 0.3; s.flz -= tap * 0.05; s.fly += tap * 0.05; s.flx -= min(1, knock * 2) * 0.03
    if (knock) s.turn *= 1 - min(1, knock * 3)
    s.tilt = hill(4.1, 5.3, c) * 0.3; s.wag = sin(a.t * 1.3) * 0.15
  },
  // The way otters sleep at sea. The clam goes up and down.
  sleep: (s, k, a) => {
    s.board = a.board
    onBack(s, part(0.3, 1.1, k), 0.155)
    const breath = sin(a.t * 1.6) * 0.008
    s.high += breath; s.flz -= breath; s.frz -= breath; s.wag = sin(a.t * 0.8) * 0.2
    s.roll = away(a) * 0.12 + sin(a.t * 0.8) * 0.05; s.nod = -0.1; s.shut = k > 0.9 ? 1 : 0
    s.hrz -= hill(0, 0.4, (a.t + 1) % 5.3) * 0.05
  },
}

// ---- Budino, the seal pup: no legs, no board, no plan.

export const SEAL_STAND: Stand = { ...STAND, high: 0.2, back: 0.01, pitch: 0.16, bend: -0.16, mouth: 0, tail: 0.1, curl: 0.2, link: 0.15, flx: -0.2, fly: 0.045, flz: -0.08, frx: 0.2, fry: 0.045, frz: -0.08 }
/** Still rocking, a while after everything else has stopped. */
const wobble = (s: Stand, k: number) => { const w = sin(k * 9) * exp(-k * 0.85); s.lean += w * 0.36; s.tilt -= w * 0.25; s.up += sin(k * 9 - 0.9) * exp(-k * 0.85) * 0.9; s.fly += w * 0.05; s.fry -= w * 0.05 }

export const SEAL_MOVES: Moves = {
  // Like a cushion in a hurry.
  run: (s, _k, a) => {
    const rock = a.stride * PI * 2
    const much = min(1, a.speed / 1.5)
    const hump = sin(rock) * much
    s.high += max(0, hump) * 0.05 + 0.01 * much; s.pitch += sin(rock + 0.9) * 0.24 * much; s.bend = -0.16 - sin(rock + 0.4) * 0.4 * much
    s.tail = 0.1 - sin(rock) * 0.4 * much; s.up = -sin(rock - 0.6) * 0.8 * much; s.nod = -sin(rock + 0.9) * 0.1 * much
    hands(s, 0.2 + abs(hump) * 0.02, 0.045 + max(0, sin(rock + 1.2)) * 0.07 * much, -0.08 - sin(rock) * 0.09 * much)
    s.turn = within(a.you, 0.5) * 0.6; s.shut = blink(a.t)
  },
  // It isn't saying anything. It's only looking at your sandwich.
  ask: (s, k, a) => {
    const near = part(0.2, 1.1, k)
    s.turn = a.you * near; s.nod = 0.12 * near; s.tilt = sin(k * 1.3) * 0.22 * near; s.neck = 0.1 * near; s.up = sin(k * 1.3 - 0.8) * 0.4
    const pat = hill(2.2, 3.1, k % 4.4)
    s.fry += abs(sin(k * 12)) * 0.07 * pat; s.shut = k % 4.4 > 3.6 && k % 4.4 < 3.75 ? 1 : 0
  },
  ride: (s, k, a) => {
    const fast = min(1, a.speed / 14)
    s.y = hill(0, 0.36, k) * 0.14; s.high = 0.19 + sin(a.t * 17) * 0.004 * fast; s.pitch = 0.1; s.bend = -0.02
    s.lean = -a.carve * 0.38; s.tilt = a.carve * 0.2
    // Flippers out like a plane.
    hands(s, 0.27, 0.17, -0.03); s.fly += a.carve * 0.09 + sin(a.t * 6) * 0.012; s.fry -= a.carve * 0.09 + sin(a.t * 6 + 1) * 0.012
    s.tail = 0.55; s.curl = 0.3; s.wag = -a.carve * 0.5 + sin(a.t * 3.7) * 0.12; s.up = -0.5 * fast + sin(a.t * 13) * 0.2 * fast
    const n = floor(a.t / 3.6)
    s.turn = dice(n) > 0.5 ? a.you * 0.9 * min(1, hill(0.3, 2.4, a.t % 3.6) * 2) : -a.carve * 0.2; s.shut = blink(a.t)
  },
  // Now it really is a plane.
  jump: (s, k, a) => {
    SEAL_MOVES.ride(s, 1, { ...a, carve: 0, t: 0.2 })
    const up = part(0, 0.15, k)
    s.pitch = up * (0.3 - part(0.15, 0.9, k) * 0.5); s.turn = 0; s.shut = 0; s.mouth = up
    const flap = sin(k * 26) * 0.11 * up
    s.fly += 0.03 + flap; s.fry += 0.03 + flap; s.up = up * 0.6; s.tail = 0.55 - flap * 3
  },
  slide: (s, k, a) => {
    SEAL_MOVES.ride(s, 1, { ...a, carve: 0, t: 0.2 })
    const on = part(0, 0.25, k)
    s.yaw = sin(k * 3.4) * 0.5 * on; s.lean = sin(a.t * 5.2) * 0.2 * on; s.turn = -s.yaw; s.mouth = 0.5 * on
    s.fly += sin(a.t * 5.2) * 0.07 * on; s.fry -= sin(a.t * 5.2) * 0.07 * on; s.up = sin(a.t * 5.2 - 1) * 0.6 * on
  },
  // Applause. It thinks you did that on purpose.
  call: (s, k, a) => {
    const beat = k % 3
    const up = part(0.1, 0.4, beat) * (1 - part(1.7, 2, beat))
    const clap = abs(sin(k * 11))
    s.pitch += up * 0.3; s.bend -= up * 0.3; s.turn = a.you * 0.85
    toward(s, { ...s, flx: -0.05 - clap * 0.13, frx: 0.05 + clap * 0.13, fly: 0.2, fry: 0.2, flz: -0.3, frz: -0.3 }, up)
    s.mouth = up * (1 - clap) * 1.3; s.voice = up > 0.6 && clap < 0.5 ? 0.8 : 0; s.shut = up > 0.5 ? 1 : 0; s.up = sin(k * 22) * 0.4 * up
  },
  sit: (s, k, a) => {
    s.turn = looks(a.t, 2.9, (n) => (n % 2 ? a.you * 0.95 : (dice(n) - 0.5) * 1.4 - a.look.x * 0.3)); s.nod = 0.06 + a.look.y * 0.2; s.tilt = floor(a.t / 2.9) % 2 ? 0.14 : 0
    s.high += sin(a.t * 2.1) * 0.005; s.shut = blink(a.t); s.tail = 0.1 + max(0, sin(a.t * 1.1)) * 0.25
    wobble(s, k)
  },
  // Rolls over until something stops it. That's the bed.
  sleep: (s, k, a) => {
    const over = part(0.4, 1.3, k)
    const roll = away(a) * (over * 1.42 + sin((k - 1.3) * 7) * exp(-max(0, k - 1.3) * 2) * 0.14 * part(1.25, 1.35, k))
    s.roll = roll; s.y = (-0.115 + 0.08 * Math.cos(roll)) * over + hill(0.4, 1.3, k) * 0.05
    s.high += sin(a.t * 1.5) * 0.007; s.nod = -0.12 * over; s.turn = a.you * 0.3 * (1 - over); s.shut = k > 0.35 ? 1 : 0
    toward(s, { ...s, fly: 0.13, fry: 0.13, flz: -0.14, frz: -0.14, tail: 0.3 }, over)
    s.fry += abs(sin(a.t * 14)) * 0.05 * hill(0, 0.8, (a.t + 2) % 6) * over; s.up = 0.3 * over
  },
}

// ---- Granita, the bear cub: very big, very wild, and holding a drink.

export const CUB_STAND: Stand = { ...STAND, high: 0.29, back: 0.02, pitch: 0, mouth: 0, tail: 0, curl: -1.2, side: 0.3, flx: -0.22, fly: 0.2, flz: -0.1, frx: 0.29, fry: 0.53, frz: -0.13, hlx: -0.115, hlz: -0.05, hrx: 0.115, hrz: -0.05 }
/** On its behind, soles to the front. The drink comes down with it, not a drop less in it. */
const plump = (s: Stand, k: number) => toward(s, { ...s, high: 0.215, back: 0.06, hlx: -0.165, hrx: 0.165, hly: 0.085, hry: 0.085, hlz: -0.2, hrz: -0.2, fry: s.fry - 0.075, fly: s.fly - 0.05 }, k)
/** A deep breath, both arms up, the roar of a very large bear, and then the nose. */
const roar = (s: Stand, beat: number, you: number) => {
  const big = part(0.1, 0.45, beat) * (1 - part(1.65, 1.75, beat))
  const itch = part(1.0, 1.6, beat) * (1 - part(1.7, 1.76, beat))
  const choo = hill(1.7, 2.1, beat)
  toward(s, { ...s, flx: -0.3, fly: s.fry, flz: s.frz }, big)
  s.high += big * 0.02; s.nod = big * 0.12 + itch * 0.3 - choo * 0.55; s.pitch = big * 0.06 - choo * 0.22
  s.mouth = big * 1.25 * (1 - itch * 0.6) + choo; s.shut = itch > 0.4 || choo > 0.05 ? 1 : 0; s.voice = choo > 0.3 ? 1 : 0; s.turn = you
  s.curl += choo * 0.7
}

export const CUB_MOVES: Moves = {
  // On three legs. The fourth one is busy.
  run: (s, _k, a) => {
    Object.assign(s, { high: 0.24, back: 0.1, pitch: -1.05, flx: -0.13, fly: 0.045, flz: -0.2 }); feet(s, 0.12, 0.2)
    const { fast, rock } = steps(s, a)
    const bob = sin(rock + 0.6) * 0.03 * fast
    s.high += bob; s.pitch += sin(rock + 0.9) * 0.14 * fast; s.lean = -0.08
    Object.assign(s, { frx: 0.24, fry: 0.5 - bob * 0.4, frz: -0.2 })
    s.turn = within(a.you, 0.5) * 0.5; s.mouth = 0.5 * fast; s.curl = 0.3 + sin(rock) * 0.2; s.shut = blink(a.t)
  },
  ask: (s, k, a) => { s.shut = blink(a.t); roar(s, k % 4.2, a.you * 0.7) },
  // A sledge. Arms up, because that's how you do it.
  ride: (s, k, a) => {
    const fast = min(1, a.speed / 14)
    s.board = part(0.05, 0.3, k); s.y = hill(0, 0.36, k) * 0.16
    plump(s, part(0.05, 0.35, k))
    s.lean = -a.carve * 0.3; s.boardRoll = -a.carve * 0.2; s.tilt = a.carve * 0.15; s.pitch = 0.08
    // The body leans. The drink doesn't.
    s.frx = 0.29 - a.carve * 0.03; s.fry = 0.49 + sin(a.t * 2.1) * 0.006
    toward(s, { ...s, flx: -0.29 - a.carve * 0.03, fly: 0.49 + sin(a.t * 8) * 0.02 * fast, flz: -0.08 }, part(0.3, 0.6, k))
    s.curl = -1.1 + fast * 1.1 + sin(a.t * 11) * 0.14 * fast; s.wag = sin(a.t * 7) * 0.18 * fast
    const n = floor(a.t / 3.8)
    s.mouth = dice(n) > 0.4 ? min(1, hill(0.3, 2.4, a.t % 3.8) * 2) : 0.2; s.turn = dice(n + 5) > 0.6 ? a.you * 0.8 * min(1, hill(0.3, 2.4, a.t % 3.8) * 2) : 0; s.shut = blink(a.t)
  },
  jump: (s, k, a) => {
    CUB_MOVES.ride(s, 1, { ...a, carve: 0, t: 0.2 })
    const up = part(0, 0.15, k)
    const over = part(0.4, 0.95, k)
    s.boardTip = up * (0.16 - over * 0.24); s.high += up * 0.05; s.fry += up * 0.045; s.fly += up * 0.07
    s.hly += up * 0.07; s.hry += up * 0.07; s.hlx -= up * 0.05; s.hrx += up * 0.05; s.mouth = up * 1.2; s.nod = up * 0.2 * (1 - over); s.turn = 0; s.shut = 0; s.curl = 0.3 * up
  },
  // One arm keeps the balance. The other one keeps the drink.
  slide: (s, k, a) => {
    CUB_MOVES.ride(s, 1, { ...a, carve: 0, t: 0.2 })
    const on = part(0, 0.22, k)
    const sway = sin(a.t * 4.4)
    s.lean = sway * 0.2 * on; s.boardRoll = sway * -0.05 * on; s.tilt = -sway * 0.12 * on; s.turn = -0.5 * on; s.mouth = 0.15; s.shut = 0
    toward(s, { ...s, flx: -0.33, fly: 0.33 - sway * 0.12, flz: -0.03 }, on)
  },
  call: (s, k, a) => roar(s, k % 3.2, a.you * 0.8),
  sit: (s, k, a) => {
    s.board = a.board
    plump(s, part(0, 0.35, k))
    s.turn = looks(a.t, 3.1, (n) => (n % 2 ? a.you * 0.8 : (dice(n) - 0.5) * 1.5 - a.look.x * 0.3)); s.nod = a.look.y * 0.2; s.high += sin(a.t * 1.9) * 0.004; s.shut = blink(a.t)
    // Nose in the ice.
    const c = k % 8
    const sip = part(3, 3.5, c) * (1 - part(5.6, 6.1, c))
    toward(s, { ...s, frx: 0.09, fry: 0.42, frz: -0.27, turn: -0.12, nod: -0.22, tilt: 0 }, sip)
    if (c > 3.7 && c < 5.4) s.shut = 1
    // And there it is: too cold.
    const freeze = part(6.1, 6.2, c) * (1 - part(6.9, 7.2, c))
    s.tilt += sin(k * 40) * 0.07 * freeze; s.mouth = freeze * 0.6; if (freeze > 0.5) s.shut = 1
    s.hly += max(0, sin(a.t * 2.4)) * 0.02
  },
  // Sound asleep. The arm is still up.
  sleep: (s, k, a) => {
    s.board = a.board
    plump(s, 1)
    const deep = part(0.3, 1.6, k)
    s.nod = -0.5 * deep; s.tilt = away(a) * 0.22 * deep; s.pitch = -0.1 * deep; s.lean = sin(a.t * 0.8) * 0.05 * deep; s.high += sin(a.t * 1.5) * 0.007
    s.shut = k > 0.7 ? 1 : 0; s.fly -= 0.06 * deep; s.flz -= 0.05 * deep
    // It tips. It never spills.
    const slip = hill(3, 3.9, k % 6.5)
    s.frx += slip * 0.04; s.fry -= slip * 0.03
  },
}
