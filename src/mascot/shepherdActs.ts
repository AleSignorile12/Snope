import { away, dice, DOG_MOVES, hill, part, seated, toward, type Around, type Moves } from './acts'
import { STAND, type Stand } from './joints'
import { SHEPHERD_LINK } from './shepherd'

const { sin, cos, PI, min, floor, sign } = Math

/** How a shepherd stands: the back falls away a little, the tail hangs like a sabre, both ears up. */
export const SHEPHERD_STAND: Stand = { ...STAND, mouth: 0.2, side: 0.28, link: SHEPHERD_LINK, tail: -0.95, curl: 0.34, high: 0.312, pitch: 0.12, bend: -0.06, hlz: 0.27, hrz: 0.27 }

/** Both ears back by the same. */
const ears = (s: Stand, back: number) => { s.up = back; s.fold = back * 1.28 }
const blink = (t: number) => (t % 4.3 < 0.13 ? 1 : 0)
/** Each ear turns to its own noise, one at a time. */
const listen = (s: Stand, t: number) => { s.up = hill(0.4, 0.75, t % 4.1) * 0.5; s.fold = hill(2.2, 2.6, t % 5.3) * 0.6 }
const upright = (s: Stand, a: Around) => { seated(s); Object.assign(s, { high: 0.272, pitch: 1.06, bend: -0.62, neck: 0.16, tail: 0.02, curl: 0.05, wag: away(a) * 0.9 }) }

/** Works all day, and today the flock is you. Whatever the other dog does, only calmer, and with an eye on everybody. */
export const SHEPHERD_MOVES: Moves = {
  // The long, flat trot of the breed: nothing bobs, the head goes in front.
  run: (s, k, a) => {
    DOG_MOVES.run(s, k, a)
    const fast = part(1.8, 4.5, a.speed)
    const rock = a.stride * PI * 2
    s.pitch += 0.05; s.neck -= 0.14; ears(s, 0.3 * fast)
    s.tail = -0.8 + 0.5 * fast + sin(rock + 1.5) * 0.07; s.wag = sin(rock * 0.5) * 0.16
    s.mouth = 0.3 + 0.4 * fast; s.shut = blink(a.t)
  },
  // Doesn't beg. Looks at you, looks down the mountain with one paw up, looks at you again. In the end sits down and goes on looking.
  ask: (s, k, a) => {
    const beat = k % 4.6
    const point = part(1.5, 1.85, beat) * (1 - part(3, 3.3, beat))
    const back = part(3.2, 3.5, beat)
    s.turn = a.you * 0.85 * (1 - point) * part(0, 0.4, k) - sign(a.you) * 0.3 * point
    s.neck = 0.12 - point * 0.2; s.pitch += point * 0.03
    s.fry += point * 0.12; s.frz += point * 0.03; s.high += point * 0.004
    s.tail = -0.7 + point * 0.75; s.curl = 0.3 - point * 0.15; s.wag = sin(a.t * 5.5) * 0.42 * (1 - point)
    s.tilt = 0.34 * back * (1 - part(4.2, 4.6, beat)) * (floor(k / 4.6) % 2 ? -1 : 1)
    s.mouth = 0.45 * (1 - point); s.shut = point ? 0 : blink(a.t)
    ears(s, 0)
    const patient = part(10.8, 11.5, k)
    if (patient) { const to = { ...SHEPHERD_STAND }; upright(to, a); toward(s, { ...to, turn: a.you * 0.85, wag: to.wag + sin(a.t * 4) * 0.2, shut: s.shut }, patient) }
  },
  // Low and quiet, and every few seconds a look round: is everybody still here?
  ride: (s, k, a) => {
    DOG_MOVES.ride(s, k, a)
    const fast = min(1, a.speed / 14)
    const n = floor(a.t / 3.4)
    const count = hill(0.4, 1.8, a.t % 3.4) > 0.3 && dice(n) > 0.3 ? 1 : 0
    s.turn = count * a.you * 0.8 - a.carve * 0.25 * (1 - count)
    s.neck = 0.02 - 0.24 * fast
    ears(s, fast * 0.42 * (1 - count) + sin(a.t * 21) * 0.06 * fast)
    s.tail = -0.12; s.curl = 0.14; s.wag = -a.carve * 0.5 + sin(a.t * 2.6) * 0.12
    s.mouth = 0.45 + sin(a.t * 8) * 0.18; s.shut = blink(a.t)
  },
  jump: (s, k, a) => {
    DOG_MOVES.jump(s, k, a)
    const up = part(0, 0.15, k)
    ears(s, 0.4 * up); s.tail = -0.1 + 0.45 * up - part(0.2, 0.9, k) * 0.35; s.curl = 0.12
  },
  slide: (s, k, a) => {
    DOG_MOVES.slide(s, k, a)
    s.high -= 0.012; s.tail = -0.05; s.curl = 0.1; ears(s, 0.12); s.mouth = 0
  },
  // One deep bark that lifts the whole front, then a look up the hill for somebody responsible, and back to you.
  call: (s, k, a) => {
    const beat = k % 3.3
    const bark = hill(0.35, 0.75, beat)
    const help = part(1.6, 1.95, beat) * (1 - part(2.6, 2.95, beat))
    s.high += bark * 0.02; s.pitch += bark * 0.17 - 0.06; s.back += bark * 0.03
    s.fly += bark * 0.05; s.fry += bark * 0.05
    s.turn = a.you * 0.9 * (1 - help) - sign(a.you) * 0.5 * help; s.nod = bark * 0.26; s.neck = 0.06 + bark * 0.16
    s.mouth = 0.08 + bark * 1.4; s.voice = bark > 0.25 ? 1.25 : 0
    ears(s, bark * 0.35); s.tail = -0.45 + bark * 0.3; s.wag = sin(a.t * 6) * 0.2; s.shut = blink(a.t)
  },
  // Straight up, watching: the left, the right, you. Everyone is there. Then a yawn.
  sit: (s, k, a) => {
    upright(s, a)
    s.board = a.board
    const n = floor(a.t / 2.6)
    const eye = (i: number) => { const d = dice(i); return i % 3 === 0 ? a.you * 0.9 : (i % 3 === 1 ? 0.75 : -0.75) * (0.5 + d * 0.5) - a.look.x * 0.3 }
    const now = part(0, 0.5, a.t % 2.6)
    s.turn = eye(n - 1) + (eye(n) - eye(n - 1)) * now
    s.nod = a.look.y * 0.25; s.high += sin(a.t * 2.1) * 0.004
    s.wag += n % 3 === 0 ? sin(a.t * 5) * 0.22 : 0
    s.mouth = 0.3 + sin(a.t * 5.5) * 0.12; s.shut = blink(a.t)
    listen(s, a.t)
    const yawn = part(9.4, 10, k) * (1 - part(10.9, 11.3, k))
    if (yawn) { s.mouth = 0.3 + yawn * 1.4; s.nod += yawn * 0.35; s.turn *= 1 - yawn; ears(s, yawn * 0.35); if (yawn > 0.35) s.shut = 1 }
  },
  // Down with the chin on one paw. When all is quiet for long enough: over onto the back, all four in the air. Off duty.
  sleep: (s, k, a) => {
    const side = away(a)
    upright(s, a)
    s.board = a.board
    const breath = sin(a.t * 1.5) * 0.006
    toward(s, { ...s, high: 0.138 + breath, back: 0.02, pitch: 0.03, bend: 0.04, neck: -1.02, nod: 0.02, tilt: side * 0.12, turn: a.you * 0.3, mouth: 0, tail: -0.04, curl: 0, wag: side * 0.9,
      flx: -0.08, flz: -0.33, frx: 0.09, frz: -0.36, hlx: -0.17, hlz: 0.1, hrx: 0.17, hrz: 0.1 }, part(0, 1.1, k))
    ears(s, 0.25)
    s.up -= hill(0, 0.25, (a.t + 1) % 4.7) * 0.25
    s.shut = k > 1.6 ? 1 : 0
    const over = part(5, 6.3, k)
    if (!over) return
    const twitch = hill(0, 0.7, (a.t + 2) % 6.1) * sin(a.t * 27) * 0.025
    // Paws let go first, then hang from above, bent at the wrist.
    toward(s, { ...s, neck: -0.86, turn: side * 0.5, tilt: side * 0.25, bend: 0.12, tail: 0.05, wag: side * 0.35, mouth: 0.35,
      flx: -0.075, fly: -0.05 + twitch, flz: -0.21, frx: 0.085, fry: -0.075, frz: -0.17, hlx: -0.17, hly: -0.08, hlz: 0.2, hrx: 0.18, hry: -0.055 - twitch, hrz: 0.24 }, part(5, 5.9, k))
    ears(s, 0.9)
    s.roll = side * over * PI * 0.94
    // The back stays on the snow all the way round, and the board where it was.
    s.y = -0.142 + 0.142 * cos(s.roll); s.boardY = s.y
  },
}
