import * as THREE from 'three'
import type { Pose } from './pose'

type V = THREE.Vector3
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const STEP = 1 / 120
/** A gap this long, in seconds, or a leap this far, in metres, is a cut: everything starts at rest. */
const CUT = 0.12
const LEAP = 4

/** What the ride does to anything loose this frame. */
export interface Drive {
  dt: number
  /** Everything starts from rest: a cut, or a still picture. */
  fresh: boolean
  /** The jolt felt by loose things: the opposite of how the rider's speed just changed, in metres a second. */
  jolt: V
  /** The rider's own movement, for the wind. */
  going: V
}

/** Watches the poses go by and works out speeds and jolts. The rest of the rider stays a pure function of the pose. */
export class Motion {
  private t = NaN
  private at = v()
  private going = v()
  private mark = ''
  private tumble = 0

  step(t: number, pose: Pose, hits: readonly number[]): Drive {
    const dt = t - this.t
    const at = v(pose.x, pose.y, pose.z)
    const mark = [pose.x, pose.y, pose.z, pose.carve, pose.brake, pose.crouch, pose.grab, pose.sit, pose.look?.x, pose.spin, pose.flip, pose.tumble, pose.fall].join()
    // The same moment with another pose is a new picture. With the same pose it is a frozen one.
    const fresh = !(dt >= 0 && dt < CUT) || (dt === 0 && mark !== this.mark)
    this.t = t
    this.mark = mark
    const jolt = v()
    if (fresh) this.going.set(-Math.sin(pose.heading), 0, -Math.cos(pose.heading)).multiplyScalar(pose.speed)
    else if (dt > 0) {
      const moved = at.clone().sub(this.at)
      if (moved.length() < LEAP) {
        const going = moved.divideScalar(dt)
        jolt.subVectors(this.going, going).clampLength(0, 7)
        this.going.copy(going)
      }
      const now = pose.tumble ?? 0
      for (const [i, h] of hits.entries()) if (this.tumble <= h && now > h) jolt.add(v(i % 2 ? 1.5 : -1.5, 3, 0.5))
    }
    this.at.copy(at)
    this.tumble = pose.tumble ?? 0
    return { dt: fresh ? 0 : dt, fresh, jolt, going: this.going }
  }
}

/** A weight on a spring: how far something is from where it should be. */
export class Spring {
  off = 0
  private speed = 0
  /** pace: how quickly it swings. calm: 1 comes to rest without swinging past, less bounces. */
  constructor(private pace: number, private calm: number, private most: number) {}

  step({ dt, fresh }: Drive, push: number) {
    if (fresh) this.off = this.speed = 0
    this.speed += push
    for (let left = dt; left > 1e-6; left -= STEP) {
      const h = Math.min(STEP, left)
      this.speed += (-this.pace * this.pace * this.off - 2 * this.calm * this.pace * this.speed) * h
      this.off += this.speed * h
    }
    if (Math.abs(this.off) > this.most) {
      this.off = Math.sign(this.off) * this.most
      this.speed *= 0.3
    }
    return this.off
  }
}

/** A loose hand: chases its place, late and a little too far. Positions are around the rider, not turning with them. */
export class Follower {
  private at = v()
  private speed = v()
  private last = v()

  /** loose: 0 holding a pose, 1 flung about in a crash. Returns how far off its place the hand is. */
  step({ dt, fresh, jolt }: Drive, target: V, loose: number): V {
    if (fresh) {
      this.at.copy(target)
      this.last.copy(target)
      this.speed.set(0, 0, 0)
    }
    const pace = 18 - loose * 8
    const calm = 0.3 - loose * 0.06
    const most = 0.22 + loose * 0.18
    const pull = dt > 0 ? v().subVectors(target, this.last).divideScalar(dt) : v()
    this.speed.addScaledVector(jolt, 0.6)
    for (let left = dt; left > 1e-6; left -= STEP) {
      const h = Math.min(STEP, left)
      this.speed.addScaledVector(v().subVectors(target, this.at), pace * pace * h)
      // Swings with the arm it hangs on, but not all the way.
      this.speed.addScaledVector(v().copy(this.speed).addScaledVector(pull, -0.75), -2 * calm * pace * h)
      this.at.addScaledVector(this.speed, h)
    }
    this.last.copy(target)
    const off = v().subVectors(this.at, target)
    if (off.length() > most) {
      off.setLength(most)
      this.at.copy(target).add(off)
      this.speed.lerp(pull, 0.3)
    }
    return off
  }
}

const LINK = 0.112
/** The scarf: a chain in the wind, tied at the neck. */
export class Chain {
  readonly at: V[]
  /** Which way each link's wide side faces. Carried along from frame to frame, so a link never flips over. */
  readonly wide: V[]
  /** Lies flat across the back instead of on its edge. */
  cape = false
  private speed: V[]
  private wind = v()
  private wave = 0

  constructor(readonly links: number) {
    this.at = Array.from({ length: links + 1 }, () => v())
    this.wide = Array.from({ length: links }, () => v(0, 1, 0))
    this.speed = this.at.map(() => v())
  }

  /** round: balls it can't go through, as [middle, radius]. rear: which way the rider's back faces. floor: height of the snow. */
  step(d: Drive, knot: V, round: [V, number][], rear: V, floor: number) {
    if (d.fresh) {
      this.at.forEach((p, i) => p.copy(knot).add(v(-0.09 * i, 0, 0.05 * i)))
      this.speed.forEach((s) => s.set(0, 0, 0))
      this.wide.forEach((w) => (this.cape ? w.set(1, 0, 0) : w.set(0, 1, 0)))
      this.wind.copy(d.going)
      this.wave = 0
      // Let it find its place in this wind before anyone looks.
      for (let i = 0; i < 70; i++) this.move(STEP, knot, round, rear, floor)
    } else if (d.dt > 0) {
      // Always equal steps: a tiny leftover one would turn every small correction into a kick.
      const from = this.at[0].clone()
      const n = Math.ceil(d.dt / STEP - 0.01)
      for (let k = 1; k <= n; k++) {
        this.wind.lerp(d.going, 1 - Math.exp((-7 * d.dt) / n))
        this.move(d.dt / n, from.clone().lerp(knot, k / n), round, rear, floor)
      }
    }
    this.wide.forEach((w, i) => {
      const along = v().subVectors(this.at[i + 1], this.at[i]).normalize()
      if (this.cape) w.x += w.x < 0 ? -0.04 : 0.04
      else w.y += w.y < 0 ? -0.04 : 0.04
      w.addScaledVector(along, -w.dot(along)).normalize()
    })
  }

  private move(h: number, knot: V, round: [V, number][], rear: V, floor: number) {
    const rush = Math.min(22, this.wind.length())
    // The wave has its own clock, so a change of speed bends its rhythm instead of skipping ahead.
    this.wave += h * (5.5 + rush * 0.3)
    // The wind of riding, from the right and never from behind: crossing the hill must not blow the scarf round to the front, out of sight.
    const w = this.wind.clone().clampLength(0, 22)
    // A cape is meant to be seen from behind: it streams straight back.
    const air = this.cape ? v(-w.x * 0.4, -w.y + rush * 0.05, Math.max(-w.z, 0) * 0.55 + 0.8) : v(-w.x * 0.3 - 1.8 - rush * 0.85, -w.y + rush * 0.2, Math.max(-w.z, 0) + rush * 0.35 + 0.8)
    // Thrown over the front by a spin or a fall, it slides back round instead of staying pinned to the chest.
    const front = round.map(([middle]) => this.at.map((p, i) => i > 1 && v().subVectors(p, middle).dot(rear) < 0))
    const before = this.at.map((p) => p.clone())
    this.at[0].copy(knot)
    for (let i = 1; i <= this.links; i++) {
      const s = this.speed[i]
      const flap = Math.sin(this.wave - i * 0.95) * rush * 0.42 * (i / this.links)
      s.addScaledVector(v().subVectors(air, s).add(v(0, flap, flap * 0.4)), 1 - Math.exp(-3.4 * h))
      s.y -= 9 * h
      if (front[0][i]) s.addScaledVector(rear, 60 * h)
      this.at[i].addScaledVector(s, h)
    }
    for (let k = 0; k < 8; k++) {
      for (let i = 1; i <= this.links; i++) {
        const [a, b] = [this.at[i - 1], this.at[i]]
        const gap = v().subVectors(b, a)
        const fix = (gap.length() - LINK) / Math.max(1e-4, gap.length())
        if (i > 1) a.addScaledVector(gap, fix / 2)
        b.addScaledVector(gap, i > 1 ? -fix / 2 : -fix)
      }
      // The first link leaves the neck, which sits inside the body: only the ones after it are pushed out, softly.
      for (let i = 2; i <= this.links; i++) {
        const p = this.at[i]
        for (const [j, [middle, radius]] of round.entries()) {
          const out = v().subVectors(p, middle)
          const deep = radius - out.length()
          if (deep > 0 && !front[j][i]) p.addScaledVector(out.normalize(), Math.min(deep * 0.3, 0.004))
        }
        if (p.y < floor) p.y += Math.min((floor - p.y) * 0.5, 0.01)
      }
    }
    for (let i = 1; i <= this.links; i++) this.speed[i].subVectors(this.at[i], before[i]).divideScalar(h).clampLength(0, 10)
    // Cloth resists sharp bends: neighbours share a little of their speed.
    for (let i = this.links; i > 1; i--) this.speed[i].lerp(this.speed[i - 1], 1 - Math.exp(-16 * h))
  }
}
