import { Group, MathUtils } from 'three'
import { Trail } from '../game/trail'
import { NO_TRACK, type Berth, type Pal, type Pose, type Print } from '../rider/pose'
import { solidsNear } from '../world/layout'
import { surface } from '../world/terrain'
import { gait, legAt, type Act } from './acts'
import { Body } from './body'
import { mix, STAND, type Stand } from './joints'
import { Paws, short } from './paws'
import { PETS, stand, type PetId } from './pets'
import { PawPrints } from './prints'
import { BELOW, CLEAR, Route } from './route'

/** Metres to your side, sitting together and walking along. */
const [BY, ALONG] = [1.12, 1.9]
/** Where he comes from, to the side and behind: past the camera, or in from the edge of the picture. */
const FROM = [[3.4, 6.8], [5.8, 1.6]]
/** On foot he trots. In metres a second; nobody has to hurry up here. */
const TROT = 2.5
/** Metres two of them keep between each other. */
const ROOM = 1
/** A gap this long in seconds, or a leap this far in metres, is a cut. */
const [CUT, LEAP] = [0.12, 4]
/** Further away than this he takes a short cut you don't see. */
const LOST = 34
/** Seconds of sitting still before he falls asleep. */
const TIRED = 14
/** Slower than this he is on his paws, faster than this on his board. */
const [WALK, GLIDE] = [1.2, 2.2]
const BLEND = 0.22

const ease = (k: number) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c) }
type Phase = 'away' | 'coming' | 'asking' | 'friend' | 'leaving'

/** The mascot on the mountain. He comes running when called, asks, and only stays when he may. Then he rides his own line, and yours where it's open. */
export class Buddy {
  readonly root = new Group()
  readonly route = new Route()
  phase: Phase = 'away'
  act: Act = 'run'
  private body: Body
  private bodies = new Map<PetId, Body>()
  private paws = new Paws()
  /** What he leaves in the snow. */
  readonly steps = new PawPrints()
  private trail = new Trail(0)
  private legs = [0, 0, 0, 0]
  /** How far a landing or a bump pushes him down onto his paws, and how fast. */
  private squash = { x: 0, v: 0, vy: 0 }
  private at = { x: 0, y: 0, z: 0 }
  private since = 0
  private was: Stand = STAND
  private now: Stand = STAND
  private t = NaN
  private side = -1
  private last = { x: 0, z: 0 }
  private pace = { x: 0, z: 0 }
  private riding = false
  /** He got here on his board, so he sits on it. */
  private board = 0
  private exit = { x: 0, z: 0 }
  private wish: 'come' | 'join' | 'go' | 'there' | null = null
  /** The clock when the rider last did anything. */
  private busy = 0
  /** Little room to the sides of the picture. */
  narrow = false

  constructor(public who: PetId = 'chicco') {
    this.body = this.bodyOf(who)
    this.root.add(this.body.mesh)
    this.root.rotation.order = 'YXZ'
    this.paws.size = this.size
    this.steps.mesh.visible = false
    this.root.visible = false
  }

  /** Everybody who may be out here together. Whoever came later makes room. */
  meet(...others: Buddy[]) { for (const o of others) { this.others.push(o); o.others.push(this) } }
  private others: Buddy[] = []
  /** Later than everybody who is here already. */
  private turn = 0
  private get staying() { return this.others.filter((o) => o.phase !== 'away' && o.phase !== 'leaving').sort((a, b) => a.turn - b.turn) }
  /** The one on your other side. */
  private get beside(): Buddy | null { return this.staying[0] ?? null }
  /** Both sides are taken: a guest waits a little further out. */
  private get guest() { return this.staying.filter((o) => o.turn < this.turn).length > 1 }

  /** Made once each, so changing places costs nothing. */
  private bodyOf(who: PetId) {
    const body = this.bodies.get(who) ?? new Body(who)
    this.bodies.set(who, body)
    return body
  }
  /** Somebody else comes next. Only while nobody is there. */
  be(who: PetId) {
    if (who === this.who || this.phase !== 'away') return
    this.who = who
    this.root.remove(this.body.mesh)
    this.body = this.bodyOf(who)
    this.root.add(this.body.mesh)
    this.paws.size = this.size
  }
  private get size() { return PETS[this.who].size }
  /** Comes trotting, and asks. */
  come() { this.wish = 'come' }
  /** Yes, he may. */
  join() { this.wish = 'join' }
  /** With you already: you carry on from the middle of a ride. */
  there() { this.wish = 'there' }
  /** Not now. */
  go() { this.wish = 'go' }
  /** Gone at once, for when the picture changes. */
  vanish() { this.phase = 'away'; this.wish = this.from = null; this.root.visible = this.steps.mesh.visible = false }

  update(t: number, pose: Pose) {
    const dt = t - this.t
    const moved = [pose.x - this.last.x, pose.z - this.last.z]
    const cut = !(dt >= 0 && dt < CUT) || Math.hypot(...moved) > LEAP
    this.t = t
    this.last = { x: pose.x, z: pose.z }
    const ground = pose.ground ?? surface
    const step = cut ? 0 : dt
    if (cut) { this.since = Math.min(this.since, t); this.busy = t; this.pace = { x: 0, z: -pose.speed } }
    else if (dt) for (const [n, by] of [['x', moved[0]], ['z', moved[1]]] as const) this.pace[n] += (by / dt - this.pace[n]) * (1 - Math.exp(-dt * 12))

    // Only a friend is still there in the next picture.
    if (cut && this.phase !== 'friend') this.phase = 'away'
    this.answer(t, pose)
    this.root.visible = this.steps.mesh.visible = this.phase !== 'away'
    if (this.phase === 'away') return

    const down = (pose.tumble ?? 0) > 0.05 || (pose.fall ?? 0) > 0.3
    // You are off again before you are quite on your feet, and so is he.
    const sitting = pose.sit > 0.5 && pose.speed < WALK
    if (!sitting || pose.look?.x || pose.look?.y) this.busy = t
    const berth = this.phase === 'friend' ? pose.aboard?.[this.beside && this.beside.turn < this.turn ? 1 : 0] : undefined
    if (berth?.way) return this.carried(step, t, pose, berth)
    if (this.from) this.out(pose, cut)
    if (pose.uphill && this.phase !== 'leaving') this.leave(pose)

    const friend = this.phase === 'friend'
    const far = Math.hypot(pose.x - this.at.x, pose.z - this.at.z)
    if (friend && (cut || far > LOST)) this.back(pose, cut)
    this.route.down = down
    const { beside } = this
    this.route.taken = beside ? beside.side : 0
    this.route.second = !!beside && beside.turn < this.turn
    const slow = this.phase === 'leaving' || down || sitting || pose.speed < (this.riding ? WALK : GLIDE)
    // He brakes on his board, and only then steps off it.
    if (this.riding && slow && Math.hypot(this.route.vx, this.route.v) < TROT && !this.route.air && !this.route.rail) {
      this.riding = false
      Object.assign(this.paws, { vx: this.route.vx, vz: -this.route.v, yaw: this.root.rotation.y, there: false })
    } else if (friend && !this.riding && !slow) {
      this.riding = true
      this.route.begin(Math.sign(this.at.x - pose.x) || this.side, this.paws.speed, this.paws.vx)
    }

    let act: Act
    if (this.riding) {
      if (this.phase === 'leaving') this.route.brake(step, this.at, ground)
      else this.route.step(step, this.at, pose, this.pace, ground)
      this.side = this.route.side
      this.board = 1
      act = this.route.rail ? 'slide' : this.route.air && this.at.y - ground(this.at.x, this.at.z) > 0.16 ? 'jump' : 'ride'
    } else act = this.walk(step, t, pose, down)
    this.apart(ground)
    this.start(act, t)
    this.show(step, cut, t, pose, ground)
  }

  /** Where he hopped off to the cabin or the cannon. Null: not on the way up. */
  private from: { x: number; y: number; z: number } | null = null
  /** On the way up with you. */
  private carried(dt: number, t: number, pose: Pose, { x, y, z, way, high, heading, tip, fly }: Berth) {
    const { root, at } = this
    if (!this.from) {
      this.from = { ...at }
      this.riding = false
      this.board = 1
      this.fresh()
    }
    const { from } = this
    at.x = from.x + (x - from.x) * way
    at.y = from.y + (y - from.y) * way + 4 * way * (1 - way) * high
    at.z = from.z + (z - from.z) * way
    root.position.set(at.x, at.y, at.z)
    root.rotation.set(way < 1 ? 0.5 * Math.cos(way * Math.PI) + tip : tip, heading * ease(way), 0)
    const act = way < 1 || fly ? 'jump' : 'sit'
    // Lands on his paws.
    if (act === 'sit' && this.act === 'jump') this.squash.v = 0.7
    this.start(act, t)
    this.dress(dt, t, pose)
  }
  /** At the top: out of the cabin after you, on his board. */
  private out(pose: Pose, cut: boolean) {
    this.from = null
    if (cut || pose.speed < WALK) { this.back(pose, true); return }
    this.riding = true
    this.route.begin(Math.sign(this.at.x - pose.x) || this.side, pose.speed)
    Object.assign(this.route, { air: true, vy: 4.3 })
  }

  /** Whoever came later steps aside. */
  private apart(ground: (x: number, z: number) => number) {
    if (this.route.rail) return
    for (const m of this.others) {
      if (m.phase === 'away' || m.turn > this.turn) continue
      const [dx, dz] = [this.at.x - m.at.x, this.at.z - m.at.z]
      const far = Math.hypot(dx, dz)
      if (far >= ROOM || Math.abs(this.at.y - m.at.y) > 0.8) continue
      this.at.x += (far > 0.05 ? dx / far : 1) * (ROOM - far) * 0.2
      this.at.z += (far > 0.05 ? dz / far : 0) * (ROOM - far) * 0.2
      if (!this.route.air) this.at.y = ground(this.at.x, this.at.z)
    }
  }

  /** Somewhere new: no tracks lead there. */
  private fresh() { this.trail = new Trail(this.at.z); this.steps.clear(); this.squash = { x: 0, v: 0, vy: 0 } }

  /** What was asked of him since. */
  private answer(t: number, pose: Pose) {
    const { wish } = this
    this.wish = null
    if ((wish === 'come' || wish === 'there') && this.phase === 'away') this.turn = 1 + Math.max(0, ...this.others.map((o) => (o.phase === 'away' ? 0 : o.turn)))
    if (wish === 'come' && this.phase === 'away') {
      const n = Math.abs(Math.round(pose.z / 7))
      const other = this.beside
      const [out, behind] = FROM[(n + (other ? 1 : 0)) % 2]
      // From the side with fewer trees on it.
      const trees = (s: number) => { let k = 0; for (let i = 0; i <= 8; i++) for (const o of solidsNear(pose.x + (s * out * i) / 8, pose.z + (behind * i) / 8)) if (Math.hypot(o.x - pose.x - (s * out * i) / 8, o.z - pose.z - (behind * i) / 8) < o.r + 0.5) k++; return k }
      const first = n % 4 < 2 ? -1 : 1
      this.side = other ? -other.side : trees(first) <= trees(-first) ? first : -first
      this.at.x = pose.x + this.side * out
      this.at.z = pose.z + behind
      Object.assign(this.paws, { vx: 0, vz: 0, yaw: Math.atan2(this.side * out, behind), there: false })
      this.phase = 'coming'
      this.fresh()
      this.riding = false
      this.board = 0
      this.act = 'run'
      this.since = t
      this.was = this.now = stand('run', 0, { speed: TROT }, this.who)
    }
    if (wish === 'there' && this.phase === 'away') { this.phase = 'friend'; this.back(pose, pose.speed < WALK) }
    if (wish === 'join' && (this.phase === 'coming' || this.phase === 'asking')) this.phase = 'friend'
    if (wish === 'go' && this.phase !== 'away') this.leave(pose)
  }

  /** Off to the side and back up, out of the picture. */
  private leave(pose: Pose) {
    this.phase = 'leaving'
    this.board = 0
    const side = Math.sign(this.at.x - pose.x) || this.side
    this.exit = { x: pose.x + side * 12, z: pose.z + 9 }
  }

  /** Behind the camera, so he comes back into the picture by himself. In a new picture he is simply there. */
  private back(pose: Pose, cut: boolean) {
    if (this.beside && this.beside.turn < this.turn) this.side = -this.beside.side
    this.at.x = pose.x + this.side * (cut ? (pose.sit > 0.5 ? BY : 1.35) : 3)
    this.at.z = pose.z + (cut ? 0 : 9)
    this.at.y = (pose.ground ?? surface)(this.at.x, this.at.z)
    Object.assign(this.paws, { vx: 0, vz: this.pace.z, yaw: 0, there: cut })
    this.route.begin(this.side, -this.pace.z)
    this.fresh()
    // You fall out of the sky, and so does he.
    if (cut && pose.air && pose.y - this.at.y > 3) {
      this.at.y = pose.y - 0.6 + this.route.side * 0.5
      this.riding = true
      Object.assign(this.route, { air: true, vy: -3 })
    }
  }

  /** On his own legs: to you, along with you, or away. */
  private walk(dt: number, t: number, pose: Pose, down: boolean): Act {
    const { paws, side } = this
    const still = Math.hypot(this.pace.x, this.pace.z) < 1.5
    const here = Math.hypot(pose.x - this.at.x, pose.z - this.at.z)
    if (this.phase === 'leaving') {
      paws.step(dt, this.at, this.exit, { x: 0, z: 0 }, TROT, paws.yaw)
      if (paws.there || here > 22 || (here > 12 && this.at.z > pose.z + 7)) this.phase = 'away'
      return 'run'
    }
    let [out, behind] = down ? [CLEAR, -BELOW] : still ? [BY, 0] : [ALONG, -0.3]
    // After a fall he stays on the side he is on.
    if (down && here > 0.5) this.side = Math.sign(this.at.x - pose.x) || side
    const m = this.beside
    const on = Math.sign(this.at.x - pose.x) || this.side
    let round = false
    // Both places taken: a step further out, or behind you where the picture is narrow.
    if (this.guest) { if (this.narrow) { out = 0.5; behind = 2.1 } else out += 1.25 }
    else if (m && this.route.second && here > 0.5 && m.side === on) {
      // Both on one side. Sitting, whoever came later walks round behind you to the free place; else further out, and nobody climbs over you.
      if (still && !down && this.phase === 'friend') { this.side = -on; round = true } else { this.side = on; out += 1.2 }
    }
    const to = round ? { x: pose.x + this.side * 0.5, z: pose.z + 1.8 } : { x: pose.x + this.side * out, z: pose.z + behind }
    const you = Math.atan2(-(pose.x - to.x), -(pose.z - to.z))
    paws.step(dt, this.at, to, this.pace, Math.max(TROT, Math.hypot(this.pace.x, this.pace.z) + 1), down ? you : this.phase === 'friend' ? 0 : you * 0.45)
    if (this.phase === 'coming' && (paws.there || here < ALONG + 0.4)) this.phase = 'asking'
    if (!paws.there || round) { this.board = 0; return 'run' }
    if (this.phase !== 'friend') return 'ask'
    return down ? 'call' : t - this.busy > TIRED ? 'sleep' : 'sit'
  }

  private start(act: Act, t: number) {
    if (act === this.act) return
    // The hop onto his board belongs to the start only, not to every landing.
    const landed = act === 'ride' && (this.act === 'jump' || this.act === 'slide')
    this.was = this.now
    this.act = act
    this.since = landed ? t - 1 : t
    this.blend = t
  }
  private blend = 0

  private show(dt: number, cut: boolean, t: number, pose: Pose, ground: (x: number, z: number) => number) {
    const { root, at, paws, route } = this
    if (!this.riding) at.y = ground(at.x, at.z)
    // Snow gives a little under paws and board.
    const deep = this.riding && (route.air || route.rail) ? 0 : 0.018
    root.position.set(at.x, at.y - deep, at.z)
    this.trail.add(at.z, this.riding && deep ? at.x : NO_TRACK)
    const yaw = this.riding ? Math.atan2(-route.vx, Math.max(2, route.v)) : paws.yaw
    root.rotation.y = this.riding && !cut ? root.rotation.y + short(yaw - root.rotation.y) * (1 - Math.exp(-dt * (route.air ? 2 : 10))) : yaw
    // He stands on the slope the way he faces.
    const [sin, cos] = [Math.sin(root.rotation.y), Math.cos(root.rotation.y)]
    const at2 = (f: number, r: number) => ground(at.x - sin * f + cos * r, at.z - cos * f - sin * r)
    let slope = Math.atan((at2(0.4, 0) - at2(-0.4, 0)) / 0.8)
    let bank = Math.atan((at2(0, 0.3) - at2(0, -0.3)) / 0.6)
    if (this.riding && route.rail) { slope = Math.atan2(route.vy, Math.max(1, route.v)); bank = 0 }
    else if (this.riding && route.air) { slope = MathUtils.clamp(Math.atan2(route.vy, Math.max(6, route.v)), -0.5, 0.45); bank = 0 }
    const free = cut ? 1 : 1 - Math.exp(-dt * (this.riding && route.air ? 5 : 14))
    root.rotation.x += (MathUtils.clamp(slope, -0.7, 0.7) - root.rotation.x) * free
    root.rotation.z += (MathUtils.clamp(bank, -0.55, 0.55) - root.rotation.z) * free
    this.dress(dt, t, pose)
    if (this.act === 'run') this.tread(ground)
  }

  /** Puts his body in the stand of what he is doing. */
  private dress(dt: number, t: number, pose: Pose) {
    const { root, at, paws, route } = this
    const you = short(Math.atan2(-(pose.x - at.x), -(pose.z - 0.35 - at.z)) - root.rotation.y)
    const next = stand(this.act, t - this.since, {
      t, speed: this.riding ? route.v : paws.gait / this.size, carve: route.carve, you: MathUtils.clamp(you, -1.25, 1.25), look: pose.look ?? { x: 0, y: 0 }, stride: paws.stride, board: this.board,
    }, this.who)
    this.now = mix(this.was, next, ease((t - this.blend) / BLEND))
    this.weigh(dt)
    const { x } = this.squash
    this.body.pose({ ...this.now, high: this.now.high - x, neck: this.now.neck - x * 1.6, tail: this.now.tail - x * 3, fold: this.now.fold + x * 5 })
  }

  /** What comes up from the snow goes into his legs, not into all of him: landings, and every bump on the way. */
  private weigh(dt: number) {
    const s = this.squash
    const vy = this.riding ? this.route.vy : 0
    if (dt > 0 && this.riding && !this.route.air) s.v += MathUtils.clamp(vy - s.vy, -0.5, 6) * 0.3
    s.vy = vy
    for (let left = dt; left > 0; left -= 0.01) { const h = Math.min(0.01, left); s.v += (-210 * s.x - 17 * s.v) * h; s.x += s.v * h }
    s.x = MathUtils.clamp(s.x, -0.03, 0.12)
  }

  /** A print where a paw comes down. */
  private tread(ground: (x: number, z: number) => number) {
    const { now, at, size } = this
    const { off } = gait(this.paws.gait / size)
    const [sin, cos] = [Math.sin(this.paws.yaw), Math.cos(this.paws.yaw)]
    off.forEach((o, i) => {
      const u = legAt(this.paws.stride, o)
      const down = u < this.legs[i] - 0.5
      this.legs[i] = u
      if (!down) return
      const side = (i % 2 ? now.frx : now.flx) * size
      const z = [now.flz, now.frz, now.hlz, now.hrz][i] * size
      const [x, zz] = [at.x + side * cos + z * sin, at.z - side * sin + z * cos]
      const y = ground(x, zz)
      this.steps.add(x, y, zz, (ground(x + 0.2, zz) - ground(x - 0.2, zz)) / 0.4, (ground(x, zz + 0.2) - ground(x, zz - 0.2)) / 0.4, size)
    })
    this.steps.shade()
  }

  /** Himself, the way the snow sees him. */
  get pal(): Pal | null {
    if (this.phase === 'away' || this.from) return null
    const { at, route, riding } = this
    const speed = riding ? route.v : this.paws.speed
    return {
      pose: {
        ...at, speed, heading: this.root.rotation.y, pitch: 0, carve: riding ? route.carve : 0, brake: 0, crouch: 0, grab: 0, sit: 0, spin: 0, flip: 0,
        air: riding && route.air, rail: riding && !!route.rail, trailX: this.trail.at(at.z, riding && !route.air && !route.rail ? at.x : NO_TRACK),
      },
      prints: this.prints(),
    }
  }

  /** His board on the snow. */
  private prints(): Print[] {
    if (this.phase === 'away' || this.act !== 'ride' && !(this.board && (this.act === 'sit' || this.act === 'sleep'))) return []
    const { x, y, z } = this.at
    const h = this.root.rotation.y
    return [{ x, y, z, dx: -Math.sin(h), dz: -Math.cos(h), half: 0.44 * this.size, wide: 0.13 * this.size }]
  }
}
