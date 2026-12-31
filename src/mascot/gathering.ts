import { CircleGeometry, ConeGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry, Vector3, type BufferGeometry, type Material, type Object3D } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Actor } from '../rider/pose'
import { Preview, snowy } from '../rider/preview'
import type { Act } from './acts'
import { Body } from './body'
import { Burst } from './burst'
import { mix, type Stand } from './joints'
import { PET_IDS, PETS, stand, type PetId } from './pets'

/** Somebody who is still under the snow. deep: how far down it stands, so that only the tallest bit of it shows. back: moved back, so a long neck ends in the middle of the heap. */
export interface Hidden { id: string; root: Object3D; deep: number; back?: number }

type Place = [x: number, z: number]
/** A place in the snow for everybody, in the order of PET_IDS and then the ones who can't ride yet. z grows towards you. */
const WIDE: Place[] = [[0.1, 1.5], [-1.2, 1.4], [1.3, 1.35], [-2.45, 0.95], [-2.15, -0.8], [-0.7, -0.6], [0.95, -0.75], [2.8, 0.9], [2.6, -0.95], [-3.65, -0.75], [3.85, -1.05], [-3.3, -2.9], [-1.75, -2.7], [0.1, -3], [1.75, -2.8]]
const TALL: Place[] = [[0.05, 3.1], [-1, 2.2], [1.05, 2.1], [-1.1, 0.15], [-1.15, -1.9], [0, 0.95], [1.1, -0.05], [0.05, -1.1], [1.15, -2.1], [-1.15, -4], [0, -3.3], [1.15, -4.2], [-1.15, -6.5], [0.05, -5.6], [1.1, -6.6]]
/** Half the width and half the height that have to fit, how steeply you look down, and how far the picture is moved. */
const VIEWS = { wide: { w: 4.15, h: 2.05, steep: 0.33, up: -0.13, z: -0.6 }, tall: { w: 1.95, h: 3.1, steep: 0.44, up: -0.03, z: -1.7 } }
const TAN = Math.tan((17 * Math.PI) / 180)

const { sin, cos, PI, max, min } = Math
const ease = (k: number) => { const c = max(0, min(1, k)); return c * c * (3 - 2 * c) }
/** Seconds: from everybody to one of them, a hop onto the board, from one act to the next. */
const [GLIDE, HOP, BLEND] = [0.7, 0.62, 0.3]

interface Free { id: PetId; body: Body; root: Group; act: Act; since: number; from: number; was: Stand | null; now: Stand | null; hop: number; aboard: boolean; out: number }

const nobody = (root: Group): Actor => ({ root, ride: 'board', wear() {}, update() {}, prints: () => [] })
const merged = (parts: [BufferGeometry, Place, number, [number, number, number]?][]) =>
  mergeGeometries(parts.map(([g, [x, z], y, s = [1, 1, 1]]) => g.clone().scale(...s).translate(x, y, z)))

/** Your pets out in the snow together, and a heap for everybody who is still in it. Pure drawing: who is chosen comes from outside. */
export class Gathering {
  private world = new Group()
  private view: Preview
  private free: Free[]
  private spots = new Map<string, Group>()
  private tall = false
  private order: string[]
  /** Close to this one, since when, and where the camera set off. */
  private near: string | null = null
  private left = -9
  private snow!: Material
  private burst: Burst | null = null
  private eye = new Vector3()
  private at = new Vector3()
  private shift: [number, number] = [0, 0]
  private start = { eye: new Vector3(), at: new Vector3(), shift: [0, 0] as [number, number] }

  constructor(canvas: HTMLCanvasElement, have: PetId[], private hidden: Hidden[]) {
    this.view = new Preview(canvas, 2, 2, nobody(this.world))
    this.order = [...PET_IDS, ...hidden.map((h) => h.id).filter((id) => !PET_IDS.includes(id as PetId))]
    const spot = (id: string, wide: number) => {
      const g = new Group()
      const shade = new Mesh(new CircleGeometry(wide, 18).rotateX(-PI / 2).scale(1, 1, 0.75), snowy('#b5d1e8', '#b5d1e8'))
      shade.position.y = 0.012
      g.add(shade)
      this.spots.set(id, g)
      this.world.add(g)
      return g
    }
    this.free = have.map((id) => {
      const body = new Body(id)
      const root = new Group().add(body.mesh)
      spot(id, 0.36 * PETS[id].size).add(root)
      return { id, body, root, act: 'sit', since: -20, from: -9, was: null, now: null, hop: -9, aboard: false, out: -9 }
    })
    const dome = new SphereGeometry(1, 14, 8)
    const heap = merged([[dome, [0, 0], 0, [0.36, 0.33, 0.36]], [dome, [-0.27, 0.05], 0, [0.22, 0.2, 0.22]], [dome, [0.28, -0.04], 0, [0.23, 0.18, 0.23]], [dome, [0.05, -0.2], 0, [0.2, 0.15, 0.2]]])
    const white = snowy('#ffffff', '#cddbea')
    this.snow = white
    for (const h of hidden) spot(h.id, 0.56).add(h.root, new Mesh(heap, white))
    this.scenery()
  }

  /** Pines and hills behind them, and the ground, which is only there to be in the way of whoever is under it. */
  private scenery() {
    const ground = new Mesh(new PlaneGeometry(80, 80).rotateX(-PI / 2), new MeshBasicMaterial({ colorWrite: false }))
    ground.renderOrder = -1
    const cone = new ConeGeometry(1, 1, 7, 1, true)
    const trees: [number, number, number][] = [[-5.8, -4.8, 1.1], [-4.6, -6.4, 0.9], [-7.2, -6.8, 1.35], [5.4, -5.2, 1.15], [6.8, -6.4, 1.4], [4.1, -7, 0.85], [-2.2, -8.6, 0.9], [2.1, -9, 1], [-8.6, -5.4, 1.2], [8.5, -5.6, 1.3]]
    const pines = merged(trees.flatMap(([x, z, s]): [BufferGeometry, Place, number, [number, number, number]][] => [0, 1, 2].map((i) => [cone, [x, z], (0.62 + i * 0.52) * s, [(0.62 - i * 0.16) * s, 0.86 * s, (0.62 - i * 0.16) * s]])))
    const caps = merged(trees.map(([x, z, s]) => [cone, [x, z], 1.93 * s, [0.17 * s, 0.4 * s, 0.17 * s]]))
    const hills = merged(([[-9, 7, 2.2], [-3.5, 5, 1.5], [2.5, 6.4, 2], [9.5, 7, 1.7]] as const).map(([x, w, h]) => [new SphereGeometry(1, 20, 8), [x, -14], 0, [w, h, 2]]))
    const add = (g: BufferGeometry, m: Material) => this.world.add(new Mesh(g, m))
    this.world.add(ground)
    add(hills, snowy('#dcebf2', '#c3dbe8'))
    add(pines, snowy('#4d8f7a', '#2b5a63'))
    add(caps, snowy('#ffffff', '#cddbea'))
  }

  size(w: number, h: number) {
    this.view.size(w, h)
    this.tall = h > w
    this.order.forEach((id, i) => {
      const [x, z] = (this.tall ? TALL : WIDE)[i]
      const g = this.spots.get(id)
      // They were drawn looking away from the camera of the game. Here they look at you.
      g?.position.set(x, 0, z)
      if (g) for (const c of g.children.slice(1)) c.rotation.y = PI - x * 0.09
    })
    this.aim(9e9)
  }

  /** Where everybody is in the picture, as parts of it from the top left: the middle, the top of the head and the feet, and half the width. */
  boxes() {
    const { eye, at, shift } = this.camera(null)
    this.view.stage(eye, at, ...shift)
    return this.order.flatMap((id) => {
      const g = this.spots.get(id)
      if (!g) return []
      const pet = PETS[id as PetId]
      const high = this.free.some((f) => f.id === id) ? 0.82 * pet.size : 0.62
      const [x] = this.view.spot(g.position)
      // Under the front of the board, so the name covers nobody's feet.
      const [, y] = this.view.spot(g.position.clone().setZ(g.position.z + 0.42))
      const [side] = this.view.spot(g.position.clone().setX(g.position.x + 0.5))
      return [{ id, x, y, top: this.view.spot(g.position.clone().setY(high))[1], half: side - x }]
    })
  }

  private camera(id: string | null) {
    const aspect = this.view.canvas.width / this.view.canvas.height
    if (!id) {
      const v = this.tall ? VIEWS.tall : VIEWS.wide
      const far = max(v.w / (TAN * aspect), v.h / TAN)
      const at = new Vector3(0, 0.3, v.z)
      return { at, eye: new Vector3(0, 0.3 + sin(v.steep) * far, v.z + cos(v.steep) * far), shift: [0, aspect > 2 ? 0 : v.up] as [number, number] }
    }
    const { x, z } = this.spots.get(id)!.position
    const size = PETS[id as PetId]?.size ?? 1
    // Beside the words (which are wider on a small phone held sideways), or above them on an upright one.
    const far = (this.tall ? 3.8 : 2.75) * size
    return { at: new Vector3(x, 0.42 * size, z), eye: new Vector3(x + 0.55, 0.42 * size + 0.62, z + far), shift: (this.tall ? [0, 0.235] : [this.view.canvas.height < 130 ? 0.31 : 0.22, 0]) as [number, number] }
  }

  /** Goes close to one of them, or back to everybody. */
  look(id: string | null, t: number, cut = false) {
    this.start = { eye: this.eye.clone(), at: this.at.clone(), shift: [...this.shift] }
    this.near = id
    this.left = cut ? -9 : t
    const f = this.free.find((p) => p.id === id)
    // It gets up, shows you what it does, and then sits.
    if (f && !f.aboard) this.turn(f, 'ask', t)
  }
  /** Who rides along sits on a board, and hops on it. */
  aboard(ids: string[], t: number | null) {
    for (const f of this.free) {
      const on = ids.includes(f.id)
      if (on === f.aboard) continue
      f.aboard = on
      if (t !== null) f.hop = t
      this.turn(f, 'sit', t ?? -20)
    }
  }

  /** Out it comes: the heap falls apart and somebody stands there. */
  dig(id: PetId, t: number) {
    const i = this.hidden.findIndex((h) => h.id === id)
    if (i < 0) return
    const [{ root: critter }] = this.hidden.splice(i, 1)
    const g = this.spots.get(id)!
    const body = new Body(id)
    const root = new Group().add(body.mesh)
    root.rotation.y = critter.rotation.y
    g.remove(critter)
    this.burst = new Burst(g, g.children[g.children.length - 1] as Mesh, this.snow, t)
    g.add(root)
    this.free.push({ id, body, root, act: 'ask', since: t + 0.45, from: -9, was: null, now: null, hop: -9, aboard: false, out: t })
  }

  private turn(f: Free, act: Act, t: number) {
    if (f.act === act) return
    Object.assign(f, { act, since: t, from: t, was: f.now })
  }

  private aim(t: number) {
    const to = this.camera(this.near)
    const k = ease((t - this.left) / GLIDE)
    this.eye.lerpVectors(this.start.eye, to.eye, k)
    this.at.lerpVectors(this.start.at, to.at, k)
    this.shift = [0, 1].map((i) => this.start.shift[i] + (to.shift[i] - this.start.shift[i]) * k) as [number, number]
  }

  draw(t: number) {
    this.aim(t)
    this.free.forEach((f, i) => {
      const chosen = this.near === f.id
      // Now and then somebody falls asleep. Nobody sleeps while you look at them.
      const nap = (t + 7 + i * 6.1) % 27 > 17 && !chosen
      if (chosen ? f.act === 'sleep' || (f.act === 'ask' && t - f.since > 7.2) : f.act !== (nap ? 'sleep' : 'sit')) this.turn(f, nap ? 'sleep' : 'sit', t)
      const around = { t: t + i * 2.3, you: 0, board: f.aboard ? 1 : 0 }
      const hop = (t - f.hop) / HOP
      const flying = hop >= 0 && hop < 1
      const next = stand(flying ? 'jump' : f.act, flying ? hop : max(0, t - f.since), around, f.id)
      f.now = f.was ? mix(f.was, next, ease((t - f.from) / BLEND)) : next
      f.body.pose(f.now)
      f.root.position.y = flying ? 4 * hop * (1 - hop) * 0.42 : 0
      const out = min(1, (t - f.out) / HOP)
      if (out < 1) f.root.position.y = -0.4 * (1 - ease(out * 2)) + 4 * out * (1 - out) * 0.4
    })
    if (this.burst?.step(t)) this.burst = null
    this.hidden.forEach(({ id, root, deep, back = 0 }, i) => {
      // They look out now and then, and longer when you are close.
      const chosen = this.near === id
      const w = chosen ? (t - this.left) % 4 : (t + i * 1.7) % 6.5
      const out = w < 1.6 ? sin((w / 1.6) * PI) : 0
      root.position.z = -back
      root.position.y = -deep + out * (chosen ? 0.16 : 0.09)
      root.rotation.y = PI + sin((w / 1.6) * PI * 2) * 0.35 * (w < 1.6 ? 1 : 0)
    })
    // Nobody stands in front of the one you look at.
    for (const [id, g] of this.spots) g.visible = id === this.near || g.position.z < this.eye.z - 1.75
    this.view.stage(this.eye, this.at, ...this.shift)
  }

  end() { this.view.end() }
}
