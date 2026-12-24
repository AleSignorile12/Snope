import type { Ride } from '../rider/board'
import { NO_TRACK, type Pose } from '../rider/pose'
import { layout, solidsNear } from '../world/layout'
import { GATE_HALF, groundAt } from '../world/props'
import { pathX } from '../world/terrain'
import { Air } from './air'
import { Picker } from './takes'
import { DOWN, RISE, Settling } from './settling'

/** What the player is asking for this frame. */
export interface Controls {
  /** -1 left to 1 right. Spins in the air. */
  steer: number
  /** -1 slow down (backflip in the air) to 1 go faster (front flip in the air). */
  push: number
  /** Held to crouch, released to jump. */
  jump: boolean
  grab: boolean
  /** The other family of moves in the air. Pressing jump again up there does the same. */
  style?: boolean
}

export type RunEvent =
  | { kind: 'gate'; points: number; streak: number }
  | { kind: 'miss' }
  | { kind: 'trick'; name: string; points: number; ids: string[]; chain: number }
  | { kind: 'fall' }
  | { kind: 'find'; name: string }
  | { kind: 'bottom' }

const GRAVITY = 13
/** Where the slope runs out, beside the valley station. */
const BOTTOM = 3490
/** How close counts as finding something, and as riding past a gate rather than round it. */
const NEAR = 24
const PAST = 20
/** Seconds without input before the rider stops and sits down. */
const IDLE = 14
/** The furthest you can turn across the hill, in radians. Nearly level, so you can go sideways for as long as you like. */
const WIDE = 1.36
const TRAIL = 40
const TRAIL_GAP = 0.6
/** Land the next trick within this many seconds and it pays more, up to four times. */
const CHAIN = 7
/** Seconds riding switch before turning round again. */
const SWITCH = 6

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const ease = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt)

/** One ride down the mountain. Knows nothing about drawing or keys. */
export class Run {
  x = pathX(0)
  z = 0
  y = groundAt(pathX(0), 0)
  speed = 10
  heading = 0
  score = 0
  streak = 0
  /** Seconds left lying in the snow. */
  down = 0
  air = false
  private vy = 0
  private carve = 0
  private crouch = 0
  private held = 0
  private body = new Air()
  private chain = 0
  private sinceTrick = 99
  private sinceLanding = 0
  /** Jump pressed again in the air. Letting go of it after landing must not jump. */
  private again = false
  private safe = 1.5
  private nextGate = 0
  private trail: number[] = new Array(TRAIL).fill(NO_TRACK)
  private trailZ = 0
  private wasJump = false
  private pitch = 0
  private bank = 0
  private braking = 0

  private settling = new Settling()
  private picker = new Picker()
  private still = 0
  private idle = 0
  resting = false
  private startZ: number
  private seen = new Set<string>()
  private done = false

  constructor(from: { x: number; z: number; score?: number } = { x: pathX(0), z: 0 }, public feet: Ride = 'board') {
    this.x = from.x
    this.z = this.startZ = this.trailZ = from.z
    this.y = groundAt(from.x, from.z)
    this.score = from.score ?? 0
    this.skipGates()
  }

  private skipGates() {
    this.nextGate = layout.gates.findIndex((g) => g.z < this.z)
    if (this.nextGate < 0) this.nextGate = layout.gates.length
  }

  /** Back at the summit after the lift ride. Points, metres and the streak carry on. */
  toTop() {
    this.startZ -= this.z
    this.z = this.trailZ = 0
    this.x = pathX(0)
    this.y = groundAt(this.x, 0)
    this.trail.fill(NO_TRACK)
    this.speed = 6
    this.heading = this.vy = this.down = 0
    this.air = this.done = this.resting = false
    this.safe = 1.5
    this.skipGates()
  }

  /** Sitting in the snow, looking at the view. */
  get sitting() {
    return this.resting
  }

  get metres() {
    return Math.floor(this.startZ - this.z)
  }

  step(dt: number, c: Controls): RunEvent[] {
    const events: RunEvent[] = []
    this.safe = Math.max(0, this.safe - dt)
    const input = c.steer || c.push || c.jump || c.grab
    this.idle = input ? 0 : this.idle + dt
    if (this.resting && (c.steer || c.push > 0 || c.jump)) {
      this.resting = false
      this.speed = Math.max(this.speed, 2)
    }
    this.settling.step(dt, this)
    // Nobody at the controls: roll to a stop and sit down.
    const home = this.z < -BOTTOM
    if ((home || this.idle > IDLE) && !this.air && !this.resting) c = { ...c, push: -1, jump: false }
    if (home && this.speed < 1.5 && !this.done) {
      this.done = true
      events.push({ kind: 'bottom' })
    }
    this.still = this.speed < 0.6 && !this.air && this.down <= 0 ? this.still + dt : 0
    if (this.still > 0.8) this.resting = true
    if (this.resting) {
      this.speed = 0
      this.heading = ease(this.heading, 0, 3, dt)
      this.crouch = ease(this.crouch, 0, 6, dt)
      this.carve = ease(this.carve, 0, 6, dt)
      this.braking = ease(this.braking, 0, 6, dt)
    } else if (this.down > 0) this.lie(dt)
    else this.ride(dt, c)
    this.move(dt, events)
    if (this.down <= 0 && this.safe <= 0 && this.y - groundAt(this.x, this.z) < 3 && this.hitsTree()) this.fall(events, 0.4)
    this.passGates(events)
    for (const f of layout.finds)
      if (!this.seen.has(f.name) && Math.hypot(f.x - this.x, f.z - this.z) < NEAR) {
        this.seen.add(f.name)
        events.push({ kind: 'find', name: f.name })
      }
    if (!c.jump) this.again = false
    this.wasJump = c.jump
    this.picker.step(this.pose())
    return events
  }

  private ride(dt: number, c: Controls) {
    this.sinceTrick += dt
    if (this.air) {
      if (c.jump && !this.wasJump) this.again = true
      // Time until the snow, near enough, to straighten out before it.
      const soon = this.vy < 0 && this.y - groundAt(this.x, this.z) < -this.vy * 0.3
      this.body.step(dt, { ...c, style: c.style || this.again }, this.feet, this.vy > 0, soon)
      this.carve = ease(this.carve, 0, 5, dt)
      return
    }
    this.sinceLanding += dt
    this.body.ride(dt, this.sinceLanding > SWITCH)

    // Steering bites less at speed, so fast lines have to be planned.
    const bite = 2.5 - clamp(this.speed / 32, 0, 1) * 0.9
    this.heading += -c.steer * bite * dt
    // Let go and small turns straighten out. Point it well across the hill and it holds its line.
    if (!c.steer) this.heading = ease(this.heading, 0, Math.max(0.12, 1.4 - Math.abs(this.heading) * 1.5), dt)
    this.heading = clamp(this.heading, -WIDE, WIDE)
    this.carve = ease(this.carve, c.steer, 8, dt)

    this.braking = ease(this.braking, Math.max(0, -c.push), 8, dt)
    const top = c.push > 0 ? 30 : 23
    // Crossing the hill keeps a good pace: once you're turned all the way, the edge stops braking.
    const across = Math.min(1, Math.abs(this.heading) / WIDE)
    const pull = 9.2 * (0.4 + 0.6 * Math.cos(this.heading)) * (1 - this.speed / top)
    const drag = Math.abs(this.carve) * this.speed * 0.13 * (1 - 0.85 * across ** 3) + Math.max(0, -c.push) * (9 + this.speed * 0.5)
    this.speed = clamp(this.speed + (pull - drag) * dt, 0, 32)

    const crouching = c.jump && !this.again
    if (crouching) this.held = Math.min(1, this.held + dt * 1.9)
    else if (this.wasJump && !this.again) {
      this.vy += 2.6 + this.held * 3.6
      this.y += 0.05
      this.takeOff()
      this.held = 0
    }
    this.crouch = ease(this.crouch, crouching ? 0.45 + this.held * 0.55 : c.push > 0 ? 0.6 : 0, 12, dt)
  }

  private takeOff() {
    this.air = true
    this.body.leave()
  }

  private move(dt: number, events: RunEvent[]) {
    const before = groundAt(this.x, this.z)
    this.x += -Math.sin(this.heading) * this.speed * dt
    this.z -= Math.cos(this.heading) * this.speed * dt
    const ground = groundAt(this.x, this.z)
    if (this.air) {
      this.vy -= GRAVITY * dt
      this.y += this.vy * dt
      this.crouch = ease(this.crouch, 0.35, 6, dt)
      // The tilt of the snow fades out in the air. Never in one go: over bumps you leave the snow many times a second.
      this.pitch = ease(this.pitch, 0, 2, dt)
      this.bank = ease(this.bank, 0, 2, dt)
      if (this.y <= ground) {
        this.y = ground
        this.land(events)
      }
    } else {
      const rise = dt > 0 ? (ground - before) / dt : 0
      // The ground dropped away faster than we fall: we're flying.
      if (this.y + (this.vy - GRAVITY * dt) * dt > ground + 0.12 && this.speed > 5) {
        this.y += this.vy * dt
        this.takeOff()
      } else {
        this.y = ground
        this.vy = clamp(rise, -12, 9)
      }
      // Tilt with the snow, along the way you're pointing and across it.
      const [sin, cos] = [Math.sin(this.heading) * 0.8, Math.cos(this.heading) * 0.8]
      const nose = groundAt(this.x - sin, this.z - cos) - groundAt(this.x + sin, this.z + cos)
      const side = groundAt(this.x + cos, this.z - sin) - groundAt(this.x - cos, this.z + sin)
      this.pitch = ease(this.pitch, Math.atan(-nose / 1.6), 14, dt)
      this.bank = ease(this.bank, Math.atan(side / 1.6), 14, dt)
    }
    while (this.trailZ - this.z >= TRAIL_GAP) {
      this.trailZ -= TRAIL_GAP
      this.trail.unshift(this.air || this.down > 0 ? NO_TRACK : this.x)
      this.trail.length = TRAIL
    }
  }

  private land(events: RunEvent[]) {
    this.air = false
    this.settling.touch(-this.vy)
    this.vy = 0
    if (this.down > 0) return
    const [spin, flip] = this.body.off
    if (spin > 1 || flip > 0.85) return this.fall(events)
    this.sinceLanding = 0
    const done = this.body.land(this.feet)
    if (!done) return
    this.chain = this.sinceTrick < CHAIN ? Math.min(4, this.chain + 1) : 1
    this.sinceTrick = 0
    const points = done.points * this.chain
    this.score += points
    events.push({ kind: 'trick', ...done, points, chain: this.chain })
  }

  /** keep: how much of the speed goes into the tumble. */
  private fall(events: RunEvent[], keep = 0.8) {
    this.down = DOWN
    this.streak = this.chain = 0
    this.sinceTrick = 99
    this.held = 0
    this.speed *= keep
    events.push({ kind: 'fall' })
  }

  private lie(dt: number) {
    this.down -= dt
    // Sliding: snow holds you back evenly, a steep hill less so.
    const slope = Math.max(0, Math.sin(this.pitch))
    this.speed = this.down > RISE ? Math.max(0, this.speed - Math.max(4.5, 10 - slope * GRAVITY) * dt) : ease(this.speed, 0, 6, dt)
    this.carve = ease(this.carve, 0, 6, dt)
    this.braking = ease(this.braking, 0, 6, dt)
    this.body.tumble(dt, this.down)
    this.crouch = ease(this.crouch, 0, 9, dt)
    // Turns most of the way back downhill while getting up.
    if (this.down < RISE) this.heading = ease(this.heading, 0, 1.6, dt)
    if (this.down <= 0) {
      this.speed = Math.max(this.speed, 4)
      this.safe = 1.6
    }
  }

  private hitsTree() {
    for (const t of solidsNear(this.x, this.z)) if (Math.hypot(t.x - this.x, t.z - this.z) < t.r + 0.35) return true
    return false
  }

  private passGates(events: RunEvent[]) {
    const { gates } = layout
    while (this.nextGate < gates.length && this.z <= gates[this.nextGate].z) {
      const off = Math.abs(this.x - gates[this.nextGate].x)
      // Away exploring: the streak waits for you.
      if (off > PAST) {
        this.nextGate++
        continue
      }
      const inside = off < GATE_HALF + 0.2
      if (inside && this.down <= 0) {
        this.streak++
        const points = 50 + Math.min(this.streak - 1, 10) * 10
        this.score += points
        events.push({ kind: 'gate', points, streak: this.streak })
      } else if (this.streak) {
        this.streak = 0
        events.push({ kind: 'miss' })
      }
      this.nextGate++
    }
  }

  pose(): Pose {
    const base = this.trailZ - this.z
    return {
      x: this.x,
      y: this.y,
      z: this.z,
      speed: this.speed,
      heading: this.heading,
      pitch: this.pitch,
      bank: this.bank,
      carve: this.carve,
      brake: this.braking,
      crouch: this.crouch,
      grab: this.body.grab,
      move: this.body.move,
      tweak: this.body.tweak,
      ...this.settling.pose,
      curl: this.body.curl,
      take: this.picker.take,
      spin: this.body.spin,
      flip: this.body.flip,
      air: this.air,
      trailX: (behind) => {
        const at = (behind - base) / TRAIL_GAP
        if (at < 0) return this.air || this.down > 0 ? NO_TRACK : this.x
        const i = Math.floor(at)
        const a = this.trail[i] ?? NO_TRACK
        const b = this.trail[i + 1] ?? NO_TRACK
        return a === NO_TRACK || b === NO_TRACK ? NO_TRACK : a + (b - a) * (at - i)
      },
    }
  }
}
