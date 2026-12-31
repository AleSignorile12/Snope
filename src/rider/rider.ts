import { calm } from '../look/motion'
import * as THREE from 'three'
import type { BoardId, Ride } from './board'
import { deeds } from './live'
import { BUILDS, type Build } from './builds'
import { cloth, dye } from './cloth'
import { Drape } from './drape'
import { Gear } from './gear'
import { badge } from './kits'
import type { Reach } from './moves'
import { cutName, nationOf } from './nations'
import type { Pose, Print } from './pose'
import { Follower, Motion, Spring, type Drive } from './physics'
import { Plant } from './plant'
import { Scarf } from './scarf'
import { fallOf, grabOf, settle, smooth } from './settle'
import type { Shapes } from './shapes'
import { turnAt } from './stances/falls'
import type { P3, Stance } from './stances/stance'
import { ANKLE, boneOf, cut, paints, type Suit } from './tailor/tailor'
import { PLUG } from './tailor/wires'
import { bust } from './tailor/face'
import { ghost, type Solo } from './solo'
import { HOUSE, RAIL_IDS, type Look } from './wardrobe'

/** Anything about the rider that can be changed. What is left out stays as it is. */
export interface Outfit { board?: BoardId; ride?: Ride; look?: Look; shapes?: Shapes }

type V = THREE.Vector3
/* Clothes that light up, glitter or burn are listed in live.ts. */
const UP = new THREE.Vector3(0, 1, 0)
const DOWN = new THREE.Vector3(0, -1, 0)
/** A sleeve that hangs straight down, its outside to the side. */
const HANGING = new THREE.Quaternion(1, 0, 0, 0)
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const TURN = Math.PI * 2
/** Not crashing or lying in the snow. */
const upright = ({ tumble = 0, fall = 0 }: Pose) => !tumble || (tumble >= 1 && fall < 0.6)

interface Limb { mesh: THREE.Mesh; a: V; b: V; arm?: true }
/** Everything that is cut from cloth, except boots. */
const PIECES = ['torso', 'seat', 'head', 'pack', 'spinner'] as const
const PAIRS = ['shins', 'thighs', 'uppers', 'lowers', 'gloves', 'poles'] as const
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
  /** What the clothes do by themselves, and how much of their showing off is left. */
  private alive = ''
  private party = 0
  private gear = new Gear(this.cloth)
  private feet = [v(), v()]
  /** How long a leg is, stretched out. */
  get reach() { return boneOf(this.b) * 2 }
  private knees = [v(), v()]
  private hips = [v(), v()]
  private elbows = [v(), v()]
  private hands = [v(), v()]
  private limbs: Limb[] = []
  private scarf = new Scarf(this.cloth)
  private drape = new Drape(this.cloth)
  // What makes it look heavy: everything loose lags behind, swings past and settles.
  private motion = new Motion()
  private sink = new Spring(13.5, 0.24, 0.25)
  private nod = new Spring(12, 0.26, 0.4)
  private sway = new Spring(9.5, 0.28, 0.34)
  private flap = new Spring(24, 0.22, 0.16)
  private bounce = new Spring(17, 0.17, 0.09)
  private plant = new Plant()
  private wings: THREE.Mesh[] = []
  private spread = new Spring(10, 0.3, 0.3)
  private open = 0.36
  private thumbs = [v(), v()]
  private loose = [new Follower(), new Follower()]
  private lastLean = 0
  private turned = 0
  ride: Ride = 'board'
  /** Shows one thing only, for the pictures in the wardrobe. The body under it is a pale dummy. */
  only: Solo | null = null
  private bust: THREE.Mesh

  constructor(private b: Build = BUILDS.slim, look: Look = HOUSE) {
    const m = this.cloth
    this.root.add(this.twist)
    this.twist.position.y = b.hip - 0.05
    this.twist.add(this.lean)
    this.lean.position.y = -this.twist.position.y
    this.lean.add(this.gear.board, this.gear.skis, this.body)
    for (const k of PIECES) this.worn[k] = blank(m)
    for (const k of PAIRS) this.worn[k] = [blank(m), blank(m)]
    const { seat, head, torso, pack, spinner, shins, thighs, uppers, lowers, gloves, poles } = this.worn
    ;[0, 1].forEach((i) => {
      const shoulder = v((i ? 1 : -1) * b.shoulder, b.rise, -0.03)
      this.limbs.push(
        { mesh: shins[i], a: this.feet[i], b: this.knees[i] }, { mesh: thighs[i], a: this.knees[i], b: this.hips[i] },
        { mesh: uppers[i], a: shoulder, b: this.elbows[i], arm: true }, { mesh: lowers[i], a: this.elbows[i], b: this.hands[i], arm: true },
      )
    })
    head.position.set(0, b.rise + 0.05 + b.head * 1.3, -0.07)
    // Longer than wide, like heads are.
    head.scale.set(0.93, 1.12, 1)
    this.bust = new THREE.Mesh(bust(b.head), m)
    head.add(spinner, this.bust)
    this.wings = [-1, 1].map((s) => { const w = blank(m); w.position.set(s * 0.06, 0.1, 0.05); pack.add(w); return w })
    this.lean.add(seat, ...shins, ...thighs)
    this.body.add(...uppers, ...lowers, ...gloves, ...poles, torso, pack, head, this.drape.hem, this.drape.cord, ...this.scarf.links)

    this.whole()
    this.wear({ look, ride: 'board' })
  }

  wear({ board, ride, look, shapes }: Outfit) {
    if (board) this.gear.graphic(board)
    if (shapes) this.gear.shape(shapes)
    if (look) this.dress(look)
    if (!ride) return
    this.ride = ride
    this.gear.show(ride)
    this.arm()
  }

  /** Poles are for skis, and for those who want them. */
  private arm() { for (const p of this.worn.poles) p.visible = this.ride === 'skis' && !!this.suit.poles }

  /** Everything shows, as it does unless solo was asked for. */
  whole() {
    this.only = null
    this.bust.visible = false
    const thin = new Set<THREE.Object3D>(this.worn.poles)
    this.root.traverse((o) => {
      o.layers.set(1)
      if (!thin.has(o)) o.layers.enable(2)
    })
  }

  /** What belongs in a picture of one thing. */
  solo(id: Solo, item: string): THREE.Mesh[] {
    this.only = id
    this.bust.visible = true
    const { torso, seat, head, spinner, pack, shins, thighs, uppers, lowers, gloves, poles } = this.worn
    const { deck, blades, bindings } = this.gear
    const { hem, cord } = this.drape
    const top = [torso, hem, ...uppers, ...lowers]
    const sets: Record<Solo, THREE.Mesh[]> = {
      jacket: top, shirt: top, trousers: [seat, ...shins, ...thighs, ...(item === 'bib' ? [torso] : [])],
      head: [head, spinner, this.bust], eyes: [head, this.bust], hair: [head, this.bust], beard: [head, this.bust], ears: [head, cord, this.bust], gloves: [gloves[1]], poles: item === 'none' ? [gloves[1]] : [poles[1]], boots: [bindings[1], shins[1]],
      pack: [torso, hem, pack, ...this.wings], extra: item === 'warmer' ? [head, this.bust] : [torso, hem, pack, ...this.scarf.links], gear: this.ride === 'skis' ? blades : [deck],
    }
    const on = new Set(sets[id])
    // On a layer no camera looks at. What an item leaves out stays hidden as it was.
    this.root.traverse((o) => { if (o instanceof THREE.Mesh) o.layers.set(on.has(o) ? 1 : 5) })
    return sets[id].filter((m) => m.visible)
  }

  prints(pose: Pose): Print[] {
    return pose.tumble && pose.tumble < 1 ? [] : this.gear.prints(this.ride)
  }

  /** New shapes only when an item changed; colours are just paint. */
  private dress(look: Look) {
    const items = RAIL_IDS.map((id) => cutName(look[id])).join() + `${look.jacket[4] ?? ''},${look.extra[4] ?? ''}`
    if (items !== this.items) {
      const old = this.suit
      const suit = (this.suit = cut(this.b, look))
      this.items = items
      for (const k of PIECES) {
        const g = suit[k]
        this.worn[k].visible = !!g
        if (g) this.worn[k].geometry = g
      }
      for (const k of PAIRS) this.worn[k].forEach((mesh, i) => { const g = suit[k]?.[i]; if (g) mesh.geometry = g })
      this.arm()
      this.wings.forEach((w, i) => { w.visible = !!suit.wings; if (suit.wings) w.geometry = suit.wings[i] })
      this.gear.boot(suit)
      this.scarf.cut(suit.tail)
      this.drape.cut(suit.hems, suit.wide, !!suit.cords)
      if (old) for (const g of Object.values(old).flat()) if (g instanceof THREE.BufferGeometry) g.dispose()
    }
    dye(this.cloth, ...ghost(paints(look), this.only), deeds(look))
    badge(this.cloth, !this.only || this.only === 'jacket' ? nationOf(look.jacket) : null, !this.only || this.only === 'trousers' ? nationOf(look.trousers) : null)
    // Something new that parties shows it once, so you know.
    const now = JSON.stringify(deeds(look))
    if (now !== this.alive) this.party = 1
    this.alive = now
  }

  /** Puts the board or skis where the stance wants them, and the feet on top. */
  private stand(d: Drive, pose: Pose, gear: Stance['gear'], kick: number, flap: number) {
    const skis = this.ride === 'skis'
    const gears = skis ? this.gear.ski : [this.gear.board]
    gears.forEach((g, i) => {
      const a = gear[i]
      g.position.set(a.x + (skis ? (i ? 0.17 : -0.17) : 0), a.y, a.z)
      g.rotation.set(a.pitch + (i ? -kick : kick) + flap, a.yaw, a.roll, 'YXZ')
    })
    this.plant.gear(d, pose, this.root, this.lean, gears, this.gear.sole(this.ride), this.ride)
    gears.forEach((g, i) => {
      g.updateMatrix()
      if (skis) this.feet[i].set(0, ANKLE, 0).applyMatrix4(g.matrix)
      else this.feet.forEach((f, n) => f.set((n ? 1 : -1) * this.b.stance, ANKLE, 0.02).applyMatrix4(g.matrix))
    })
  }

  /** Puts both arms where the stance has them, then brings a grabbing hand to its place on the board or ski. */
  private arms({ arms }: Stance, pose: Pose) {
    const { arm, shoulder, rise } = this.b
    const { move, more } = grabOf(pose, this.ride)
    const { tweak = 0 } = pose
    ;[0, 1].forEach((i) => {
      const side = i ? 1 : -1
      const at = (to: V, [x, y, z]: P3) => to.set(side * (shoulder + x * arm), rise + y * arm, -0.03 + z * arm)
      at(this.elbows[i], arms[i * 2])
      at(this.hands[i], arms[i * 2 + 1])
      // The bigger version may bring in the other hand, or let go with this one.
      const [first, then]: (Reach | undefined)[] = i ? [move.right, more.right] : [move.left, more.left]
      const near = smooth(pose.grab) * (1 - pose.sit) * (1 - (pose.fall ?? 0))
      for (const [reach, k] of [[first, near], [then, near * smooth(tweak)]] as const) if (reach && k > 0) {
        const gear = this.ride === 'skis' ? this.gear.ski[reach[0]] : this.gear.board
        const long = this.gear.reach[this.ride]
        const to = (this.ride === 'skis' ? v(reach[1], reach[2], reach[3] * long) : v(reach[1] * long, reach[2], reach[3])).applyMatrix4(gear.matrix).applyMatrix4(this.body.matrix.clone().invert())
        this.hands[i].lerp(to, k)
        this.elbows[i].lerp(v(side * shoulder, rise, -0.03).add(this.hands[i]).multiplyScalar(0.5).add(v(side * 0.11, -0.02, 0.05)), k)
      }
      if (pose.puzzle && i) {
        // The right hand on the back of the head, wherever that is looking, with the elbow out.
        const { head } = this.worn
        const r = this.b.head
        const to = v(r * (0.2 + pose.puzzle.rub * 0.3), r * (1 + pose.puzzle.rub * 0.14), r * 0.62).applyEuler(head.rotation).add(head.position)
        this.hands[i].lerp(to, pose.puzzle.hand)
        this.elbows[i].lerp(v(shoulder + arm * 0.3, rise + arm * 0.16, arm * (this.ride === 'skis' ? 0.08 : 0.42)), pose.puzzle.hand)
      }
      if (pose.stroke?.hand === i) {
        this.body.updateWorldMatrix(true, false)
        const from = v(side * shoulder, rise, -0.03)
        const way = v(pose.stroke.x, pose.stroke.y, pose.stroke.z).applyMatrix4(this.body.matrixWorld.clone().invert()).sub(from).clampLength(0, 0.74 * arm)
        const k = smooth(pose.stroke.k)
        this.hands[i].lerp(way.clone().add(from), k)
        this.elbows[i].lerp(way.multiplyScalar(0.5).add(from).add(v(0, -0.05, 0.06)), k)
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
      const { move, more } = grabOf(pose, this.ride)
      const side = i ? 'right' : 'left'
      const held = pose.puzzle && i ? pose.puzzle.hand : pose.stroke?.hand === i ? smooth(pose.stroke.k) : move[side] ? smooth(pose.grab) : more[side] ? smooth(pose.grab) * (pose.tweak ?? 0) : 0
      const moved = place.addScaledVector(off, (1 - held) * (1 - pose.sit * 0.6))
      // Never into the snow, unless lying in it.
      if (upright(pose)) {
        const elbow = this.elbows[i].clone().applyMatrix4(world)
        this.plant.hand(moved, 1.6 * this.b.glove * Math.max(0, elbow.sub(moved).normalize().y))
      }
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
    // Digging out of the snow: a hard wriggle with every scoop.
    const dig = Math.max(0, 1 - (pose.dug ?? 9) / 0.35)
    this.twist.rotation.set(pose.flip + over, pose.spin + round + Math.sin(t * 31) * 0.22 * dig, side + Math.sin(t * 43) * 0.12 * dig, 'YXZ')
    this.twist.position.y = b.hip - 0.05 + high + 0.1 * dig
    const kick = Math.sin(t * 15) * (crash.kick ?? 0) * smooth(Math.max(0, fall * 2 - 1)) + Math.sin(t * 26) * 0.25 * dig
    const d = this.motion.step(t, pose, crash.hits)
    // A jolt from below bends the knees; leaving the snow stretches them. Turns lean in late and a little too far.
    const soft = d.jolt.y * (1 - sit * 0.7)
    const sink = this.sink.step(d, soft * 0.36)
    const nod = this.nod.step(d, -soft * 0.46 - d.jolt.z * 0.16)
    const lean = -pose.carve * facing * 0.42 * up
    const sway = this.sway.step(d, d.fresh ? 0 : this.lastLean - lean)
    this.lastLean = lean
    this.lean.rotation.set(0, s.yaw, lean + sway, 'ZXY')
    this.stand(d, pose, s.gear, kick, skis ? this.flap.step(d, soft * 0.5) : 0)

    // Standing still they breathe. Riding, only the snow moves them: a steady bob on top of that is what hovering looks like.
    const calmly = Math.max(0, 1 - pose.speed / 4)
    const bob = 0.0125 * Math.sin(t * 2.6) * calmly * up - sink * (1 - fall)
    const bone = boneOf(b)
    const hipZ = s.back
    // Never higher than the legs are long.
    const hipY = Math.max(0.15, Math.min(s.hip * b.hip - bob, ...this.feet.map((f, i) => {
      return f.y + Math.sqrt(Math.max(0, 3.96 * bone * bone - ((i ? 1 : -1) * b.hem[0] * 0.44 - f.x) ** 2 - (hipZ - f.z) ** 2))
    })))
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
    const { puzzle } = pose
    this.body.rotation.set(-s.fold - nod, s.open - look.x * 0.22 * sit - (puzzle?.turn ?? 0) * 0.25, s.roll + Math.sin(t * 5) * 0.015 * up * calmly - sway * 0.5)
    this.body.updateMatrix()
    this.worn.head.rotation.set(s.fold * s.nod - nod * 0.7 + look.y * 0.35 * sit, (skis ? (1 - facing) * 0.95 : facing * 1.05) * s.gaze + (pose.bench ? 0.45 * sit : 0) - look.x * 0.75 * sit + Math.sin(t * 24) * 0.3 * daze, 0, 'YXZ')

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
    if (puzzle) {
      const { rotation } = this.worn.head
      rotation.set(rotation.x + puzzle.tilt * 0.12, rotation.y - puzzle.turn * 0.75, rotation.z + puzzle.tilt * 0.2)
    }
    this.arms(s, pose)
    this.swing(d, pose, tumble > 0 && tumble < 1 ? Math.min(1, tumble / 0.1, (1 - tumble) / 0.1) : 0)
    this.wrists(s, skis, d, upright(pose))
    this.stretch()
    this.hang()
    this.shine(t, pose, d.dt)
    // A propeller turns with the wind.
    if (this.suit.spinner) this.worn.spinner.rotation.y = t * 2 + (this.turned += d.dt * pose.speed * 1.6)
    if (!this.suit.tail) return
    // It slides off the back and the head.
    const wide = (b.chest[0] / b.chest[1]) * this.suit.back * 1.02
    this.scarf.step(d, this.body.matrixWorld, this.root.position, v(this.suit.tail[0] > 0.2 ? 0 : -0.08, b.rise + 0.1, 0.1), [[v(0, b.rise * 0.62, 0.06), wide], [v(0, this.worn.head.position.y, -0.07), b.head * 1.08]], pose.air ? -9 : 0.05)
  }

  /** Wearing lights. */
  get glows() { return this.suit.bulbs.length > 0 }

  /** The lights take turns, one colour after the other, slowly. Each swells and dims, none goes out. */
  private shine(t: number, pose: Pose, dt: number) {
    const { uBulbs, uBulbCount, uTime, uLift, uCheer } = this.cloth.uniforms
    this.party = Math.max(0, this.party - dt / 1.6)
    uTime.value = calm.matches ? 0 : t
    uLift.value = pose.rail ? 0 : pose.lift ?? (pose.air ? 1 : 0)
    uCheer.value = Math.min(1, Math.max(this.party, pose.cheer ?? 0) * 2.5)
    const { bulbs } = this.suit
    uBulbCount.value = bulbs.length
    bulbs.forEach((at, i) => {
      const p = v(...at).applyMatrix4(this.body.matrixWorld)
      const wave = 0.5 + 0.5 * Math.cos((t / 2.4 - (i % 3) / 3) * Math.PI * 2)
      uBulbs.value[i].set(p.x, p.y, p.z, calm.matches ? 0.85 : 0.3 + 0.7 * smooth(wave))
    })
  }

  /** Lays the hem over the legs, and the cords of the earbuds from the ears to the chest. */
  private hang() {
    const { b, suit, drape } = this
    const back = this.body.matrix.clone().invert()
    const at = (p: V) => p.clone().applyMatrix4(back)
    if (suit.hems.length) {
      const [hip, knee] = suit.legs
      drape.hang([0, 1].flatMap((i): [V, V, number, number][] => {
        const bend = at(this.knees[i])
        return [[at(this.hips[i]), bend, hip, knee], [bend, at(this.feet[i]), knee, b.leg[0]]]
      }), v(0, -1, 0).transformDirection(back))
    }
    if (!suit.cords) return
    const { head } = this.worn
    head.updateMatrix()
    drape.tie([-1, 1].map((s) => v(s * PLUG[0], PLUG[1], PLUG[2]).multiplyScalar(b.head).applyMatrix4(head.matrix)), v(...suit.cords.meet), suit.cords.collar.map((c) => v(...c)))
  }

  /** Turns each hand to follow its arm: the thumb goes up the ski pole, or forwards when there is none. */
  private wrists(s: Stance, skis: boolean, d: Drive, clear: boolean) {
    const world = this.body.matrixWorld
    const back = world.clone().invert()
    this.worn.gloves.forEach((glove, i) => {
      const side = i ? 1 : -1
      const way = v(side * s.pole[0], s.pole[1], s.pole[2]).normalize()
      const along = v().subVectors(this.hands[i], this.elbows[i]).normalize()
      if (skis) way.copy(this.plant.flick(d, i, way))
      if (skis && clear) {
        way.transformDirection(world)
        // From the middle of the fist.
        this.plant.pole(this.hands[i].clone().addScaledVector(along, 0.6 * this.b.glove).applyMatrix4(world), way, 0.9)
        way.transformDirection(back)
      }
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
      this.worn.poles[i].quaternion.setFromUnitVectors(UP, way.clone().negate())
      this.worn.poles[i].position.set(-side * 0.35, 0.6, 0).multiplyScalar(this.b.glove).applyQuaternion(glove.quaternion).add(this.hands[i]).addScaledVector(way, 0.4)
    })
  }

  /** Lays every sleeve and trouser leg between its two joints. */
  private stretch() {
    const d = v()
    for (const { mesh, a, b, arm } of this.limbs) {
      d.subVectors(b, a)
      mesh.scale.y = Math.max(0.05, d.length())
      // Arms are turned from hanging down, so what is sewn on the outside of a sleeve stays there.
      if (arm) mesh.quaternion.setFromUnitVectors(DOWN, d.normalize()).multiply(HANGING)
      else mesh.quaternion.setFromUnitVectors(UP, d.normalize())
      mesh.position.addVectors(a, b).multiplyScalar(0.5)
    }
  }
}
