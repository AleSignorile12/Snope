import * as THREE from 'three'
import type { BoardId, Ride } from './board'
import { BUILDS, type Build } from './builds'
import { cloth, dye, Piece, tube } from './cloth'
import { Gear } from './gear'
import type { Reach } from './moves'
import type { Pose, Print } from './pose'
import { Follower, Motion, Spring, type Drive } from './physics'
import { Scarf } from './scarf'
import { fallOf, grabOf, settle, smooth } from './settle'
import type { Shapes } from './shapes'
import { turnAt } from './stances/falls'
import type { P3, Stance } from './stances/stance'
import { ANKLE, boneOf, cut, paints, type Suit } from './tailor/tailor'
import { HOUSE, RAIL_IDS, type Look } from './wardrobe'

/** Anything about the rider that can be changed. What is left out stays as it is. */
export interface Outfit { board?: BoardId; ride?: Ride; look?: Look; shapes?: Shapes }

type V = THREE.Vector3
const UP = new THREE.Vector3(0, 1, 0)
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const TURN = Math.PI * 2

interface Limb { mesh: THREE.Mesh; a: V; b: V }
/** Everything that is cut from cloth, except boots. */
const PIECES = ['torso', 'seat', 'head', 'pack', 'spinner'] as const
const PAIRS = ['shins', 'thighs', 'uppers', 'lowers', 'gloves'] as const
const blank = (m: THREE.Material) => new THREE.Mesh(new THREE.BufferGeometry(), m)

/** The rider: rigid parts on joints that follow a Pose. Everything is sized by a Build. */
export class Rider {
  readonly root = new THREE.Group()
  /** Turns about the hips, for spins, flips and falls. */
  private twist = new THREE.Group()
  private lean = new THREE.Group()
  private body = new THREE.Group()
  private cloth = cloth()
  private worn = {} as Record<(typeof PIECES)[number], THREE.Mesh> & Record<(typeof PAIRS)[number], THREE.Mesh[]>
  private suit!: Suit
  /** The items the suit was cut from. Colours aren't part of it. */
  private items = ''
  private gear = new Gear(this.cloth)
  private feet = [v(), v()]
  private knees = [v(), v()]
  private hips = [v(), v()]
  private elbows = [v(), v()]
  private hands = [v(), v()]
  private limbs: Limb[] = []
  private poles: THREE.Mesh[] = []
  private scarf = new Scarf(this.cloth)
  // What makes it look heavy: everything loose lags behind, swings past and settles.
  private motion = new Motion()
  private sink = new Spring(13.5, 0.24, 0.25)
  private nod = new Spring(12, 0.26, 0.4)
  private sway = new Spring(9.5, 0.28, 0.34)
  private flap = new Spring(24, 0.22, 0.16)
  private bounce = new Spring(17, 0.17, 0.09)
  private wings: THREE.Mesh[] = []
  private spread = new Spring(10, 0.3, 0.3)
  private open = 0.36
  private thumbs = [v(), v()]
  private loose = [new Follower(), new Follower()]
  private lastLean = 0
  private turned = 0
  ride: Ride = 'board'

  constructor(private b: Build = BUILDS.slim, look: Look = HOUSE) {
    const m = this.cloth
    this.root.add(this.twist)
    this.twist.position.y = b.hip - 0.05
    this.twist.add(this.lean)
    this.lean.position.y = -this.twist.position.y
    this.lean.add(this.gear.board, this.gear.skis, this.body)
    for (const k of PIECES) this.worn[k] = blank(m)
    for (const k of PAIRS) this.worn[k] = [blank(m), blank(m)]
    const { seat, head, torso, pack, spinner, shins, thighs, uppers, lowers, gloves } = this.worn
    ;[0, 1].forEach((i) => {
      const shoulder = v((i ? 1 : -1) * b.shoulder, b.rise, -0.03)
      this.limbs.push(
        { mesh: shins[i], a: this.feet[i], b: this.knees[i] }, { mesh: thighs[i], a: this.knees[i], b: this.hips[i] },
        { mesh: uppers[i], a: shoulder, b: this.elbows[i] }, { mesh: lowers[i], a: this.elbows[i], b: this.hands[i] },
      )
      this.poles.push(new THREE.Mesh(new Piece(6).add(tube(0.018, 0.018, 1, 5), 'metal').add(tube(0.055, 0.055, 0.02, 7), 'dark', [0, -0.4, 0]).cut(), m))
    })
    head.position.set(0, b.rise + 0.05 + b.head * 0.98, -0.07)
    head.add(spinner)
    this.wings = [-1, 1].map((s) => { const w = blank(m); w.position.set(s * 0.06, 0.1, 0.05); pack.add(w); return w })
    this.lean.add(seat, ...shins, ...thighs)
    this.body.add(...uppers, ...lowers, ...gloves, ...this.poles, torso, pack, head, ...this.scarf.links)

    const thin = new Set<THREE.Object3D>(this.poles)
    this.root.traverse((o) => {
      o.layers.set(1)
      if (!thin.has(o)) o.layers.enable(2)
    })
    this.wear({ look, ride: 'board' })
  }

  wear({ board, ride, look, shapes }: Outfit) {
    if (board) this.gear.graphic(board)
    if (shapes) this.gear.shape(shapes)
    if (look) this.dress(look)
    if (!ride) return
    this.ride = ride
    this.gear.show(ride)
    this.poles.forEach((p) => (p.visible = ride === 'skis'))
  }

  prints(pose: Pose): Print[] {
    return pose.tumble && pose.tumble < 1 ? [] : this.gear.prints(this.ride)
  }

  /** New shapes only when an item changed; colours are just paint. */
  private dress(look: Look) {
    const items = RAIL_IDS.map((id) => look[id][0]).join()
    if (items !== this.items) {
      const old = this.suit
      const suit = (this.suit = cut(this.b, look))
      this.items = items
      for (const k of PIECES) {
        const g = suit[k]
        this.worn[k].visible = !!g
        if (g) this.worn[k].geometry = g
      }
      for (const k of PAIRS) this.worn[k].forEach((mesh, i) => (mesh.geometry = suit[k][i]))
      this.wings.forEach((w, i) => { w.visible = !!suit.wings; if (suit.wings) w.geometry = suit.wings[i] })
      this.gear.boot(suit)
      this.scarf.cut(suit.tail)
      if (old) for (const g of Object.values(old).flat()) if (g instanceof THREE.BufferGeometry) g.dispose()
    }
    dye(this.cloth, ...paints(look))
  }

  /** Puts the board or skis where the stance wants them, and the feet on top. */
  private stand(gear: Stance['gear'], kick: number, flap: number) {
    const skis = this.ride === 'skis'
    ;(skis ? this.gear.ski : [this.gear.board]).forEach((g, i) => {
      const a = gear[i]
      g.position.set(a.x + (skis ? (i ? 0.17 : -0.17) : 0), a.y, a.z)
      g.rotation.set(a.pitch + (i ? -kick : kick) + flap, a.yaw, a.roll, 'YXZ')
      g.updateMatrix()
      if (skis) this.feet[i].set(0, ANKLE, 0).applyMatrix4(g.matrix)
      else this.feet.forEach((f, n) => f.set((n ? 1 : -1) * this.b.stance, ANKLE, 0.02).applyMatrix4(g.matrix))
    })
  }

  /** Puts both arms where the stance has them, then brings a grabbing hand to its place on the board or ski. */
  private arms({ arms }: Stance, pose: Pose) {
    const { arm, shoulder, rise } = this.b
    const { move } = grabOf(pose, this.ride)
    ;[0, 1].forEach((i) => {
      const side = i ? 1 : -1
      const at = (to: V, [x, y, z]: P3) => to.set(side * (shoulder + x * arm), rise + y * arm, -0.03 + z * arm)
      at(this.elbows[i], arms[i * 2])
      at(this.hands[i], arms[i * 2 + 1])
      const reach: Reach | undefined = i ? move.right : move.left
      const k = smooth(pose.grab) * (1 - pose.sit) * (1 - (pose.fall ?? 0))
      if (reach && k > 0) {
        const gear = this.ride === 'skis' ? this.gear.ski[reach[0]] : this.gear.board
        const long = this.gear.reach[this.ride]
        const to = (this.ride === 'skis' ? v(reach[1], reach[2], reach[3] * long) : v(reach[1] * long, reach[2], reach[3])).applyMatrix4(gear.matrix).applyMatrix4(this.body.matrix.clone().invert())
        this.hands[i].lerp(to, k)
        this.elbows[i].lerp(v(side * shoulder, rise, -0.03).add(this.hands[i]).multiplyScalar(0.5).add(v(side * 0.11, -0.02, 0.05)), k)
      }
    })
  }

  /** Lets the hands lag and swing about their place, unless they are holding on to something. */
  private swing(d: Drive, pose: Pose, loose: number) {
    this.body.updateWorldMatrix(true, false)
    const world = this.body.matrixWorld
    const back = world.clone().invert()
    this.hands.forEach((hand, i) => {
      const place = hand.clone().applyMatrix4(world)
      const off = this.loose[i].step(d, place.clone().sub(this.root.position), loose)
      const held = (i ? grabOf(pose, this.ride).move.right : grabOf(pose, this.ride).move.left) ? smooth(pose.grab) : 0
      // A swing never pushes a hand into the snow.
      const low = pose.air ? -Infinity : Math.min(place.y, this.root.position.y + 0.1)
      const moved = place.addScaledVector(off, (1 - held) * (1 - pose.sit * 0.6))
      moved.y = Math.max(moved.y, low)
      moved.applyMatrix4(back)
      this.elbows[i].add(moved.clone().sub(hand).multiplyScalar(0.5))
      hand.copy(moved)
      this.worn.gloves[i].position.copy(hand)
    })
  }

  update(t: number, pose: Pose) {
    const { b } = this
    const { sit, fall = 0 } = pose
    const skis = this.ride === 'skis'
    const s = settle(t, pose, this.ride)
    // 1 riding forwards, -1 riding switch: turns and leans swap sides.
    const facing = Math.cos(pose.spin)
    const up = (1 - sit) * (1 - fall)
    // Low enough for the board to lie in the snow; a fall needs more room for the body.
    this.root.position.set(pose.x, pose.y - 0.045 + 0.095 * Math.min(1, fall * 4), pose.z)
    this.root.rotation.set(-pose.pitch, pose.heading, pose.bank ?? 0, 'YXZ')
    const { tumble = 0 } = pose
    const crash = fallOf(pose, this.ride)
    let [over, round, side, high] = turnAt(crash, tumble)
    if (tumble >= 1) {
      // Whole turns are done with. What is left of a lean goes away while getting up.
      const rest = smooth(Math.max(0, fall * 1.6 - 0.6))
      ;[over, round, side] = [over, round, side].map((a) => (a - Math.round(a / TURN) * TURN) * rest)
      high *= rest
    }
    this.twist.rotation.set(pose.flip + over, pose.spin + round, side, 'YXZ')
    this.twist.position.y = b.hip - 0.05 + high
    const kick = Math.sin(t * 15) * (crash.kick ?? 0) * smooth(Math.max(0, fall * 2 - 1))
    const d = this.motion.step(t, pose, crash.hits)
    // A jolt from below bends the knees; leaving the snow stretches them. Turns lean in late and a little too far.
    const soft = d.jolt.y * (1 - sit * 0.7)
    const sink = this.sink.step(d, soft * 0.36)
    const nod = this.nod.step(d, -soft * 0.46 - d.jolt.z * 0.16)
    const lean = -pose.carve * facing * 0.42 * up
    const sway = this.sway.step(d, d.fresh ? 0 : this.lastLean - lean)
    this.lastLean = lean
    this.lean.rotation.set(0, s.yaw, lean + sway, 'ZXY')
    this.stand(s.gear, kick, skis ? this.flap.step(d, soft * 0.5) : 0)

    const bob = 0.0125 * Math.sin(t * 6) * (1 - (pose.lift ?? (pose.air ? 1 : 0))) * up - sink * (1 - fall)
    const [hipY, hipZ] = [Math.max(0.15, s.hip * b.hip - bob), s.back]
    const bone = boneOf(b)
    this.worn.seat.position.set(0, hipY + 0.02, hipZ - 0.01)
    this.hips.forEach((hip, i) => {
      const side = i ? 1 : -1
      hip.set(side * b.hem[0] * 0.44, hipY, hipZ)
      // Legs keep their length, so knees bend by themselves.
      const bend = Math.sqrt(Math.max(0.006, 4 * bone * bone - this.feet[i].distanceToSquared(hip))) / 2
      const [out, high, back] = s.knee
      this.knees[i].addVectors(this.feet[i], hip).multiplyScalar(0.5).add(v(side * out, high, back).normalize().multiplyScalar(bend))
    })

    // Getting up after a fall, a shake of the head to get the snow off.
    const daze = tumble >= 1 ? 4 * fall * (1 - fall) : 0
    // Sitting, the head turns with the view, and the shoulders follow a little.
    const look = pose.look ?? { x: 0, y: 0 }
    this.body.position.set(0, hipY + 0.04, hipZ - 0.02)
    this.body.rotation.set(-s.fold - nod, s.open - look.x * 0.22 * sit, s.roll + Math.sin(t * 5) * 0.015 * up - sway * 0.5)
    this.body.updateMatrix()
    this.worn.head.rotation.set(s.fold * s.nod - nod * 0.7 + look.y * 0.35 * sit, (skis ? (1 - facing) * 0.95 : facing * 1.05) * s.gaze - look.x * 0.75 * sit + Math.sin(t * 24) * 0.3 * daze, 0, 'YXZ')

    this.worn.pack.position.set(0, b.rise * 0.6 + this.bounce.step(d, soft * 0.32), this.suit.back * 0.92)
    this.worn.pack.rotation.z = sway * 0.8
    if (this.suit.wings) {
      // Half folded while riding, tight in a tuck or in the snow, wide open in the air with a slow beat.
      const lift = pose.lift ?? (pose.air ? 1 : 0)
      const want = (0.36 + lift * 0.64) * (1 - pose.crouch * 0.6 * (1 - lift)) * (1 - 0.7 * Math.max(sit, fall))
      this.open += (want - this.open) * (d.fresh ? 1 : 1 - Math.exp(-9 * d.dt))
      const open = this.open + this.spread.step(d, soft * 0.6) + Math.sin(t * 7) * 0.07 * lift
      this.wings.forEach((w, i) => w.rotation.set(0, (i ? -1 : 1) * 1.25 * (1 - open), (i ? 1 : -1) * (0.3 * open - 0.12 + sit * 0.75)))
    }
    this.arms(s, pose)
    this.swing(d, pose, tumble > 0 && tumble < 1 ? Math.min(1, tumble / 0.1, (1 - tumble) / 0.1) : 0)
    this.wrists(s, skis, d)
    this.stretch()
    // A propeller turns with the wind.
    if (this.suit.spinner) this.worn.spinner.rotation.y = t * 2 + (this.turned += d.dt * pose.speed * 1.6)
    if (!this.suit.tail) return
    // It slides off the back and the head.
    const wide = (b.chest[0] / b.chest[1]) * this.suit.back * 1.02
    this.scarf.step(d, this.body.matrixWorld, this.root.position, v(this.suit.tail[0] > 0.2 ? 0 : -0.08, b.rise + 0.1, 0.1), [[v(0, b.rise * 0.62, 0.06), wide], [v(0, this.worn.head.position.y, -0.07), b.head * 1.08]], pose.air ? -9 : 0.05)
  }

  /** Turns each hand to follow its arm: the thumb goes up the ski pole, or forwards when there is none. */
  private wrists(s: Stance, skis: boolean, d: Drive) {
    this.worn.gloves.forEach((glove, i) => {
      const side = i ? 1 : -1
      const way = v(side * s.pole[0], s.pole[1], s.pole[2]).normalize()
      const along = v().subVectors(this.hands[i], this.elbows[i]).normalize()
      const thumb = skis ? way.clone().negate() : v(-side * 0.25, 0.4, -1)
      thumb.addScaledVector(along, -thumb.dot(along))
      const sure = thumb.length()
      // An arm that points where the thumb should go says nothing about how to turn: then the hand stays as it was, so it never flips.
      const last = this.thumbs[i]
      last.addScaledVector(along, -last.dot(along))
      if (d.fresh || last.lengthSq() < 1e-6) last.copy(thumb)
      else last.normalize().lerp(thumb.normalize(), (1 - Math.exp(-9 * d.dt)) * Math.min(1, sure * 1.6))
      if (last.lengthSq() < 1e-6) last.set(along.y, -along.x, 0.01)
      const z = last.normalize().clone().negate()
      const x = v().crossVectors(along, z).normalize()
      glove.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, along, z.crossVectors(x, along)))
      if (!skis) return
      // The pole goes through the fist, not the wrist.
      this.poles[i].quaternion.setFromUnitVectors(UP, way.clone().negate())
      this.poles[i].position.set(-side * 0.35, 0.6, 0).multiplyScalar(this.b.glove).applyQuaternion(glove.quaternion).add(this.hands[i]).addScaledVector(way, 0.4)
    })
  }

  /** Lays every sleeve and trouser leg between its two joints. */
  private stretch() {
    const d = v()
    for (const { mesh, a, b } of this.limbs) {
      d.subVectors(b, a)
      mesh.scale.y = Math.max(0.05, d.length())
      mesh.quaternion.setFromUnitVectors(UP, d.normalize())
      mesh.position.addVectors(a, b).multiplyScalar(0.5)
    }
  }
}
