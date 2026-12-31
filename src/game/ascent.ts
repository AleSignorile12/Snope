import { NO_TRACK, type Berth, type Pose } from '../rider/pose'
import type { PlaceId } from '../look/places'
import { mountain, pathX } from '../world/terrain'
import { groundAt } from '../world/props'
import { BENCH } from '../world/cablecar'
import { SEATED as BENCHED } from '../rider/stances/bench'
import { BELOW, LOW } from '../world/chase'
import type { WaysShown } from '../world/ways'
import { coming, flying, hanging, lifting, PALS, PICKUP, type HeliShown } from './rescue'

/** The helicopter only comes for those nobody can find. */
export type Way = 'cabin' | 'cannon' | 'heli'
type Phase = 'offer' | Way | 'arrive' | 'off'

/** Beside the rider and a little ahead, close enough to fit an upright phone. */
const [ASIDE, AHEAD] = [2.2, 6]
/** The cannon is wider, so it stands a little further off. */
const [CANNON_ASIDE, CANNON_AHEAD] = [2.5, 8.4]
/** Seconds: getting up, the hop, and how long each way up is watched before the picture is wiped. */
const [STAND, HOP, SEATED, LIFT, FUSE, FLY] = [0.55, 0.8, 1.2, 9, 1.3, 2.6]
/** In the cannon: a last look over the edge, then the picture turns to the summit, and this much later the fuse is lit. */
const [PEEK, LIT] = [1.5, 2.2]
/** Under the helicopter: how long you watch it lift you, and how long the flight home is. */
const [HAUL, HOME] = [2, 5.6]
/** Snow starts to slide over the picture this long before it turns round or changes, and has just covered it by then. */
const COVER = 0.46
export const COVERED = 0.45
const FLOOR = 0.3
/** Where the feet are when sitting on the bench on the left, from the middle of the floor. */
const FEET = { x: BENCHED.out * Math.sin(-BENCHED.yaw) - BENCH.x + 0.06, z: 0.1 - BENCHED.out * Math.cos(BENCHED.yaw) }
/** From the cabin's floor up to the cable. It swings from there. */
export const HANG = 5.6
/** The cannon points at the summit: how far it leans from upright, where it turns, and how long and wide it is from there.
    The mouth is wider than the longest skis reach (1.7 m). */
export const BARREL = { tilt: 0.84, pivot: 1.45, long: 2.3, mouth: 1.78 }
const AXIS = { y: Math.cos(BARREL.tilt), z: Math.sin(BARREL.tilt) }
/** How far down the barrel the rider sinks, how far they fly the way it points before they bend towards the summit,
    and how far off they are lost from sight. */
const [DEEP, STRAIGHT, GONE] = [2.6, 34, 105]
/** Where the summit stands in the picture, seen from behind the cannon: metres to the left and up, for each metre ahead.
    Goes with CROWN in stage.ts. */
const SUMMIT: Record<PlaceId, [left: number, up: number]> = { alps: [-0.088, 0.487], japan: [-0.068, 0.457], patagonia: [-0.072, 0.466], norway: [-0.071, 0.512] }
/** The cabin comes in along its cable: from this far away in the village, and from this far down the hill at the top. */
const [FAR, FROM] = [46, 36]
const ARRIVE = 3.8

/** Pets go first: when each of them hops, and for how long. */
const [EAGER, AFTER, LEAP] = [0.12, 0.26, 0.75]
/** In the cabin one sits on the bench opposite, the other on the floor at the front. Metres from the middle of the floor, seen from the open end. */
const PLACES = [{ x: BENCH.x - 0.04, y: BENCH.y, z: -0.3, yaw: 0.2 }, { x: 0.3, y: FLOOR, z: -0.72, yaw: 0 }]
/** In the cannon they are on either side of you, and leave it this many seconds after you. */
const [BESIDE, LATE] = [1.05, 0.16]
/** Down in the barrel they sit this much closer to you. */
const TUCK = 0.11

const part = (v: number) => Math.max(0, Math.min(1, v))
const smooth = (k: number) => k * k * (3 - 2 * k)
const mix = (a: number, b: number, k: number) => a + (b - a) * k

/** The end of a ride and the way back up: what is offered at the bottom, and the shots that follow. Knows nothing about drawing. */
export class Ascent {
  phase: Phase = 'offer'
  private t = 0
  private clock = 0
  /** On the way up: the picture has turned round, from the valley to the summit. */
  private turned = false
  private covered = false
  private cabin: { x: number; y: number; z: number }
  private cannon: { x: number; y: number; z: number }
  private pickup: { x: number; y: number; z: number; over: number }

  /** lost: so far out that there is no lift and no cannon, only mountain rescue. */
  constructor(private from: { x: number; y: number; z: number }, readonly lost = false) {
    const { x, z } = from
    const put = (aside: number, ahead: number) => ({ x: x + aside, y: groundAt(x + aside, z - ahead), z: z - ahead })
    this.cabin = put(-ASIDE, AHEAD)
    this.cannon = put(CANNON_ASIDE, CANNON_AHEAD)
    const pickup = put(PICKUP.aside, PICKUP.ahead)
    this.pickup = { ...pickup, over: Math.max(0, Math.min(5, from.y - pickup.y - 1.5)) }
  }

  /** The rider is on the way, not riding. */
  get busy() {
    return this.phase === 'cabin' || this.phase === 'cannon' || this.phase === 'heli' || this.phase === 'arrive'
  }
  /** How freely you can look around: all the way up, but facing forwards again before the ride goes on. */
  private get free() {
    // Out there the camera would turn towards the runs, away from the helicopter.
    if (this.lost) return 1
    return this.phase === 'arrive' ? 1 - smooth(part((this.t - ARRIVE + 0.7) / 0.6)) : smooth(part((this.t - 0.2) / 0.8))
  }

  /** Out there the view is straight down the mountain, at the helicopter. It starts there while the snow still hides the picture, not from the way you were going. */
  get view(): Partial<Pose> {
    return this.lost && this.phase === 'offer' ? { free: 1, fresh: this.clock < 0.15 } : {}
  }

  go(phase: Way | 'arrive') {
    this.phase = phase
    this.t = 0
    this.turned = this.covered = false
    if (phase === 'arrive') this.cabin = { x: pathX(0), y: groundAt(pathX(0), 0), z: 0 }
  }

  /** cover: hide the picture, it is about to change. turn: in the cabin or the cannon, time to look up the mountain. leave: time to change the picture. hop: at the top, over to the ride. end: nothing left to show. */
  step(dt: number): 'cover' | 'turn' | 'leave' | 'hop' | 'end' | null {
    this.t += dt
    this.clock += dt
    const { t, phase } = this
    const turn = STAND + HOP + (phase === 'cabin' ? SEATED : phase === 'heli' ? HAUL : PEEK)
    const leave = phase === 'cabin' ? turn + LIFT : phase === 'heli' ? turn + HOME : STAND + HOP + LIT + FUSE + FLY
    if (phase === 'cabin' || phase === 'cannon' || phase === 'heli') {
      const next = this.turned ? leave : turn
      if (!this.covered && t > next - COVER) {
        this.covered = true
        return 'cover'
      }
      if (t > next) {
        if (this.turned) return 'leave'
        this.turned = true
        this.covered = false
        return 'turn'
      }
    }
    if (phase === 'arrive' && t > ARRIVE) {
      this.phase = 'off'
      this.t = 0
      return 'hop'
    }
    return phase === 'off' && t > 1.6 ? 'end' : null
  }

  /** Where the cabin is now: in along the cable, up the hill with someone in it, in at the top, and away. */
  private hanging() {
    const { cabin: c, t, phase } = this
    const sway = Math.sin(this.clock * 1.7) * 0.025
    if (phase === 'offer') {
      // Straight down its cable, from above the roofs.
      const d = FAR * (1 - part(t / 1.7)) ** 3
      const z = c.z - d
      return { ...c, z, y: Math.max(c.y, groundAt(c.x, z)) + 0.55 * d * d / (d + 10), sway }
    }
    if (phase === 'off') return { ...c, y: c.y + 14 * t * t, sway }
    if (phase === 'arrive') {
      const k = 1 - (1 - part(t / (ARRIVE - 0.4))) ** 2
      const z = c.z - FROM * (1 - k)
      return { ...c, z, y: groundAt(c.x, z) + 3 * (1 - smooth(k)), sway: sway * 2 }
    }
    if (phase === 'cannon') return { ...c, sway }
    const s = Math.max(0, t - STAND - HOP - SEATED)
    // Gathers speed, then keeps it.
    const z = c.z + (s < 3 ? 1.5 * s * s : 13.5 + 9 * (s - 3))
    // A cable is straight, and so is the way up: the cabin never slides sideways. Room for it: CABLE in station.ts.
    return { ...c, z, y: Math.max(c.y, groundAt(c.x, z)) + 17 * smooth(part(s / 7)), sway: sway * (1 + part(s)), climb: 0.36 * smooth(part(s / 2.5)), turned: this.turned }
  }

  /** A place in the cabin, swing and all: metres from the middle of its floor. */
  private inside(side: number, back: number) {
    const { x, y, z, sway, turned = false }: NonNullable<WaysShown['cabin']> = this.hanging()
    // The cabin turns round with the picture, and the benches with it.
    const way = turned ? -1 : 1
    return { x: x + Math.sin(sway) * HANG + side * way, y: y + HANG * (1 - Math.cos(sway)) + side * way * Math.sin(sway), z: z + back * way }
  }
  /** near: 0 the middle, 1 in front of the bench. */
  private seat(near = 1) { return this.inside(FEET.x * near, FEET.z * near) }

  /** Where the helicopter is now. */
  private heli(): HeliShown {
    const { t, phase, pickup } = this
    if (phase !== 'heli') return coming(t, pickup)
    const on = STAND + HOP
    return this.turned ? flying(t - on - HAUL, pickup, (z) => groundAt(pickup.x, z)) : lifting(t, on, pickup)
  }

  private get mouth() {
    const { x, y, z } = this.cannon
    return { x, y: y + BARREL.pivot + AXIS.y * BARREL.long, z: z + AXIS.z * BARREL.long }
  }
  /** Where the picture of the shot is held. */
  private get still() { const { x, y, z } = this.cannon; return { x, y: y + 0.9, z: z - 4.2 } }

  /** One bend: out of the barrel the way it points, and onto the summit, slower and slower. s: seconds since the shot. */
  private flight(s: number) {
    const { mouth: m, still } = this
    const at = { x: m.x, y: m.y - AXIS.y * DEEP, z: m.z - AXIS.z * DEEP }
    const u = 1 - (1 - part(s / FLY)) ** 1.6
    const [left, up] = SUMMIT[mountain.place].map((n) => n * (GONE + BELOW))
    const [a, b] = [2 * u * (1 - u) * STRAIGHT, u * u]
    const [y, z] = [at.y + AXIS.y * a, at.z + AXIS.z * a]
    return { x: at.x + left * b, y: y + (still.y + LOW + up - at.y) * b, z: z + (still.z + GONE - at.z) * b, flip: Math.PI * 4 * smooth(part((s - 0.3) / 2)) }
  }

  /** On a line of their own, one on each side of you. */
  private towed(): Berth[] {
    const { t, turned } = this
    const h = this.heli()
    return PALS.map((p, i) => ({ ...hanging(h, p.x, p.y), way: part((t - STAND - 0.1 - i * 0.18) / LEAP), high: 1, heading: (turned ? Math.PI : 0) + Math.sin(t * 1.3 + i * 2) * 0.3, tip: 0.1 * Math.sin(t * 2.3 + i), fly: true }))
  }

  /** Where your pets are on the way up. */
  private aboard(): Berth[] {
    if (this.phase === 'heli') return this.towed()
    const { t, phase } = this
    const turned = this.turned && phase !== 'arrive'
    return PLACES.map((p, i) => {
      const way = phase === 'arrive' ? 1 : part((t - EAGER - i * AFTER) / LEAP)
      if (phase !== 'cannon') {
        const at = this.inside(p.x, p.z)
        return { ...at, y: at.y + p.y, way, high: 0.9, heading: p.yaw + (turned ? Math.PI : 0), tip: 0, fly: false }
      }
      const side = (i ? -BESIDE : BESIDE) * (turned ? -1 : 1)
      const { mouth: m } = this
      const s = t - STAND - HOP - LIT - FUSE - LATE * (i + 1)
      if (s > 0) {
        const { x, y, z, flip } = this.flight(s)
        return { x: x + side * mix(TUCK, 1, part(s * 5)), y, z, way, high: 0, heading: Math.PI, tip: Math.PI / 2 - BARREL.tilt + flip, fly: true }
      }
      // Down into the barrel, and a look over the edge a moment before and after yours.
      const after = t - EAGER - i * AFTER - LEAP
      const peek = t - STAND - HOP - 0.5 - i * 0.2
      const along = -DEEP * smooth(part(after / 0.4)) + (DEEP - 0.12) * Math.sin(Math.PI * part(peek / 0.85)) ** 0.6
      // The barrel is narrower further down.
      return { x: m.x + side * mix(1, TUCK, part(-along / DEEP)), y: m.y + AXIS.y * along, z: m.z + AXIS.z * along, way, high: 1.9, heading: turned ? Math.PI : 0, tip: turned ? 0 : 0.35 * smooth(way), fly: false }
    })
  }

  get shown(): WaysShown {
    const { phase, t } = this
    if (phase === 'arrive' || phase === 'off') return { cabin: this.hanging(), cannon: null, boom: null }
    if (this.lost) return { cabin: null, cannon: null, boom: null, heli: this.heli() }
    const c = this.cannon
    const lit = phase === 'cannon' ? t - STAND - HOP - LIT : -1
    const boom = lit > FUSE ? lit - FUSE : null
    // Shivers before it goes off, and kicks back when it does.
    const swell = boom !== null ? 0.26 * Math.exp(-7 * boom) * Math.cos(boom * 22) : lit > 0 ? Math.sin(t * 60) * 0.03 * part(lit) - 0.16 * smooth(part(lit / FUSE)) : 0
    const up = phase === 'offer' ? smooth(part((t - 0.25) / 0.8)) : 1
    return { cabin: this.hanging(), cannon: { ...c, y: c.y - 5 * (1 - up), swell }, boom }
  }

  pose(): Pose {
    const { from, t, phase } = this
    const base: Pose = {
      x: from.x, y: from.y, z: from.z, speed: 0, heading: 0, pitch: 0, carve: 0, brake: 0, crouch: 0, grab: 0, sit: 0, spin: 0, flip: 0,
      air: false, lift: 0, curl: 0, land: 0, take: {}, free: this.free, trailX: () => NO_TRACK,
      ...(this.busy ? { aboard: this.aboard() } : {}),
      ...this.view,
    }
    if (phase === 'offer' || phase === 'off') return { ...base, sit: 1 }
    if (phase === 'arrive') {
      // Up from the bench and to the middle, to hop out.
      const sit = 1 - smooth(part((t - ARRIVE + 0.75) / 0.6))
      const { x, y, z } = this.seat(sit)
      return { ...base, x, y: y + FLOOR, z, seen: { ...this.seat(0), y: y + FLOOR }, bench: true, sit, crouch: 0.7 * part((t - ARRIVE + 0.2) / 0.2) }
    }
    const { mouth } = this
    const line = phase === 'heli' ? hanging(this.heli()) : null
    const inside = phase === 'cabin' ? this.seat() : line ?? mouth
    const high = inside.y + (phase === 'cabin' ? FLOOR : 0)
    const k = part((t - STAND) / HOP)
    const after = t - STAND - HOP
    const { tilt } = BARREL
    const hop = mix(from.y, high, k) + 4 * k * (1 - k) * (phase === 'cabin' ? 0.75 : line ? 0.9 : 1.9)
    // The picture stays with the middle of the cabin, so it doesn't slide when they sit down or get up.
    const middle = this.seat(0)
    if (after < 0) return {
      ...base, x: mix(from.x, inside.x, k), z: mix(from.z, inside.z, k), y: hop,
      ...(phase === 'cabin' ? { seen: { x: mix(from.x, middle.x, k), z: mix(from.z, middle.z, k), y: hop } } : line ? { seen: from } : {}),
      sit: 1 - smooth(part(t / (STAND - 0.1))), crouch: k ? 0 : 0.8 * part((t - STAND + 0.2) / 0.2), air: k > 0, lift: part(k * 6) * part((1 - k) * 6),
      // Leans over in the air, to go in the way the barrel lies.
      pitch: phase === 'cannon' ? -tilt * smooth(part((k - 0.3) / 0.7)) : 0,
    }
    if (line) {
      const { turned } = this
      const h = this.heli()
      // The picture stays where you sat until you are off the ground. On the way home it is low behind it: that shows the rotor from below, the tail against the sky, and the summit.
      const seen = turned ? { x: h.x, y: line.y + 0.5, z: h.z - 5.6 } : from
      const kick = Math.sin(after * 2.6)
      return { ...base, ...line, uphill: turned, heading: (turned ? Math.PI : 0) + kick * 0.16, air: true, lift: 1, crouch: 0.12 + 0.1 * kick, pitch: h.swing * 0.8, seen }
    }
    if (phase === 'cabin') return { ...base, x: inside.x, y: high, z: inside.z, land: part(1 - after * 3), bench: true, sit: smooth(part((after - 0.15) / 0.6)), seen: { ...middle, y: high }, uphill: this.turned, heading: this.turned ? Math.PI : 0 }
    // Metres along the barrel from its mouth. Whatever is further in than the mouth can't be seen.
    const s = after - LIT - FUSE
    const along = s < 0 ? -DEEP * smooth(part(after / 0.45)) + 1.3 * Math.sin(Math.PI * part((after - 0.6) / 0.8)) : -DEEP
    const seen = this.turned ? this.still : mouth
    const at = {
      ...base, x: mouth.x, y: mouth.y + AXIS.y * along, z: mouth.z + AXIS.z * along,
      uphill: this.turned, heading: this.turned ? Math.PI : 0, pitch: this.turned ? tilt : -tilt,
      cut: { y: AXIS.y, z: AXIS.z, at: AXIS.y * mouth.y + AXIS.z * mouth.z },
      // The picture stays with the cannon and watches them go.
      seen,
    }
    if (s < 0) return { ...at, crouch: 0.3, land: part(1 - after * 3) }
    return { ...at, ...this.flight(s), air: true, lift: 1, curl: part((s - 0.35) * 4) * part((2.3 - s) * 3), speed: 8 }
  }
}
