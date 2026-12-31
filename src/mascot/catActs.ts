import { away, dice, hill, part, steps, toward, type Around, type Moves } from './acts'
import { CAT_LINK } from './cat'
import { STAND, type Stand } from './joints'

const { sin, max, min, floor, abs } = Math

/** How a cat stands: mouth shut, ears that tip outwards, a long tail straight up with a hook at the end. */
export const CAT_STAND: Stand = { ...STAND, mouth: 0, side: 0.35, link: CAT_LINK, tail: 1.12, curl: 0.34, high: 0.3, flx: -0.1, frx: 0.1, hlx: -0.11, hrx: 0.11 }

/** Both ears back by the same. */
const ears = (s: Stand, back: number) => { s.up = back; s.fold = back * 1.28 }
/** Cats blink seldom. */
const blink = (t: number) => (t % 6.1 < 0.14 ? 1 : 0)
/** The slow one, which means he likes you. He won't say it twice. */
const slowly = (from: number, k: number) => (k > from && k < from + 0.75 ? 1 : 0)
/** The side of him you are on: plus is left. */
const near = (a: Around) => away(a)
/** Upright and narrow, tail laid round his feet on the side away from you. */
const seated = (s: Stand, a: Around) => Object.assign(s, {
  high: 0.258, back: 0.03, pitch: 0.88, bend: -0.5, neck: -0.12, tail: 0.03, curl: 0, wag: away(a) * 1.35, flx: -0.06, flz: -0.15, frx: 0.06, frz: -0.15, hlx: -0.155, hlz: 0, hrx: 0.155, hrz: 0,
})
/** Folded up like a loaf: no paws, no plans. */
const loaf = (s: Stand, a: Around) => ({ ...s, high: 0.155, back: 0.02, pitch: 0.12, bend: 0, neck: -0.12, flx: -0.07, flz: -0.2, frx: 0.07, frz: -0.2, hlx: -0.13, hlz: 0.12, hrx: 0.13, hrz: 0.12, tail: -0.02, curl: 0, wag: away(a) * 1.3 })

/** A cat's own ways. He does everything a dog does, for other reasons. */
export const CAT_MOVES: Moves = {
  // Strolling with his tail up like a flag; in a hurry long and low, folding and stretching his whole back.
  run: (s, _k, a) => {
    const { fast, much, rock } = steps(s, a)
    s.high = 0.292 - 0.035 * fast + sin(rock + 0.6) * 0.026 * fast + abs(sin(rock)) * 0.007 * much
    s.pitch = 0.03 + sin(rock + 0.9) * 0.2 * fast; s.bend = -sin(rock + 0.4) * 0.42 * fast
    s.neck = -0.36 * fast + sin(rock) * 0.03; s.nod = 0.1 * fast
    s.turn = max(-0.5, min(0.5, a.you)) * 0.4
    ears(s, 0.35 * fast)
    s.tail += (0.3 - s.tail) * fast + sin(rock + 1.5) * 0.09; s.curl += (0.12 - s.curl) * fast; s.wag = sin(rock * 0.5) * 0.14
    s.shut = blink(a.t)
  },
  // Rubs his whole side and his head against the air where your leg should be, looks up, blinks slowly. After a while he sits down and has never met you.
  ask: (s, k, a) => {
    const beat = (k - 0.3) % 4.4
    const rub = k < 0.3 ? 0 : part(0.1, 0.6, beat) * (1 - part(1.9, 2.3, beat))
    const side = near(a)
    s.lean = side * 0.2 * rub; s.tilt = side * (0.5 + sin(beat * 3.4) * 0.16) * rub
    s.turn = a.you * (0.45 * rub + 0.85 * (1 - rub) * part(0, 0.4, k)); s.nod = 0.22 * rub + 0.16 * (1 - rub); s.neck = 0.08 + sin(beat * 3.4) * 0.12 * rub
    s.high += rub * 0.012; s.bend = rub * 0.16; s.pitch = -rub * 0.06
    // The tip of the tail trembles.
    s.tail = 1.22; s.curl = 0.3; s.wag = side * 0.28 * rub + sin(a.t * 31) * 0.04
    s.shut = rub > 0.55 ? 1 : slowly(3, beat) || blink(a.t)
    const bored = part(11, 11.7, k)
    if (bored) toward(s, { ...seated({ ...CAT_STAND }, a), turn: a.you * -0.55 * (1 - hill(3.5, 5.5, (k - 11) % 7)), shut: blink(a.t) }, bored)
  },
  // Low, claws in, tail for a rudder. If nothing happens for a few seconds he folds himself up and lets the board do it.
  ride: (s, k, a) => {
    const fast = min(1, a.speed / 14)
    s.board = part(0.05, 0.3, k); s.y = hill(0, 0.36, k) * 0.18
    s.high = 0.262 - fast * 0.03 - abs(a.carve) * 0.025
    s.lean = -a.carve * 0.3; s.boardRoll = -a.carve * 0.2
    s.flz -= 0.05; s.frz -= 0.05; s.hlz += 0.02; s.hrz += 0.02
    s.pitch = -0.04; s.bend = 0.12; s.neck = -0.2 * fast; s.nod = 0.06
    const n = floor(a.t / 5.2)
    const glance = hill(0.5, 2.4, a.t % 5.2) > 0.35 && dice(n) > 0.6 ? 1 : 0
    s.turn = glance * a.you * 0.7 - a.carve * 0.3 * (1 - glance); s.tilt = -a.carve * 0.1
    ears(s, fast * 0.55 + sin(a.t * 21) * 0.07 * fast)
    // Low and out to the side that isn't yours, so there is a head to see from behind.
    s.tail = 0.34; s.curl = 0.2; s.wag = max(-1, min(1, a.you * 2)) * 0.8 - a.carve * 0.45 + sin(a.t * 2.3) * 0.12
    s.shut = blink(a.t)
    const lazy = part(5, 6, k) * (1 - part(0.35, 0.7, abs(a.carve)))
    if (lazy) toward(s, { ...loaf(s, a), wag: away(a) * 0.5, tail: 0.05, shut: a.t % 7 < 2.2 ? 1 : s.shut }, lazy)
  },
  // Round back, paws together, tail out for balance. Cats have done this before.
  jump: (s, k, a) => {
    CAT_MOVES.ride(s, 1, a)
    const up = part(0, 0.15, k)
    const over = part(0.1, 0.9, k)
    s.high = 0.262 + up * 0.012; s.pitch = up * (0.06 - over * 0.3); s.bend = up * (0.42 - over * 0.2); s.boardTip = up * (0.16 - over * 0.24)
    s.lean = 0; s.boardRoll = 0; s.neck = up * 0.06; s.turn = 0
    s.flz += up * 0.05; s.frz += up * 0.05; s.hlz -= up * 0.05; s.hrz -= up * 0.05
    ears(s, 0.25 * up); s.tail = 0.55 + up * (0.55 - over * 0.4); s.curl = 0.1; s.wag = sin(a.t * 4) * 0.25; s.shut = 0
  },
  // A rail is a garden fence. He is taller here than anywhere, tail straight up, and in no hurry.
  slide: (s, k, a) => {
    CAT_MOVES.ride(s, 1, a)
    const on = part(0, 0.3, k)
    const sway = sin(a.t * 2.9)
    toward(s, { ...s, high: 0.305, pitch: 0.04, bend: 0, neck: 0.1, nod: -0.05, turn: 0, tail: 1.3, curl: 0.14, wag: sway * 0.22, flx: -0.06, frx: 0.06, hlx: -0.07, hrx: 0.07, lean: sway * 0.03, boardRoll: sway * -0.02, up: 0, fold: 0 }, on)
  },
  // You fell. He sits down where he has a good view, says one long thing about it, looks away, and looks again.
  call: (s, k, a) => {
    seated(s, a)
    const beat = k % 3.8
    const meow = part(0.5, 0.7, beat) * (1 - part(1.25, 1.5, beat))
    const off = part(1.9, 2.3, beat) * (1 - part(3.2, 3.6, beat))
    s.turn = a.you * 0.85 * (1 - off) - Math.sign(a.you) * 0.35 * off
    s.nod = meow * 0.32; s.neck += meow * 0.1; s.mouth = meow * 1.5; s.voice = meow > 0.4 ? 1 : 0
    ears(s, meow * 0.4); s.wag += sin(a.t * 3.1) * 0.18; s.shut = meow > 0.6 ? 1 : blink(a.t)
  },
  // Beside you, tail round his feet, looking at his mountain. He washes a paw, then an ear with that paw, and yawns before he gives up.
  sit: (s, k, a) => {
    seated(s, a)
    s.board = a.board
    const n = floor(a.t / 4.3)
    const [now, was] = [dice(n), dice(n - 1)]
    const eye = (d: number) => (d > 0.7 ? a.you * 0.9 : (d - 0.35) * 1.8 - a.look.x * 0.5)
    s.turn = eye(was) + (eye(now) - eye(was)) * part(0, 0.7, a.t % 4.3)
    s.nod = a.look.y * 0.25; s.high += sin(a.t * 1.9) * 0.004
    s.up = hill(1.2, 1.5, a.t % 3.9) * 0.55; s.fold = hill(2.6, 2.9, a.t % 5.7) * 0.7
    s.shut = (now > 0.7 && slowly(1.6, a.t % 4.3)) || blink(a.t)
    const wash = part(3.6, 4, k) * (1 - part(8, 8.4, k))
    if (wash) {
      const lick = part(0, 1, (sin(k * 11) + 1) / 2)
      const ear = part(6, 6.3, k)
      const wipe = sin(k * 7) * ear
      s.frx += wash * (0.07 + ear * 0.1); s.fry += wash * (0.3 + ear * 0.14 + wipe * 0.04); s.frz += wash * (-0.13 + ear * 0.05)
      s.turn += (-0.5 + ear * 0.1 - s.turn) * wash; s.nod = wash * (-0.42 - lick * 0.12 * (1 - ear)); s.neck -= wash * 0.18; s.tilt = wash * ear * (-0.3 + wipe * 0.1)
      s.mouth = wash * (1 - ear) * 0.4 * lick; s.up += wash * ear * 0.7
      if (wash > 0.6) s.shut = 1
    }
    const yawn = part(11.2, 11.8, k) * (1 - part(12.5, 12.9, k))
    if (yawn) { s.mouth = yawn * 1.7; s.nod += yawn * 0.3; s.turn *= 1 - yawn; ears(s, yawn * 0.6); if (yawn > 0.3) s.shut = 1 }
  },
  // Kneads the snow until it is right, goes down and rolls up, nose under his tail.
  sleep: (s, k, a) => {
    const side = away(a)
    seated(s, a)
    const knead = part(0, 0.4, k) * (1 - part(2.4, 2.8, k))
    s.pitch -= knead * 0.6; s.bend += knead * 0.35; s.neck -= knead * 0.35; s.shut = knead > 0.5 ? 1 : 0
    s.fly += knead * max(0, sin(k * 8)) * 0.05; s.fry += knead * max(0, -sin(k * 8)) * 0.05; s.flz -= knead * 0.05; s.frz -= knead * 0.05
    const down = part(2.4, 3.6, k)
    toward(s, { ...loaf(s, a), high: 0.128 + sin(a.t * 1.4) * 0.007, pitch: -0.05, neck: -0.95, nod: -0.1, turn: -side * 1.25, tilt: -side * 0.35, lean: side * -0.1, wag: side * 1.62, tail: 0.02, flx: -0.05, flz: -0.16, frx: 0.05, frz: -0.16 }, down)
    s.board = a.board
    if (k > 2.8) s.shut = 1
    // One ear stays open.
    s.up = hill(0, 0.3, (a.t + 1) % 5.3) * 0.6 * down
  },
}

