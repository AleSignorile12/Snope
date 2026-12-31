import type { Ride } from '../rider/board'
import { NO_TRACK, type Pose } from '../rider/pose'
import { APART, layout, solidsNear } from '../world/layout'
import { GATE_HALF, groundAt, rampAt } from '../world/props'
import { covers, houseNear, roofOf, slopeAt, type House } from '../world/roofs'
import { down, offRun, pathX, SLOPE } from '../world/terrain'
import { jumpAt, railAt, type Rail } from '../world/park'
import { Air } from './air'
import type { Controls, RunEvent } from './controls'
import { Butter } from './butter'
import { Grind } from './grind'
import { Line, lineIds, type Feature } from './line'
import type { Landed } from './tricks'
import { Picker } from './takes'
import { Trail } from './trail'
import { Drift } from './drift'
import { RISE, Settling } from './settling'

export type { Controls, RunEvent }

const GRAVITY = 13
/** Where the slope runs out, beside the valley station. */
const BOTTOM = 3490
/** What tricks in a row pay. Gentle enough that a big one alone still beats a small one at the end of a row. */
const TIMES = [0, 1, 1.25, 1.5, 2]
/** Solid things this big have walls: you stop at them, or slide along. Touching one faster than this throws you over. */
const [WALL, THUD] = [1.5, 5]
/** Other big things are this high, near enough. */
const TALL = 5.5
/** This little below a roof still gets you up on it. */
const STEP = 0.6
/** How close counts as finding something, and as riding past a gate rather than round it. */
const NEAR = 24
const PAST = 20
/** Seconds without input before the rider stops and sits down. */
const IDLE = 14
/** The furthest you can turn across the hill, in radians. Nearly level, so you can go sideways for as long as you like. */
const WIDE = 1.36
/** Land the next trick within this many seconds and it pays more, up to double. The clock only runs on the snow, so a long flight never breaks the row. */
const CHAIN = 7
/** Every gate in a row makes tricks worth this much more, up to so many gates. A miss or a fall starts over. */
const [PER_GATE, GATES] = [0.05, 10]
export const gateTimes = (streak: number) => 1 + Math.min(streak, GATES) * PER_GATE
/** Every link in a line of ramps and rails makes the trick worth this much more. */
const PER_LINK = 100
/** With the weight on one end of a board lying across, the middle hangs this far beside the rail. */
const HANG = 0.5
/** Metres a second sideways when you jump off a rail to the side. */
const ACROSS = 3.4
/** Metres from the middle of a run where the open hill starts: there every ridge can throw you, and climbing costs speed. */
const OPEN = 16
/** The open hill's weight: how much of a climb or a drop you feel, and the most it pulls, always less than what keeps you going. */
const [WEIGHT, MOST] = [0.6, 4]
/** Fastest you leave a ridge upwards, in metres a second. */
const FLING = 6
/** Seconds on the snow before a ridge can throw you again: one jump from a top, then a landing that stays down. */
const SETTLE = 0.8
/** Seconds after landing in which a gate you couldn't reach any more is not a miss. */
const GRACE = 0.6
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
  private drift = new Drift()
  air = false
  private vy = 0
  /** How fast the snow itself took them up or down a moment ago. */
  private climb = 0
  /** The house next to them, and the one whose roof they are riding on. */
  private house: House | null = null
  private roof: House | null = null
  private carve = 0
  private crouch = 0
  private held = 0
  private body = new Air()
  private grind = new Grind()
  private butter = new Butter()
  /** Ramps and rails in one go. */
  private line = new Line()
  /** Weight on the front end (1) or the back end (-1), and how far that has pushed them beside a rail. */
  private press = 0
  private hang = 0
  /** Already holding jump when they got onto the rail. */
  private carried = false
  private cheer = 0
  /** Seconds of flight off a rail in which any landing is fine. */
  private easy = 0
  private chain = 0
  /** What touching down pays right now: double on a drop of the song. */
  boost = 1
  private sinceTrick = 99
  private sinceLanding = 0
  /** Jump pressed again in the air. Letting go of it after landing must not jump. */
  private again = false
  private safe = 1.5
  private nextGate = 0
  private trail: Trail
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
    this.z = this.startZ = from.z
    this.trail = new Trail(from.z)
    this.y = groundAt(from.x, from.z)
    this.score = from.score ?? 0
    this.skipGates()
  }

  private skipGates() {
    this.nextGate = layout.gates.findIndex((g) => g.z < this.z)
    if (this.nextGate < 0) this.nextGate = layout.gates.length
  }

  /** Sitting at the start, until go(). softly: after arriving, so they sit down instead of just sitting there. */
  wait(softly = false) {
    this.speed = 0
    this.air = false
    this.y = groundAt(this.x, this.z)
    this.resting = true
    if (!softly) this.settling.sit = 1
    // Whatever happened on the way in was not part of the ride.
    this.score = this.streak = this.chain = 0
    this.sinceTrick = 99
  }
  go() {
    this.resting = false
    this.speed = 3
    this.idle = this.still = 0
  }

  /** Back at the summit after the lift ride. A new ride: everything counts from zero. */
  toTop() {
    this.startZ = 0
    this.score = this.streak = this.chain = 0
    this.sinceTrick = 99
    this.z = 0
    this.x = pathX(0)
    this.y = groundAt(this.x, 0)
    this.trail = new Trail(0)
    this.speed = 6
    this.drift = new Drift()
    this.heading = this.vy = this.idle = 0
    // Another mountain has other things to find.
    this.seen.clear()
    this.grind.clear()
    this.line.clear()
    this.butter = new Butter()
    this.settling = new Settling()
    this.air = this.done = this.resting = false
    this.safe = 1.5
    this.skipGates()
  }

  /** Thrown in from above: out of the cabin, or out of the sky. */
  drop(high: number, vy: number, speed: number) {
    this.y = groundAt(this.x, this.z) + high
    this.vy = vy
    this.speed = speed
    this.takeOff()
    this.body.thrown = true
  }

  /** Stands where they are, without sitting down, and turns to face the valley. */
  stand(dt: number) {
    this.speed = 0
    this.heading = ease(this.heading, 0, 1.6, dt)
    this.crouch = ease(this.crouch, 0, 6, dt)
    this.carve = ease(this.carve, 0, 6, dt)
    this.braking = ease(this.braking, 0, 6, dt)
    this.settling.step(dt, this)
  }

  /** Seconds in the air on a jump of their own, or null. */
  get flying() {
    return this.air && this.down <= 0 && !this.body.thrown ? this.body.time : null
  }

  /** Stands somewhere else, at the end of a ride. */
  put(x: number, z: number) {
    this.x = x
    this.z = z
    this.y = groundAt(x, z)
    this.trail = new Trail(z)
    this.speed = this.heading = 0
    this.resting = true
  }

  /** On a rail. */
  get sliding() {
    return !!this.grind.rail
  }

  /** Lying still under the snow, waiting to be dug out. */
  get digging() {
    return this.drift.digging
  }

  /** Seconds left lying in the snow. */
  get down() {
    return this.drift.down
  }

  /** Scoops still to go before you can get up. */
  get stuck() {
    return this.drift.stuck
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
    this.cheer = Math.max(0, this.cheer - dt / 1.6)
    const input = c.steer || c.push || c.jump || c.grab
    this.idle = input ? 0 : this.idle + dt
    if (this.resting && (c.steer || c.push > 0 || c.jump)) {
      this.resting = false
      this.speed = Math.max(this.speed, 2)
    }
    this.settling.step(dt, this)
    this.press = ease(this.press, this.grind.rail ? this.grind.press : this.butter.on && !this.air ? -1 : 0, 9, dt)
    this.hang = ease(this.hang, this.grind.rail ? this.press * Math.sin(this.body.spin) * HANG : 0, 12, dt)
    // Nobody at the controls: roll to a stop and sit down.
    const home = this.z < -down(BOTTOM)
    if ((home || this.idle > IDLE) && !this.air && !this.resting) c = { ...c, push: -1, jump: false }
    if (home && this.speed < 1.5 && this.down <= 0 && !this.air && !this.done) {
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
    } else if (this.down > 0) this.lie(dt, !!c.press, events)
    else if (!this.grind.rail) this.ride(dt, c, events)
    if (this.grind.rail) this.slide(dt, c, events)
    else this.move(dt, events)
    if (this.down <= 0 && !this.grind.rail && this.safe <= 0 && (this.hitsChimney() || (this.y - groundAt(this.x, this.z) < 3 && this.hitsTree()))) this.fall(events, 0.4)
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

  private ride(dt: number, c: Controls, events: RunEvent[]) {
    if (this.air) {
      this.easy -= dt
      if (c.jump && !this.wasJump) this.again = true
      // Time until the snow, near enough, to straighten out before it.
      const soon = this.vy < 0 && this.y - this.floor(this.x, this.z) < -this.vy * 0.3
      this.body.step(dt, { ...c, style: c.style || this.again }, this.feet, this.vy > 0, soon, this.overRail())
      this.carve = ease(this.carve, 0, 5, dt)
      return
    }
    this.sinceLanding += dt
    this.sinceTrick += dt
    this.line.ride(dt)
    const buttered = this.butter.step(dt, c, this.body)
    if (buttered) this.pay(buttered, events)
    // Spinning on the tail, the arrows turn the board and not the way you go.
    if (this.butter.on) c = { ...c, steer: 0, push: 0 }
    else this.body.ride(dt, this.sinceLanding > SWITCH)

    // Steering bites less at speed, so fast lines have to be planned.
    const bite = 2.5 - clamp(this.speed / 32, 0, 1) * 0.9
    this.heading += -c.steer * bite * dt
    // Let go and small turns straighten out. Point it well across the hill and it holds its line.
    this.bumped = Math.max(0, this.bumped - dt)
    // Past a wall it turns back down by itself, or you would cross the whole mountain.
    if (!c.steer && this.bumped) this.heading = ease(this.heading, 0.35 * Math.sign(this.heading), 3, dt)
    else if (!c.steer) this.heading = ease(this.heading, 0, Math.max(0.12, 1.4 - Math.abs(this.heading) * 1.5), dt)
    this.heading = clamp(this.heading, -WIDE, WIDE)
    this.carve = ease(this.carve, c.steer, 8, dt)

    this.braking = ease(this.braking, Math.max(0, -c.push), 8, dt)
    const top = c.push > 0 ? 30 : 23
    // Crossing the hill keeps a good pace: once you're turned all the way, the edge stops braking.
    const across = Math.min(1, Math.abs(this.heading) / WIDE)
    const pull = 9.2 * (0.4 + 0.6 * Math.cos(this.heading)) * (1 - this.speed / top)
    // Not in the village: it is nearly flat, and that is no climb.
    const open = clamp((offRun(this.x, this.z) - OPEN) / 14, 0, 1) * clamp((this.z + down(3150)) / 100, 0, 1)
    const hill = clamp((Math.sin(this.pitch) - SLOPE) * GRAVITY * WEIGHT, -MOST, MOST) * open
    const drag = Math.abs(this.carve) * this.speed * 0.13 * (1 - 0.85 * across ** 3) + Math.max(0, -c.push) * (9 + this.speed * 0.5)
    this.speed = clamp(this.speed + (pull + hill - drag) * dt, 0, 32)

    this.hop(dt, c, c.push > 0 ? 0.6 : 0)
  }

  /** A rail is where they are about to come down. */
  private overRail() {
    const z = this.z - this.speed * 0.25
    const x = this.x - Math.sin(this.heading) * this.speed * 0.25
    return layout.rails.some((r) => {
      const k = (r.z - z) / r.long
      return k > 0 && k < 0.9 && Math.abs(r.x + r.dx * k - x) < 1.4 && this.y - railAt(r, k) < 3
    })
  }

  /** Hold to crouch, let go to jump. Returns true when it did. */
  private hop(dt: number, c: Controls, low: number) {
    const crouching = c.jump && !this.again
    const now = !crouching && this.wasJump && !this.again
    if (crouching) this.held = Math.min(1, this.held + dt * 1.9)
    else if (now) {
      this.vy += 2.6 + this.held * 3.6
      this.y += 0.05
      this.takeOff(this.sliding, true)
      this.held = 0
    }
    this.crouch = ease(this.crouch, crouching ? 0.45 + this.held * 0.55 : low, 12, dt)
    return now
  }

  /** Along a rail: it steers, you turn the board and choose when to get off. */
  private slide(dt: number, c: Controls, events: RunEvent[]) {
    const r = this.grind.rail!
    const { spin } = this.body
    this.speed = clamp(this.speed + (1.5 - this.speed * 0.03) * dt, 9, 32)
    const along = Math.hypot(r.dx, r.long)
    this.z -= (r.long / along) * this.speed * dt
    const k = (r.z - this.z) / r.long
    const [x, y] = [r.x + r.dx * k, railAt(r, Math.min(1, k))]
    // How fast the rail itself goes down, not how far the feet still have to settle onto it.
    const [k0, k1] = [clamp(k - 0.03, 0, 0.94), clamp(k + 0.03, 0.06, 1)]
    this.vy = clamp(((railAt(r, k1) - railAt(r, k0)) / ((k1 - k0) * along)) * this.speed, -8, 8)
    this.x = ease(this.x, x, 14, dt)
    this.y = this.y < y ? y : ease(this.y, y, 30, dt)
    this.heading = ease(this.heading, Math.atan2(-r.dx, r.long), 10, dt)
    this.pitch = ease(this.pitch, Math.atan2(-this.vy, this.speed), 10, dt)
    this.bank = ease(this.bank, 0, 10, dt)
    this.carve = ease(this.carve, 0, 8, dt)
    this.braking = ease(this.braking, 0, 8, dt)
    this.body.ride(dt, false)
    this.body.spin = this.grind.step(dt, this.speed * dt, k, c.steer, c.push, spin, c.jump)
    this.track()
    // Only the push of the jump counts, not the slope of the rail.
    const down = this.vy
    // A full charge beats the slope of the rail altogether.
    this.vy = Math.min(this.vy, 0) * 0.5 * (1 - this.held)
    if (!c.jump) {
      // Holding on from the air and letting go straight away is not a jump.
      if (this.carried && this.held < 0.3) this.wasJump = false
      this.carried = false
    }
    // Still charging at the end of the rail? Then that is where it goes off.
    const hopped = this.hop(dt, k >= 1 ? { ...c, jump: false } : c, 0.3)
    if (!hopped && k < 1) return
    if (hopped && c.steer) this.across(r, Math.sign(c.steer), Math.abs(c.steer), down)
    if (!this.air) this.takeOff(true)
    else this.body.leave(true)
    this.easy = 1
    this.held = 0
    const done = this.grind.leave(this.feet)
    if (done) this.pay(done, events, this.line.pay('rail'))
  }

  /** Jump off a rail while steering and you go that way. With another rail there, the jump is just long enough to land on it.
      down: how fast this rail goes down. */
  private across(r: Rail, side: number, much: number, down: number) {
    const next = layout.rails.find((o) => {
      const k = (o.z - this.z) / o.long
      return o !== r && k > -0.1 && k < 0.7 && Math.abs(o.x + o.dx * k - this.x - side * APART) < 1
    })
    let flight = Math.max(0.3, (2 * (this.vy - down)) / GRAVITY)
    if (!next) {
      this.heading -= side * much * Math.min(0.5, ACROSS / this.speed)
      return
    }
    flight = Math.min(flight, 0.8, (this.z - next.z + next.long * 0.85) / this.speed)
    this.vy = down + (GRAVITY * flight) / 2
    const k = (next.z - this.z) / next.long
    const there = next.x + next.dx * (k + (this.speed * flight) / next.long)
    this.heading = Math.asin(clamp((this.x - there) / flight / this.speed, -0.6, 0.6))
  }

  /** Landing on a rail. */
  private onto(r: Rail, events: RunEvent[]) {
    // Upside down doesn't work here either.
    if (this.air && this.body.off[1] > 0.85) return this.fall(events)
    if (this.air) {
      this.settling.touch(-this.vy * 0.6)
      const done = this.body.land(this.feet, true)
      if (done && done.name !== 'Straight air') this.pay(done, events, this.line.pay('ramp'), true)
    }
    this.line.rail(r)
    // Jump can be held from the air: it charges from the first metre.
    this.again = false
    this.carried = this.wasJump
    this.held = 0
    this.air = false
    this.vy = 0
    this.grind.start(r, this.body.spin)
  }

  /** Pays for a trick: more if the last one was a moment ago. landed: they touched down with it, on snow, a ramp or a rail. Only that can be on the beat, not getting off a rail or a butter that ends. */
  private pay(done: Landed, events: RunEvent[], line: Feature[] = [], landed = false) {
    const boost = landed ? this.boost : 1
    this.cheer = 1
    this.chain = this.sinceTrick < CHAIN ? Math.min(4, this.chain + 1) : 1
    this.sinceTrick = 0
    const times = Math.round(TIMES[this.chain] * gateTimes(this.streak) * 100) / 100
    const worth = done.points + PER_LINK * Math.max(0, line.length - 1)
    const points = Math.round(Math.round(worth * times) * boost)
    this.score += points
    events.push({ kind: 'trick', ...done, ids: [...done.ids, ...lineIds(line)], points, worth, chain: this.chain, times, line, boost })
  }

  /** Over a bump the butter is simply over. Only a real jump takes its turn along. */
  private takeOff(rail = false, popped = false) {
    this.air = true
    const butter = this.butter.pop()
    if (layout.ramps.some((r) => jumpAt(r, this.x, this.z) > 0.25 || jumpAt(r, this.x, this.z + 1.2) > 0.25)) this.line.ramp()
    this.body.leave(rail, popped ? butter : null)
  }

  /** What is under them at a place: the snow, or a roof if they are up there. */
  private floor = (x: number, z: number) => {
    const ground = groundAt(x, z)
    if (!this.house || !covers(this.house, x, z)) return ground
    const top = slopeAt(this.house, x)
    return this.y > top - STEP ? Math.max(top, ground) : ground
  }

  private move(dt: number, events: RunEvent[]) {
    this.house = houseNear(this.x, this.z)
    const before = this.floor(this.x, this.z)
    const high = this.y
    this.x += -Math.sin(this.heading) * this.speed * dt
    this.z -= Math.cos(this.heading) * this.speed * dt
    this.wall(dt, events)
    const ground = this.floor(this.x, this.z)
    const was = this.roof
    this.roof = this.house && ground > groundAt(this.x, this.z) + 0.01 ? this.house : null
    // Off the edge of a roof you fall, however slowly you go.
    if (was && !this.roof && !this.air) this.takeOff()
    // Straight onto one from the snow is a step, not a ramp.
    const stepped = !was && !!this.roof
    if (this.air) {
      this.vy -= GRAVITY * dt
      this.y += this.vy * dt
      this.crouch = ease(this.crouch, 0.35, 6, dt)
      // The tilt of the snow fades out in the air. Never in one go: over bumps you leave the snow many times a second.
      this.pitch = ease(this.pitch, 0, 2, dt)
      this.bank = ease(this.bank, 0, 2, dt)
      if (this.y <= ground) {
        this.y = ground
        this.land(events, dt > 0 && !stepped ? (ground - before) / dt : 0)
      }
    } else {
      const rise = dt > 0 && !stepped ? (ground - before) / dt : 0
      const fling = Math.min(this.climb, FLING)
      this.climb = rise
      // The ground dropped away faster than we fall: we're flying.
      if (this.y + (this.vy - GRAVITY * dt) * dt > ground + 0.12 && this.speed > 5 && this.real(before)) {
        this.y += this.vy * dt
        this.takeOff()
      } else if (this.ridge(before, fling)) {
        this.vy = fling - GRAVITY * dt
        this.y = Math.max(ground, before + fling * dt)
        this.takeOff()
      } else {
        this.y = ground
        this.vy = clamp(rise, -12, 12)
      }
      // Tilt with the snow, along the way you're pointing and across it.
      const [sin, cos] = [Math.sin(this.heading) * 0.8, Math.cos(this.heading) * 0.8]
      const { roof } = this
      const at = roof ? (x: number) => slopeAt(roof, x) : groundAt
      const nose = at(this.x - sin, this.z - cos) - at(this.x + sin, this.z + cos)
      const side = at(this.x + cos, this.z - sin) - at(this.x - cos, this.z + sin)
      this.pitch = ease(this.pitch, Math.atan(-nose / 1.6), 14, dt)
      this.bank = ease(this.bank, Math.atan(side / 1.6), 14, dt)
    }
    this.track()
    const rail = this.down <= 0 && !this.resting && this.speed > 3 ? this.grind.catch(dt, this.x, this.y, this.z, high, this.house && roofOf(this.house).peak) : null
    if (rail) this.onto(rail, events)
  }

  /** How far above the snow they would be after t seconds, going straight on from a height, that fast upwards. */
  private clear(from: number, up: number, t: number) {
    const go = this.speed * t
    return from + up * t - (GRAVITY * t * t) / 2 - this.floor(this.x - Math.sin(this.heading) * go, this.z - Math.cos(this.heading) * go)
  }

  /** On the open hill a ripple in the snow is no reason to fly: only an edge with some air under it. */
  private real(from: number) {
    return this.down > 0 || offRun(this.x, this.z) < OPEN || rampAt(this.x, this.z + 1) > 0 || this.clear(from, this.vy, 0.35) > 0.5
  }

  /** Over the top of a ridge or a cliff on the open hill: true when going straight on from here is a real jump.
      Looks a good half second ahead, so small bumps never make you hop. The runs are left alone: they have their ramps. */
  private ridge(from: number, up: number) {
    const off = offRun(this.x, this.z)
    if (this.roof || this.speed < 7 || this.down > 0 || off < OPEN || this.sinceLanding < SETTLE) return false
    // A top is where it stops going up. Halfway down a slope is not one.
    if (up < -0.08 * this.speed) return false
    // Close to a run it takes a bigger drop than far out.
    const least = off < OPEN + 20 ? 1.6 : 1
    return this.clear(from, up, 0.6) > least && this.clear(from, up, 0.3) > 0.1
  }

  /** Where the rider marks the snow: nowhere in the air, on a rail or lying down. */
  private get mark() {
    return this.air || this.down > 0 || this.grind.rail || this.roof ? NO_TRACK : this.x
  }
  private track() {
    this.trail.add(this.z, this.mark)
  }

  /** rise: how fast the snow under them goes up or down. */
  private land(events: RunEvent[], rise: number) {
    this.air = false
    // A steep slope takes you in softly, and you go on down with it. Stopping dead there would throw you straight up again.
    const steep = Math.min(0, rise + SLOPE * this.speed)
    this.settling.touch(-this.vy + steep)
    events.push({ kind: 'land', hard: clamp((-this.vy + steep) / 14, 0, 1) })
    this.climb = rise
    this.vy = clamp(rise, -12, 12)
    if (this.down > 0) return
    const [spin, flip] = this.body.off
    if ((spin > 0.8 && this.easy <= 0) || flip > 0.85 || this.body.hanging) return this.fall(events)
    this.sinceLanding = 0
    const done = this.body.land(this.feet)
    const line = this.line.pay('ramp')
    // From a rail over a ramp is something even without a trick in the air.
    if (done || line.length) this.pay(done ?? { name: 'Straight air', points: 50, ids: [] }, events, line, true)
  }

  /** keep: how much of the speed goes into the tumble. */
  private fall(events: RunEvent[], keep = 0.8) {
    this.drift.fall()
    this.cheer = 0
    this.line.clear()
    this.streak = this.chain = 0
    this.sinceTrick = 99
    this.held = 0
    this.speed *= keep
    events.push({ kind: 'fall' })
  }

  private lie(dt: number, press: boolean, events: RunEvent[]) {
    const free = this.drift.step(dt, press, this.air && this.y - this.floor(this.x, this.z) > 0.3)
    if (free) events.push({ kind: 'free', dug: free === 'dug' })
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

  /** Keeps the rider out of houses and other big things, also while tumbling. */
  private wall(dt: number, events: RunEvent[]) {
    for (const t of solidsNear(this.x, this.z)) {
      if (t.r < WALL) continue
      const [dx, dz, reach] = [this.x - t.x, this.z - t.z, t.r + 0.35]
      const off = Math.hypot(dx, dz) || 0.01
      if (off >= reach) continue
      const h = this.house
      // Over a roof, or up beside one, there is no wall.
      if (h && h.x === t.x && h.z === t.z ? this.y > (covers(h, this.x, this.z) ? slopeAt(h, this.x) : roofOf(h).eave) - STEP : this.y - groundAt(this.x, this.z) > TALL) continue
      const [nx, nz] = [dx / off, dz / off]
      const into = (Math.sin(this.heading) * nx + Math.cos(this.heading) * nz) * this.speed
      // At the edge it is a wall. Come down in the middle and you roll off, quickly but not in one go.
      const out = Math.min(reach - off, Math.max(this.speed, 9) * dt)
      this.x += nx * out
      this.z += nz * out
      if (into > THUD && this.down <= 0 && this.safe <= 0) this.fall(events, 0.35)
      this.bumped = 1.6
      if (into <= 0) continue
      this.speed *= Math.exp(-4 * dt)
      // Turns along the wall, the way it already leans or back towards the run.
      const way = Math.abs(nx) > 0.15 ? -Math.sign(nx) : Math.sign(this.x - pathX(this.z)) || 1
      this.heading = clamp(this.heading + way * 3 * dt, -WIDE, WIDE)
    }
  }

  /** Seconds left of finding the way round a wall. */
  private bumped = 0

  /** The one thing standing on a roof. */
  private hitsChimney() {
    const c = this.house && roofOf(this.house).chimney
    return !!c && this.y > roofOf(this.house!).eave - STEP && this.y < roofOf(this.house!).top + 1.6 && Math.hypot(c.x - this.x, c.z - this.z) < 0.8
  }

  private hitsTree() {
    for (const t of solidsNear(this.x, this.z)) if (t.r < WALL && Math.hypot(t.x - this.x, t.z - this.z) < t.r + 0.35) return true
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
      } else if (this.streak && !this.air && !this.grind.rail && this.sinceLanding > GRACE) {
        // In the air, on a rail or just down from one, nobody can steer to a gate.
        this.streak = 0
        events.push({ kind: 'miss' })
      }
      this.nextGate++
    }
  }

  pose(): Pose {
    return {
      x: this.x + this.hang,
      y: this.y,
      z: this.z,
      speed: this.speed,
      heading: this.heading,
      pitch: this.pitch,
      bank: this.bank,
      carve: this.carve,
      brake: this.braking,
      crouch: this.crouch,
      press: this.press,
      grab: this.body.grab,
      move: this.body.move,
      tweak: this.body.tweak,
      ...this.settling.pose,
      // Arms out for balance.
      ...(this.grind.rail ? { rail: true, lift: Math.max(0.4 * (1 - this.crouch * 0.8), this.settling.pose.lift ?? 0) } : {}),
      ...this.drift.pose,
      curl: this.body.curl,
      take: this.picker.take,
      spin: this.body.spin,
      flip: this.body.flip,
      air: this.air,
      cheer: this.cheer,
      ground: this.house ? this.floor : groundAt,
      ...(this.roof || (this.house && this.grind.rail === roofOf(this.house).peak) ? { roof: this.house! } : {}),
      trailX: this.trail.at(this.z, this.mark),
    }
  }
}
