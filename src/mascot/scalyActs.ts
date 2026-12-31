import { away, dice, hill, part, steps, toward, type Moves } from './acts'
import { looks } from './coldActs'
import { STAND, type Stand } from './joints'
import { blink, feet, hands, strut, within } from './uprightActs'

const { sin, PI, min, max, floor, abs } = Math

// ---- Pesto, the gecko: holds on to things. All things.

/** Sitting up, hands open, tail round the side: what do you mean, snow. */
export const GECKO_STAND: Stand = { ...STAND, high: 0.3, back: 0.02, pitch: 1.3, bend: -0.25, mouth: 0, tail: -0.05, wag: 0.95, curl: 0.12, link: 0.13, flx: -0.29, fly: 0.36, flz: -0.13, frx: 0.29, fry: 0.36, frz: -0.14, hlx: -0.18, hlz: -0.1, hrx: 0.18, hrz: -0.1 }
/** Flat, all twenty toes down. */
const flat = (s: Stand) => { Object.assign(s, { high: 0.145, back: 0, pitch: 0.12, bend: -0.08, wag: 0, tail: 0.25, curl: 0.3 }); hands(s, 0.25, 0.03, -0.24); feet(s, 0.25, 0.25, 0.03) }
/** A quick one over the right eye. */
const lick = (s: Stand, on: boolean) => { if (on) { s.voice = 1; s.tilt -= 0.16 } }

export const GECKO_MOVES: Moves = {
  // The snow is cold, so every foot is somewhere else already.
  run: (s, _k, a) => {
    flat(s); hands(s, 0.2, 0.03, -0.19); feet(s, 0.2, 0.2, 0.03)
    const { much, rock } = steps(s, a)
    s.high += abs(sin(rock)) * 0.012; s.yaw = sin(rock) * 0.13 * much; s.wag = -sin(rock + 0.8) * 0.75 * much; s.turn = -s.yaw + within(a.you, 0.5) * 0.5; s.tail = 0.12; s.curl = 0.12
  },
  ask: (s, k, a) => {
    const c = k % 4
    s.turn = a.you * 0.8; s.tilt = part(0.4, 0.55, c) * (1 - part(1.9, 2, c)) * 0.3
    const wave = part(2.2, 2.4, c) * (1 - part(3.4, 3.6, c))
    s.fry += wave * 0.14; s.frx += sin(k * 14) * 0.045 * wave; lick(s, c > 1 && c < 1.7)
  },
  // The mountain moves. The toes don't.
  ride: (s, k, a) => {
    const fast = min(1, a.speed / 14)
    flat(s)
    s.board = part(0.05, 0.3, k); s.y = hill(0, 0.36, k) * 0.14
    s.lean = -a.carve * 0.36; s.boardRoll = -a.carve * 0.22; s.tilt = a.carve * 0.18; s.high += sin(a.t * 15) * 0.004 * fast - abs(a.carve) * 0.01
    s.tail = 0.55 + sin(a.t * 2.3) * 0.08; s.curl = 0.5; s.wag = a.carve * 0.7 + sin(a.t * 3.1) * 0.15
    s.turn = looks(a.t, 1.9, (n) => (n % 3 ? (dice(n) - 0.5) * 1.3 : a.you * 0.7), 0.09); s.nod = 0.06
    lick(s, a.t % 7.4 > 5.6 && a.t % 7.4 < 6.4)
  },
  // The rest of it jumps. The feet stay on the board.
  jump: (s, k, a) => {
    GECKO_MOVES.ride(s, 1, { ...a, carve: 0, t: 0.4 })
    const up = part(0, 0.16, k) * (1 - part(0.55, 0.95, k))
    s.high += up * 0.11; s.pitch = 0.12 + up * 0.12; s.boardTip = part(0, 0.15, k) * (0.15 - part(0.4, 0.95, k) * 0.24); s.tail = 0.55 + up * 0.5; s.curl = 0.5 - up * 0.45; s.wag = 0; s.turn = 0; s.nod = up * 0.2; s.mouth = up
  },
  slide: (s, k, a) => {
    GECKO_MOVES.ride(s, 1, { ...a, carve: 0, t: 0.4 })
    const on = part(0, 0.2, k)
    const sway = sin(a.t * 4.9)
    s.high -= on * 0.02; s.lean = sway * 0.16 * on; s.boardRoll = -sway * 0.04 * on; s.wag = -sway * 0.8 * on; s.tail = 0.55 - on * 0.35; s.curl = 0.5 - on * 0.4; s.turn = 0; lick(s, k > 0.5 && k % 1.5 > 0.9)
  },
  // Lifts one hand to wave. It takes some pulling.
  call: (s, k, a) => {
    const c = k % 3
    const free = part(0.5, 0.62, c) * (1 - part(2.2, 2.5, c))
    const pull = part(0.05, 0.5, c) * (1 - part(0.5, 0.58, c))
    s.turn = a.you * 0.85; s.lean = -pull * 0.12
    toward(s, { ...s, frx: 0.3 + sin(k * 13) * 0.06, fry: 0.53, frz: -0.12 }, free); s.mouth = free * 0.7; lick(s, c > 2.5 && c < 2.95)
  },
  sit: (s, k, a) => {
    s.turn = looks(a.t, 2.1, (n) => (n % 3 ? (dice(n) - 0.5) * 1.7 - a.look.x * 0.3 : a.you * 0.85), 0.09); s.nod = a.look.y * 0.2
    if (a.board) {
      // It would like to get off now. One foot at a time, and the last one always sticks again.
      const { turn, nod } = s
      flat(s); Object.assign(s, { board: a.board, turn, nod })
      const leg = (['fr', 'hl', 'fl', 'hr'] as const)[floor(k / 1.5) % 4]
      const pull = part(0.2, 0.8, k % 1.5) * (1 - part(0.95, 1.05, k % 1.5))
      s[`${leg}y`] += pull * 0.1; s.lean = (leg[1] === 'r' ? -1 : 1) * pull * 0.1; s.high += pull * 0.02
    } else { s.wag = 0.95 + sin(a.t * 1.4) * 0.08; s.fly += sin(a.t * 1.8) * 0.012; s.fry -= sin(a.t * 1.8) * 0.012; s.high += sin(a.t * 2) * 0.004 }
    lick(s, k % 6.2 > 3 && k % 6.2 < 3.8)
  },
  // Pulls the tail in close and turns the sun off.
  sleep: (s, k, a) => {
    const down = { ...s }
    flat(down); Object.assign(down, { board: a.board, high: 0.125, wag: away(a) * -1.25, tail: 0, curl: 0.03, nod: -0.05, neck: -0.25 }); hands(down, 0.18, 0.03, -0.2); feet(down, 0.19, 0.17, 0.03)
    toward(s, down, part(0.1, 0.8, k)); s.high += sin(a.t * 1.4) * 0.006; s.shut = k > 1 ? 1 : 0; s.turn = a.you * 0.25 * (1 - part(0.4, 1.2, k))
  },
}

// ---- Nonno, the small dino: has seen better winters.

export const DINO_STAND: Stand = { ...STAND, high: 0.3, back: 0, pitch: 0, mouth: 0, tail: -0.32, curl: 0.25, link: 0.17, side: 0, flx: -0.085, fly: 0.32, flz: -0.18, frx: 0.085, fry: 0.32, frz: -0.18, hlx: -0.13, hlz: -0.02, hrx: 0.13, hrz: -0.02 }
/** Down to the tip of the nose, over the top of the glasses. */
const peer = (s: Stand, k: number) => { s.nod -= 0.3 * k; s.neck -= 0.12 * k; s.pitch -= 0.08 * k }

export const DINO_MOVES: Moves = {
  // Heavy feet, tiny steps, tail straight out behind.
  run: (s, _k, a) => {
    const { fast, much, rock } = strut(s, a, 0.85)
    s.high += abs(sin(rock)) * 0.022 * much - 0.01; s.pitch = -0.2 * fast; s.lean = sin(rock) * 0.12 * much; s.tilt = -sin(rock) * 0.08 * much
    s.tail = -0.32 + fast * 0.4; s.curl = 0.25 - fast * 0.15; s.wag = -sin(rock) * 0.35 * much; s.nod = 0.1 * fast; s.mouth = 0.6 * fast
    s.fly += sin(rock * 2) * 0.02 * much; s.fry -= sin(rock * 2) * 0.02 * much; s.turn = within(a.you, 0.5) * 0.6; s.shut = blink(a.t)
  },
  ask: (s, k, a) => {
    const c = k % 5
    s.turn = a.you * 0.85; peer(s, part(0.5, 1, c) * (1 - part(2.4, 2.8, c)))
    // Yes. He remembers you. You were a fern.
    s.nod += (hill(3, 3.3, c) + hill(3.4, 3.7, c)) * -0.2; s.shut = c > 2.95 && c < 3.8 ? 1 : 0; s.wag = sin(a.t * 1.2) * 0.12
  },
  // Leans back on the tail like on a garden chair.
  ride: (s, k, a) => {
    const fast = min(1, a.speed / 14)
    s.board = part(0.05, 0.3, k); s.y = hill(0, 0.36, k) * 0.16
    s.high = 0.28 - abs(a.carve) * 0.012; s.pitch = 0.2; s.back = 0.04; s.neck = 0.04; feet(s, 0.15, -0.1)
    s.lean = -a.carve * 0.26; s.boardRoll = -a.carve * 0.2; s.tilt = a.carve * 0.12
    s.tail = -0.3; s.curl = 0.3 + sin(a.t * 6) * 0.03 * fast; s.wag = a.carve * 0.4 + sin(a.t * 2) * 0.06
    // Short arms, big gestures.
    Object.assign(s, { flx: -0.19, frx: 0.19, fly: 0.38 + a.carve * 0.03 + sin(a.t * 5) * 0.01, fry: 0.38 - a.carve * 0.03 - sin(a.t * 5) * 0.01, flz: -0.12, frz: -0.12 })
    const n = floor(a.t / 4.2)
    const look = min(1, hill(0.4, 2.6, a.t % 4.2) * 2)
    if (dice(n) > 0.6) s.turn = a.you * 0.8 * look
    else if (dice(n) > 0.3) peer(s, look * 0.8)
    s.shut = blink(a.t)
  },
  jump: (s, k, a) => {
    DINO_MOVES.ride(s, 1, { ...a, carve: 0, t: 0.2 })
    const up = part(0, 0.15, k)
    const over = part(0.35, 0.95, k)
    Object.assign(s, { turn: 0, nod: up * 0.15 * (1 - over), neck: 0.04, shut: 0 })
    s.boardTip = up * (0.16 - over * 0.25); s.high += up * 0.03; s.pitch = 0.2 - up * 0.2; s.tail = -0.3 + up * (0.75 - over * 0.4); s.mouth = up * 1.2
    s.fly += up * 0.05; s.fry += up * 0.05; s.hly += up * 0.03; s.hry += up * 0.03; s.fly += sin(k * 30) * 0.025 * up; s.fry -= sin(k * 30) * 0.025 * up
  },
  // The tail is a third leg, and right now it is the only good one.
  slide: (s, k, a) => {
    DINO_MOVES.ride(s, 1, { ...a, carve: 0, t: 0.2 })
    const on = part(0, 0.22, k)
    const sway = sin(a.t * 4.3)
    Object.assign(s, { turn: 0, nod: -0.1 * on, neck: 0, shut: 0 }); s.lean = sway * 0.16 * on; s.boardRoll = -sway * 0.04 * on; s.tilt = -sway * 0.14 * on; s.wag = -sway * 0.6 * on; s.tail = -0.3 + on * 0.3
    s.fly += sway * 0.03 * on; s.fry -= sway * 0.03 * on; s.mouth = 0.5 * on
  },
  // Looks at you over the glasses. Shakes its head. In its day people stayed up.
  call: (s, k, a) => {
    const c = k % 3.8
    const see = part(0.2, 0.7, c) * (1 - part(3, 3.4, c))
    peer(s, see); s.turn = a.you * 0.85 + sin(k * 8) * 0.22 * hill(1.1, 2.4, c); s.shut = hill(1.1, 2.4, c) > 0.3 ? 1 : blink(a.t)
    s.mouth = hill(2.4, 2.9, c) * 0.9; s.voice = s.mouth > 0.4 ? 0.8 : 0
  },
  sit: (s, k, a) => {
    s.board = a.board
    s.turn = looks(a.t, 3.4, (n) => (n % 2 ? a.you * 0.8 : (dice(n) - 0.5) * 1.5 - a.look.x * 0.3), 0.5); s.nod = a.look.y * 0.2; s.high += sin(a.t * 1.7) * 0.005; s.wag = sin(a.t * 0.9) * 0.2; s.shut = blink(a.t)
    // Reads something far away. It's the wrong pair.
    const c = k % 9
    const read = part(2.5, 3, c) * (1 - part(4.6, 5, c))
    peer(s, read * 0.6); s.nod += part(3.4, 3.8, c) * (1 - part(4.6, 5, c)) * 0.55
    // Then a very small nap.
    const nap = part(6, 7.4, c) * (1 - part(7.9, 8, c))
    s.nod -= nap * 0.35; s.turn *= 1 - nap; if (nap > 0.5) s.shut = 1
  },
  // Down on one side, like the good old days.
  sleep: (s, k, a) => {
    s.board = a.board
    const side = away(a)
    s.nod = -0.35 * part(0, 0.7, k) * (1 - part(1, 1.5, k)); s.shut = k > 0.4 ? 1 : 0
    const over = part(0.8, 1.5, k) ** 2
    s.roll = side * over * PI * 0.47; s.y = -0.085 * over; s.boardY = s.y; s.high += sin(a.t * 1.3) * 0.007
    toward(s, { ...s, flx: -0.07, frx: 0.07, fly: 0.3, fry: 0.3, hly: 0.05, hry: 0.05, hlz: -0.08, hrz: -0.08, tail: -0.1, wag: -side * 0.35, nod: -0.12, tilt: -side * 0.08 }, over)
    s.hry += abs(sin(a.t * 16)) * 0.025 * hill(0, 0.7, (a.t + 2) % 6) * over; s.mouth = max(0, sin(a.t * 1.3)) * 0.3 * over
  },
}
