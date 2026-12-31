import type { Pose } from '../rider/pose'
import { layout, solidsNear } from '../world/layout'
import { railAt, type Rail } from '../world/park'
import { GATE_HALF } from '../world/props'
import { outOf, type At } from './paws'
import { goalsFrom, riderAt, runAt, straightAhead, type Goal } from './spots'

/** Metres beside the rider when they ride together, and on his own line with nothing special about. */
const [CLOSE, OWN] = [1.35, 4.8]
/** After a fall: metres to your side and further down, where you see each other. */
export const [CLEAR, BELOW] = [2.5, 0.9]
/** The nearest and furthest from the rider's own line that he looks for something to jump or slide on. */
const [LEAST, MOST] = [2.3, 9.5]
/** Seconds riding together before he goes off again, and on his own before he may come back. */
const [STAY, AWAY] = [2.6, 3.4]
/** And the longest he stays before he has to see what is over there, and how long that takes him. */
const [LONGEST, ROAM] = [4.8, 6]
/** So many jumps and rails in a row, then he comes back first, or waits this many seconds. */
const [ROW, REST] = [3, 7]
/** The rider crosses the hill rather than going down it when they point this far to the side: then he keeps to their heels. */
const ACROSS = 0.55
/** Metres from the middle of a run where it is still clear of trees. */
const EDGE = 7.4
const GRAVITY = 13
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const smooth = (k: number) => { const c = clamp(k, 0, 1); return c * c * (3 - 2 * c) }
const dice = (n: number) => { const x = Math.sin(n * 91.7 + 1.3) * 43758.5; return x - Math.floor(x) }

/** His own way down. He picks jumps and rails you are not going for, and comes back to your side where the run is open and straight.
    He changes sides only behind you, and is ahead only when he is well out of your line. */
export class Route {
  side = -1
  vx = 0
  /** Down the mountain, and up. */
  v = 0
  vy = 0
  air = false
  rail: Rail | null = null
  goal: Goal | null = null
  together = true
  carve = 0
  /** The rider fell. */
  down = false
  /** The side somebody else rides on already, or 0. And whether he is the one who makes room. */
  taken = 0
  second = false
  private since = 0
  private row = 0
  private rested = 0
  private look = 0
  private dodge = 0
  private leap = 3
  private n = 0
  private heel = false
  private tucked = false
  private roam = false

  /** Next to the rider, going as fast as they are. */
  begin(side: number, v: number, vx = 0) {
    Object.assign(this, { side, v, vx, vy: 0, air: false, rail: null, goal: null, together: true, since: 0, row: 0, rested: 0, dodge: 0, leap: 3, carve: 0, look: 0 })
  }

  step(dt: number, at: At, pose: Pose, pace: { x: number; z: number }, ground: (x: number, z: number) => number) {
    // Two of them: one on each side, and the second goes round behind you if he has to.
    if (this.second && this.taken && this.side === this.taken && !this.air && !this.rail) { this.side = -this.taken; this.goal = null; this.turnTo(true) }
    const line = runAt(pose.x, pose.z)
    this.heel = !this.down && Math.abs(pose.heading) > (this.heel ? ACROSS - 0.15 : ACROSS)
    this.since += dt
    this.rested += dt
    if ((this.look -= dt) <= 0) { this.look = 0.1; this.plan(at, pose, line) }

    if (this.heel && !this.air && !this.rail) { this.behind(dt, at, pose, pace); this.upDown(dt, at, ground); return }

    const you = riderAt(pose, line, at.z)
    const beside = at.x - you
    // Sideways: to what he is after, to his own line, or to you.
    const before = this.vx
    if (!this.air && !this.rail) {
      let want: number
      if (this.goal) {
        const far = Math.max(1.5, at.z - this.goal.z - 3)
        const inside = at.z < this.goal.z
        want = inside ? (this.goal.x + (this.goal.dx * (this.goal.z - at.z)) / (this.goal.z - this.goal.lip) - at.x) * 5 : ((this.goal.x - at.x) * this.v * 1.5) / far
      } else {
        // Further down than you, he waits at the side until you are level.
        const early = this.together && at.z < pose.z - 0.8 ? this.side * Math.max(0, 2.7 - CLOSE) : 0
        const to = this.lane(at, you, line) + this.dodge + early
        const drift = line ? (line(at.z - 1) - line(at.z)) * this.v : pace.x
        want = (this.crossing(beside, at.z - pose.z) ? 0 : (to - at.x) * 2) + drift
      }
      const most = 1.5 + this.v * 0.42
      this.vx += clamp(clamp(want, -most, most) - this.vx, -26 * dt, 26 * dt)
    }
    this.carve += (clamp((this.vx - before) / Math.max(dt, 1e-3) / 13, -1, 1) - this.carve) * (1 - Math.exp(-dt * 7))

    // Down the hill: further out he may be further ahead, where you can see him. On your line he stays behind.
    const wide = Math.abs(beside)
    // On the wrong side he drops back first, and then goes round behind you.
    const over = this.together && Math.sign(beside) !== this.side && wide < 2.8
    const ahead = over ? -1.7 : this.down && wide > 1.6 ? BELOW : wide < 1 ? -1.5 : this.together && wide < 2.6 ? -0.15 : Math.min(9.5, Math.max(-0.4, wide * 1.9 - 4.6))
    const off = at.z - pose.z + ahead
    // Nobody stops halfway along a rail.
    this.v += clamp(Math.max(this.rail ? 5 : 0, -pace.z + clamp(off * 1.7, -7, 10)) - this.v, -24 * dt, 24 * dt)
    at.x += this.vx * dt
    at.z -= this.v * dt
    if (!this.rail && at.y - ground(at.x, at.z) < 2.5) outOf(at, 0.4)
    this.upDown(dt, at, ground)
  }

  /** Leaving: out to the side and slower, until he can step off. */
  brake(dt: number, at: At, ground: (x: number, z: number) => number) {
    this.goal = null
    const before = this.vx
    if (!this.air && !this.rail) {
      this.v = Math.max(1, this.v - 13 * dt)
      this.vx += clamp(this.side * Math.min(4, this.v * 0.4) - this.vx, -14 * dt, 14 * dt)
    }
    this.carve += (clamp((this.vx - before) / Math.max(dt, 1e-3) / 13, -1, 1) - this.carve) * (1 - Math.exp(-dt * 7))
    at.x += this.vx * dt
    at.z -= this.v * dt
    outOf(at, 0.4)
    this.upDown(dt, at, ground)
  }

  /** At your heels while you cross the hill: beside you, or in your own track where there is no room. */
  private behind(dt: number, at: At, pose: Pose, pace: { x: number; z: number }) {
    this.goal = null
    this.together = true
    this.since = 0
    const fast = Math.max(1, Math.hypot(pace.x, pace.z))
    const [ux, uz] = [pace.x / fast, pace.z / fast]
    // Above you on the slope, so he never slides into your way. Up the hill is plus z.
    const [out, back] = this.second && this.taken ? [0, this.tucked ? 3.3 : 2] : this.tucked ? [0, 1.9] : [1.3, 0.9]
    const place = { x: pose.x - ux * back + Math.sign(ux) * uz * out, z: pose.z - uz * back + Math.abs(ux) * out }
    const most = 9
    const [wx, wz] = [pace.x + clamp((place.x - at.x) * 2.4, -most, most), pace.z + clamp((place.z - at.z) * 2.4, -most, most)]
    const before = this.vx
    this.vx += clamp(wx - this.vx, -40 * dt, 40 * dt)
    this.v += clamp(-wz - this.v, -40 * dt, 40 * dt)
    this.carve += (clamp((this.vx - before) / Math.max(dt, 1e-3) / 16, -1, 1) - this.carve) * (1 - Math.exp(-dt * 7))
    at.x += this.vx * dt
    at.z -= this.v * dt
    outOf(at, 0.4)
    this.side = Math.sign(at.x - pose.x) || this.side
  }

  /** Metres to keep to when nothing is waiting to be jumped. */
  private lane(at: At, you: number, line: ReturnType<typeof runAt>) {
    if (this.down) return you + this.side * CLEAR
    if (this.together) return you + this.side * CLOSE
    const x = you + this.side * (OWN + 1.3 * Math.sin(at.z * 0.021))
    return line ? clamp(x, line(at.z) - EDGE, line(at.z) + EDGE) : x
  }

  /** On his way to the other side, and not far enough behind you yet. */
  private crossing(beside: number, behind: number) {
    return Math.sign(beside) !== this.side && Math.abs(beside) > 0.6 && Math.abs(beside) < 1.7 && behind < 0.9
  }

  private upDown(dt: number, at: At, ground: (x: number, z: number) => number) {
    const before = at.y
    if (!this.rail) for (const r of layout.rails) {
      const k = (r.z - at.z) / r.long
      if (k < 0 || k > 0.92 || Math.abs(r.x + r.dx * k - at.x) > 0.75) continue
      const top = railAt(r, k)
      if (at.y > top - 0.4 && at.y + this.vy * dt < top + 0.12) { this.rail = r; this.air = false; break }
    }
    if (this.rail) {
      const r = this.rail
      const k = (r.z - at.z) / r.long
      if (k < 1) {
        at.x += (r.x + r.dx * k - at.x) * (1 - Math.exp(-dt * 14))
        this.vx = (r.dx / r.long) * this.v
        at.y += (railAt(r, k) - at.y) * (1 - Math.exp(-dt * 40))
        this.vy = ((railAt(r, k) - railAt(r, k - 0.02)) / (0.02 * r.long)) * this.v
        return
      }
      this.rail = null
      this.air = true
      this.done()
    }
    const floor = ground(at.x, at.z)
    this.vy -= GRAVITY * dt
    at.y += this.vy * dt
    // On the snow he goes the way the snow goes. Only a real edge throws him.
    if (at.y <= floor || (!this.air && at.y - floor < 6 * dt)) {
      if (this.air && this.goal?.jump && at.z < this.goal.lip) this.done()
      this.air = false
      at.y = floor
      if (dt) this.vy = clamp((floor - before) / dt, -16, 10)
    } else this.air = true
  }

  /** One more taken. */
  private done() { this.goal = null; this.row++; this.rested = 0; this.n++; this.leap = 2.5 }

  /** Ten times a second: what to do next, and what to keep clear of. */
  private plan(at: At, pose: Pose, line: ReturnType<typeof runAt>) {
    if (this.air || this.rail) return
    if (this.down) this.goal = null
    if (this.heel) {
      // Something hard beside your way in the next second: he goes where you just went.
      const fast = Math.hypot(this.vx, this.v)
      this.tucked = false
      for (let s = 0; s <= 1.1 && !this.tucked; s += 0.12) for (const t of solidsNear(at.x + this.vx * s, at.z - this.v * s)) if (fast > 2 && Math.hypot(t.x - at.x - this.vx * s, t.z - at.z + this.v * s) < t.r + 0.8) this.tucked = true
      return
    }
    const { goal } = this
    if (goal) {
      const far = at.z - goal.z
      const you = Math.abs(riderAt(pose, line, goal.z) - goal.x)
      const missed = far < 0.5 && far > -1 && Math.abs(at.x - goal.x) > goal.half + 0.3
      // You are going for it after all: it's yours.
      if (missed || at.z < goal.lip - 3 || (far > 6 && you < 1.7) || (far > 4 && this.hits(at, goal.x, far, goal))) this.goal = null
    }
    if (this.together ? this.since > STAY : this.row < ROW || this.rested > REST) if (!this.goal && !this.down) this.pick(at, pose, line)
    if (this.goal) { if (this.together) this.turnTo(false); this.dodge = 0; return }

    // Open, straight snow with nothing on it for either of you: that is where he comes back.
    const free = !goalsFrom(pose.x, pose.z, -4, 34).some((g) => Math.abs(g.x - riderAt(pose, line, g.z)) < 2.2)
    const open = free && !pose.air && !pose.rail && straightAhead(line, pose.z)
    if (!this.together && this.since > (this.roam ? ROAM : AWAY) && open) this.turnTo(true)
    else if (this.together && (this.since > LONGEST || (this.since > STAY && !open))) {
      this.roam = open
      this.turnTo(false)
      // On a run he leaves towards the side with more room.
      const off = line ? pose.x - line(pose.z) : 0
      if (Math.abs(off) > 1.5 && !this.taken) this.side = -Math.sign(off)
    }

    // Trees, rails and gates on the way: the smallest step aside that clears them all.
    const lane = this.lane(at, riderAt(pose, line, at.z), line)
    const shift = line ? line(at.z - 10) - line(at.z) : 0
    let least = 1e9
    let best = 0
    for (const by of [0, 0.9, -0.9, 1.8, -1.8, 2.8, -2.8, 4, -4, 5.5, -5.5]) {
      const cost = Math.abs(by) + Math.abs(by - this.dodge) * 0.3 + this.hits(at, lane + by + shift, Math.max(9, this.v * 0.8)) * 20
      if (cost < least) [least, best] = [cost, by]
    }
    this.dodge = best

    // A leap of his own now and then, for no reason at all.
    this.leap -= 0.1
    if (!this.together && this.leap < 0 && this.v > 9 && least < 6) {
      this.leap = 3 + dice(++this.n) * 3.5
      this.vy += 3.6
      this.air = true
    }
  }

  private turnTo(together: boolean) {
    this.together = together
    this.since = 0
    if (together) { this.row = 0; this.rested = 0 }
  }

  /** Something on his side that you won't be using, with a clear way to it. */
  private pick(at: At, pose: Pose, line: ReturnType<typeof runAt>) {
    let least = 1e9
    for (const g of goalsFrom(at.x, at.z, 11, 70)) {
      const off = g.x - riderAt(pose, line, g.z)
      const far = at.z - g.z
      if (Math.abs(off) < LEAST || Math.abs(off) > MOST || Math.abs(g.x - at.x) / far > 0.38) continue
      // The other side only from next to you, with time to go round behind.
      const other = Math.sign(off) !== this.side
      if (Math.sign(off) === this.taken) continue
      if (other && (!this.together || far < 26)) continue
      const cost = far + (other ? 12 : 0) + dice(this.n + g.x) * 14
      if (cost < least && !this.hits(at, g.x, far, g)) { least = cost; this.goal = g }
    }
    if (this.goal) this.side = Math.sign(this.goal.x - riderAt(pose, line, this.goal.z))
  }

  /** How many hard things he would run into on his way to x, this many metres down. */
  private hits(at: At, x: number, far: number, but?: Goal) {
    let n = 0
    const rails = layout.rails.filter((r) => r !== but?.rail && r.z < at.z + 1 + r.long && r.z > at.z - far - 1)
    const gates = layout.gates.filter((g) => g.z < at.z && g.z > at.z - far)
    for (let s = 1; s <= far; s += 1.2) {
      const [px, pz] = [at.x + (x - at.x) * smooth(s / Math.max(6, far)), at.z - s]
      for (const t of solidsNear(px, pz)) if (Math.hypot(t.x - px, t.z - pz) < t.r + 0.6) n++
      for (const r of rails) { const k = (r.z - pz) / r.long; if (k > -0.02 && k < 1 && Math.abs(r.x + r.dx * k - px) < 0.85) n++ }
      for (const g of gates) if (Math.abs(g.z - pz) < 0.7 && Math.abs(Math.abs(g.x - px) - GATE_HALF) < 0.55) n++
    }
    return n
  }
}
