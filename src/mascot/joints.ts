import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import type { P3 } from '../rider/cloth'
import { BONE, JOINTS, LINK, type Joint } from './dog'

/** One way of being, for anything on four legs, in numbers. Metres and radians; he looks towards minus z and stands on y = 0. */
export const STAND = {
  /** All of him: where, and turned round his middle. tip: nose up. */
  x: 0, y: 0, z: 0, yaw: 0, tip: 0, roll: 0,
  /** The chest: how high, how far back, nose up, leaning to one side; and the hips, bent against it. */
  high: 0.31, back: 0.06, pitch: 0.06, lean: 0, bend: 0,
  /** The head keeps level by itself. neck: up or down on the body; nod, turn and tilt are the head's own. */
  neck: 0, nod: 0, turn: 0, tilt: 0, mouth: 0.5, shut: 0,
  /** How loud: 0 says nothing. */
  voice: 0,
  /** Ears, right and left: 0 as they grew, 1 blown flat back. side: how far the left one tips over with it, plus is outwards. */
  up: 0, fold: 0, side: -0.5,
  /** Tail: how steeply it rises, which way it swings, and how much more every piece of it does. */
  tail: 0.75, wag: 0, curl: 0.25, link: LINK,
  /** The four paws: front left and right, back left and right. */
  flx: -0.12, fly: 0.032, flz: -0.13, frx: 0.12, fry: 0.032, frz: -0.13,
  hlx: -0.13, hly: 0.032, hlz: 0.24, hrx: 0.13, hry: 0.032, hrz: 0.24,
  /** The board under him: 0 not there; boardY: how far below him it stays. */
  board: 0, boardY: 0, boardTip: 0, boardRoll: 0,
  /** Turned on the board, which stays where it points: minus is left side first. */
  stance: 0,
}
export type Stand = typeof STAND
const KEYS = Object.keys(STAND) as (keyof Stand)[]
export const mix = (a: Stand, b: Stand, k: number) => Object.fromEntries(KEYS.map((n) => [n, a[n] + (b[n] - a[n]) * k])) as Stand

/** Where the joints grow on somebody, each from the one before it: Chicco's own. Right sides only, the left is the same. */
export const FRAME = {
  hips: [0, 0, 0.08] as P3, neck: [0, 0.11, -0.2] as P3, head: [0, 0.155, -0.11] as P3, ear: [0.09, 0.07, 0.01] as P3, tail: [0, 0.05, 0.15] as P3,
  arm: [0.095, -0.03, -0.15] as P3, thigh: [0.095, -0.02, 0.07] as P3,
  /** How long half a front leg is, and half a back one. */
  fore: BONE, hind: BONE,
  /** How the neck is set on, and how far it follows when the body leans. Below 0 it goes the other way. */
  tilt: -0.42, sway: 0.5,
  /** How far ears that lift also open to the sides. */
  open: 1,
  /** The neck is a pole that carries the head, not a collar. */
  pole: false,
  /** Where the end of a scarf hangs on the neck. It takes the last piece of the tail: curl is how far it lifts, from -1.3 hanging to 0 flying. */
  scarf: null as P3 | null,
}
export type Frame = typeof FRAME

const v = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
const ONE = v(1, 1, 1)
/** Turned to the side first, then up, then over. */
const turned = (x: number, y = 0, z = 0) => new Quaternion().setFromEuler(new Euler(x, y, z, 'YXZ'))
const put = (at: Vector3, turn = new Quaternion(), size = ONE) => new Matrix4().compose(at, turn, size)
const HANG = v(0, -1, 0)
/** A bone hanging from a to c, stretched to reach. */
const reach = (a: Vector3, c: Vector3) => {
  const way = c.clone().sub(a)
  const long = Math.max(1e-4, way.length())
  return put(a, new Quaternion().setFromUnitVectors(HANG, way.divideScalar(long)), v(1, long / BONE, 1))
}
/** How high the deck is. */
const DECK = 0.05
/** What he turns round when all of him turns. */
const MIDDLE = 0.28
const SMALL = 1e-3

/** Where every joint is for a stand. Knees and elbows find their own place between body and paw. */
export function place(s: Stand, f: Frame = FRAME): Matrix4[] {
  const at = {} as Record<Joint, Matrix4>
  const chest = put(v(0, s.high, s.back), turned(s.pitch, 0, s.lean))
  const hips = chest.clone().multiply(put(v(...f.hips), turned(s.bend)))
  at.chest = chest
  at.hips = hips

  const neck = v(...f.neck).applyMatrix4(chest)
  const pole = turned(s.neck, s.turn * 0.4, s.lean * f.sway)
  at.ruff = put(neck, f.pole ? pole : turned(f.tilt + s.neck * 0.45 + s.pitch * 0.25, s.turn * 0.3, s.lean))
  const middle = v(...f.head).applyQuaternion(pole).add(neck)
  const head = put(middle, turned(s.nod, s.turn, s.tilt))
  const on = (x: number, y: number, z: number, turn: Quaternion, size = ONE) => head.clone().multiply(put(v(x, y, z), turn, size))
  at.head = head
  at.jaw = on(0, -0.07, -0.03, turned(-0.42 * s.mouth))
  at.lids = on(0, 0, 0, turned(0), ONE.clone().multiplyScalar(s.shut > 0.5 ? 1 : SMALL))
  at.voice = on(0, -0.05, -0.2, turned(0), ONE.clone().multiplyScalar(Math.max(SMALL, s.voice)))
  const [ex, ey, ez] = f.ear
  at.earUp = on(ex, ey, ez, turned(s.up * 0.9, 0, s.up * -0.35 * f.open))
  at.earFold = on(-ex, ey, ez, turned(s.fold * 0.7, 0, s.fold * s.side * f.open))

  let from = v(...f.tail).applyMatrix4(hips)
  ;(['tail1', 'tail2', 'tail3'] as const).forEach((j, i) => {
    const way = turned(-(s.tail + s.curl * i), s.wag * (0.6 + i * 0.35))
    at[j] = put(from, way)
    from = v(0, 0, s.link).applyQuaternion(way).add(from)
  })
  if (f.scarf) at.tail3 = put(v(...f.scarf).applyMatrix4(at.ruff), turned(-s.curl, s.wag))

  const leg = (top: Vector3, paw: Vector3, knee: number, bone: number, [upper, lower, foot]: [Joint, Joint, Joint]) => {
    const way = paw.clone().sub(top)
    const long = way.length()
    way.divideScalar(Math.max(1e-4, long))
    const out = v(0, 0, knee).addScaledVector(way, -knee * way.z).normalize()
    const bent = top.clone().addScaledVector(way, long / 2).addScaledVector(out, Math.sqrt(Math.max(0, bone * bone - (long * long) / 4)))
    at[upper] = reach(top, bent)
    at[lower] = reach(bent, paw)
    // Lifted, a paw points up.
    at[foot] = put(paw, turned(Math.min(1.3, Math.max(0, paw.y - 0.032) * 3.5)))
  }
  // Elbows point back, knees forward.
  leg(v(-f.arm[0], f.arm[1], f.arm[2]).applyMatrix4(chest), v(s.flx, s.fly, s.flz), 1, f.fore, ['armL', 'foreL', 'pawFL'])
  leg(v(...f.arm).applyMatrix4(chest), v(s.frx, s.fry, s.frz), 1, f.fore, ['armR', 'foreR', 'pawFR'])
  leg(v(-f.thigh[0], f.thigh[1], f.thigh[2]).applyMatrix4(hips), v(s.hlx, s.hly, s.hlz), -1, f.hind, ['thighL', 'shinL', 'pawHL'])
  leg(v(...f.thigh).applyMatrix4(hips), v(s.hrx, s.hry, s.hrz), -1, f.hind, ['thighR', 'shinR', 'pawHR'])

  const deck = DECK * s.board
  const all = put(v(s.x, s.y + deck + MIDDLE, s.z), turned(s.tip, s.yaw + s.stance, s.roll)).multiply(put(v(0, -MIDDLE, 0)))
  for (const m of Object.values(at)) m.premultiply(all)
  // The board stays flat when he goes head over heels.
  at.board = put(v(s.x, s.y - s.boardY, s.z), turned(s.boardTip, s.yaw, s.boardRoll), ONE.clone().multiplyScalar(Math.max(SMALL, s.board)))
  return JOINTS.map((j) => at[j])
}
