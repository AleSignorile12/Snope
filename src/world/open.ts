import * as THREE from 'three'
import { RAMP } from '../look/palettes'
import type { PlaceId } from '../look/places'
import { box } from './buildings'
import { Facets } from './facets'
import { farOf, groveShape } from './groves'
import { layout, useMountain } from './layout'
import { farGroundMaterial, farTreeMaterial, groveMaterial, GROVES_FROM, PLAIN_FROM, propMaterial, terrainMaterial, treeMaterial, worldUniforms } from './materials'
import { buildProps } from './props'
import { Shades } from './shades'
import { buildFarGround, buildGround, CHUNK, FAR_CELL, FAR_COLS, FAR_STEP, FAR_TOP, mountain } from './terrain'
import { farTree, treesOf } from './trees'
import { wildAt } from './wild'

/** Ground is detailed this far ahead. Beyond it the coarse sheet takes over. */
const AHEAD = 360
const TREES_AHEAD = PLAIN_FROM + 25
const FAR_TREES_AHEAD = 1000
const MOST_TREES = 1400
const MOST_FAR = 1800
const MOST_GROVES = 1200
const MOST_LONE = 1600
/** To the sides things are further off than ahead, and planting happens every 40 m: so start early and end late. */
const [PLAIN_AHEAD, PLAIN_UNTIL, GROVES_AHEAD] = [PLAIN_FROM * 0.5, GROVES_FROM + 45, GROVES_FROM * 0.55 - 20]
const CABINS = 26
/** Metres up or down the mountain from which a cabin's shadow can reach you. */
const NEAR_CABIN = 190
/** What is shown while riding, to each side of where the view goes, in radians: half the picture and a little more. It never gets wider than STEEP (metres to the side for each metre ahead) nor narrower than SLIM. */
const [HALF, STEEP, SLIM] = [0.8, 4, 0.35]
/** The furthest to the side that riding shows. */
const BESIDE = 430
/** The view turning this much brings in other trees, in radians. */
const NOTCH = 0.12
/** Looking around from a seat shows more to the sides: how steeply it widens, and the furthest that detail goes. */
const WIDE = 3
const SIDE = 420

interface Piece { cx: number; cz: number; ground: THREE.Mesh; props: THREE.Mesh | null }

/** The mountain around the camera: squares of ground come and go as you ride through them. */
export class OpenWorld {
  readonly root = new THREE.Group()
  private place: PlaceId = 'alps'
  private pieces = new Map<string, Piece>()
  private far = new THREE.Mesh(new THREE.BufferGeometry(), farGroundMaterial)
  private farTrees = new THREE.InstancedMesh(farTree(), farTreeMaterial, MOST_FAR)
  private farGroves = new THREE.InstancedMesh(groveShape(), groveMaterial, MOST_GROVES)
  /** Far trees with nobody near them. */
  private lone = new THREE.InstancedMesh(this.farTrees.geometry, groveMaterial, MOST_LONE)
  private groves: THREE.InstancedMesh[]
  /** Trees of each kind, sorted into the same squares as the ground. */
  private stands = new Map<string, THREE.Matrix4[][]>()
  private shades: Shades
  private rope = new THREE.Mesh(new THREE.BufferGeometry(), propMaterial)
  readonly cabins = new THREE.InstancedMesh(liftCabin(), propMaterial, CABINS * 2)
  private around = ''
  private wide = false
  /** How far the view is turned, in whole notches. */
  private turned = 0
  /** On the left and on the right: metres that are shown right beside you, and how steeply that widens ahead. */
  private open: [number, number][] = [[60, 1.02], [60, 1.02]]
  private way = 1
  private farAt = 0

  constructor() {
    this.groves = treesOf('alps').map((g) => new THREE.InstancedMesh(g, treeMaterial, MOST_TREES))
    for (const m of [...this.groves, this.farTrees, this.farGroves, this.lone, this.far, this.rope, this.cabins]) {
      m.frustumCulled = false
      this.root.add(m)
    }
    this.shades = new Shades(this.groves)
    this.root.add(...this.shades.meshes)
    this.cabins.layers.enable(2)
  }

  /** Just before the shadows are drawn, and just after: only what can throw one you see. */
  shade(cam: THREE.OrthographicCamera | null) {
    this.cabins.count = cam ? this.close : CABINS * 2
    if (cam) this.shades.look(cam)
  }
  /** Cabins near enough for their shadow to matter: they come first. */
  private close = 0

  /** The far sheet starts where it begins to show. depth: that many metres down the mountain, at least. */
  clip(z: number, depth: number) {
    const row = Math.max(0, Math.floor((FAR_TOP - z + depth) / FAR_CELL) - 1)
    this.far.geometry.setDrawRange(row * FAR_COLS * 6, Infinity)
  }

  setPlace(place: PlaceId) {
    this.place = place
    useMountain(place)
    for (const p of this.pieces.values()) this.drop(p)
    this.pieces.clear()
    this.around = ''
    this.spread(0)
    treesOf(place).forEach((g, i) => (this.groves[i].geometry = g))

    this.stands.clear()
    layout.trees.forEach((list, kind) => {
      for (const m of list) {
        const key = `${Math.floor(m.elements[12] / CHUNK)},${Math.floor(-m.elements[14] / CHUNK)}`
        if (!this.stands.has(key)) this.stands.set(key, [[], [], []])
        this.stands.get(key)![kind].push(m)
      }
    })
    this.rope.geometry.dispose()
    this.rope.geometry = buildRope()

    const u = worldUniforms
    u.uPath.value.set(...mountain.phase)
    u.uRuns.value.forEach((v, i) => v.set(...(mountain.runs[i] ?? [-2, -1, 0])))
    u.uLake.value.set(mountain.lake.x, mountain.lake.z, mountain.lake.rx, mountain.lake.rz)
  }

  private spread(x: number) {
    this.farAt = Math.round(x / FAR_STEP)
    this.far.geometry.dispose()
    this.far.geometry = buildFarGround(x)
  }

  private drop(p: Piece) {
    for (const m of [p.ground, p.props]) if (m) {
      this.root.remove(m)
      m.geometry.dispose()
    }
  }

  private add(key: string, cx: number, cz: number) {
    const ground = new THREE.Mesh(buildGround(cx, cz), terrainMaterial)
    const g = buildProps(this.place, cx, cz)
    const props = g ? new THREE.Mesh(g, propMaterial) : null
    this.root.add(ground)
    if (props) {
      props.layers.enable(2)
      this.root.add(props)
    }
    this.pieces.set(key, { cx, cz, ground, props })
  }

  /** Brings in the ground around a point. New squares arrive one per frame, far ahead, so riding stays smooth.
      wide: someone is looking around, so bring in the sides too.
      way: 1 looking down the mountain, -1 looking up. yaw: how far the view is turned to the right. */
  follow(x: number, z: number, wide = false, way = 1, yaw = 0) {
    this.wide = wide
    this.way = way
    const notch = Math.round(yaw / NOTCH)
    this.turned = notch * NOTCH
    this.open = [-notch, notch].map((n) => {
      const edge = HALF + NOTCH / 2 + n * NOTCH
      return n ? [60 + 370 * Math.max(0, Math.min(1, (edge - 1) / 0.4)), Math.max(SLIM, Math.min(STEEP, Math.tan(Math.min(1.5, edge))))] : [60, 1.02]
    })
    const missing: [string, number, number, number][] = []
    const wanted = new Set<string>()
    for (const cz of this.rows(z, 20, AHEAD)) {
      const away = this.farEdge(cz, z)
      const near = this.open.map(([beside, k]) => Math.min(BESIDE, beside + away * k))
      const [left, right] = near.map((n) => this.reach(n, away))
      for (let cx = Math.floor((x - left) / CHUNK); cx <= Math.floor((x + right) / CHUNK); cx++) {
        // Turned to the side, the squares in the far corner are further off than anything needs detail for.
        if (this.turned && Math.min(...[0, 1].map((i) => (cz + i) * CHUNK + z)) * Math.cos(this.turned) + Math.min(...[0, 1].map((i) => ((cx + i) * CHUNK - x) * Math.sin(this.turned))) > AHEAD) continue
        const key = `${cx},${cz}`
        wanted.add(key)
        // The sides are never urgent: one a frame, before you have turned that far.
        const extra = cx < Math.floor((x - near[0]) / CHUNK) || cx > Math.floor((x + near[1]) / CHUNK) ? 400 : 0
        if (!this.pieces.has(key)) missing.push([key, cx, cz, extra + away + Math.abs((cx + 0.5) * CHUNK - x) * 0.6])
      }
    }
    missing.sort((a, b) => a[3] - b[3])
    const urgent = missing.filter((m) => m[3] < 300).length
    for (const [key, cx, cz] of missing.slice(0, urgent > 14 ? missing.length : Math.max(1, urgent))) this.add(key, cx, cz)
    for (const [key, p] of this.pieces)
      if (!wanted.has(key)) {
        this.drop(p)
        this.pieces.delete(key)
      }

    if (Math.abs(x / FAR_STEP - this.farAt) > 0.7) this.spread(x)
    const here = `${Math.floor(x / 40)},${Math.floor(z / 40)},${wide},${way},${notch}`
    if (here !== this.around) {
      this.around = here
      this.plant(x, z)
    }
  }

  /** The rows of squares from a little behind to far ahead, whichever way that is. */
  private rows(z: number, behind: number, ahead: number) {
    const [up, down] = this.way > 0 ? [behind, ahead] : [ahead, behind]
    const first = Math.floor((-z - up) / CHUNK)
    return Array.from({ length: Math.floor((-z + down) / CHUNK) - first + 1 }, (_, i) => first + i)
  }
  /** How far ahead a row ends. */
  private farEdge(cz: number, z: number) {
    return Math.max(0, this.way > 0 ? (cz + 1) * CHUNK + z : -z - cz * CHUNK)
  }

  /** Half the width of what is shown this far ahead. */
  private reach(near: number, ahead: number) {
    return this.wide ? Math.max(near, Math.min(SIDE, 60 + ahead * WIDE)) : near
  }

  private plant(x: number, z: number) {
    const count = [0, 0, 0]
    let [far, groves, lone] = [0, 0, 0]
    const [sin, cos] = [Math.sin(this.turned), Math.cos(this.turned)]
    /** How deep in the picture it stands, or -99 when it isn't in front of you, or too far to the side. */
    const ahead = (m: THREE.Matrix4) => {
      const [a, off] = [this.way * (z - m.elements[14]), m.elements[12] - x]
      const [deep, side] = [a * cos + off * sin, off * cos - a * sin]
      return deep < -45 || Math.abs(side) > this.reach(60 + Math.max(0, deep) * 1.05, Math.max(0, deep)) ? -99 : deep
    }
    for (const cz of this.rows(z, 60, FAR_TREES_AHEAD)) {
      const nearest = this.farEdge(cz, z) - CHUNK
      const most = this.farEdge(cz, z)
      const [left, right] = this.open.map(([beside, k]) => this.reach(beside + 50 + most * k * 1.03, most))
      for (let cx = Math.floor((x - left) / CHUNK); cx <= Math.floor((x + right) / CHUNK); cx++)
        for (const trees of [this.stands.get(`${cx},${cz}`), wildAt(cx, cz).trees]) {
          if (!trees) continue
          if (nearest < PLAIN_UNTIL) trees.forEach((list, kind) => {
            for (const m of list) {
              const a = ahead(m)
              if (a > -99 && a < TREES_AHEAD + (this.turned ? 8 : 0) && count[kind] < MOST_TREES) this.groves[kind].setMatrixAt(count[kind]++, m)
              if (a > PLAIN_AHEAD && a < PLAIN_UNTIL && far < MOST_FAR) this.farTrees.setMatrixAt(far++, m)
            }
          })
          const seen = farOf(trees)
          for (const m of seen.singles) if (ahead(m) > GROVES_AHEAD && lone < MOST_LONE) this.lone.setMatrixAt(lone++, m)
          for (const m of seen.groves) if (ahead(m) > GROVES_AHEAD && groves < MOST_GROVES) this.farGroves.setMatrixAt(groves++, m)
        }
    }
    this.shades.stale()
    this.farGroves.count = groves
    this.farGroves.instanceMatrix.needsUpdate = true
    this.lone.count = lone
    this.lone.instanceMatrix.needsUpdate = true
    this.farTrees.count = far
    this.farTrees.instanceMatrix.needsUpdate = true
    this.groves.forEach((m, i) => {
      m.count = count[i]
      m.instanceMatrix.needsUpdate = true
    })
  }

  /** The lift never stops: cabins go up on one side and come down on the other. */
  ride(t: number, z = 0, loop = 0) {
    const { towers } = layout
    const m = new THREE.Matrix4()
    const [top, end] = [-towers[0].z, -towers[towers.length - 1].z]
    const span = end - top
    // How much of the rope has gone by. In a loop, a whole number of cabins.
    const gone = loop ? ((t / loop) * Math.max(1, Math.round((loop * 5 * CABINS) / span))) / CABINS : (t * 5) / span
    let [first, last] = [0, CABINS * 2]
    for (let i = 0; i < CABINS * 2; i++) {
      const down = i % 2 === 0
      const k = (((i / (CABINS * 2) + gone) % 1) + 1) % 1
      const d = top + (down ? k : 1 - k) * span
      let n = 1
      while (n < towers.length - 1 && -towers[n].z < d) n++
      const [a, b] = [towers[n - 1], towers[n]]
      const s = (d + a.z) / (a.z - b.z)
      m.makeTranslation(a.x + (down ? 3 : -3), a.y + (b.y - a.y) * s, -d)
      this.cabins.setMatrixAt(Math.abs(d + z) < NEAR_CABIN ? first++ : --last, m)
    }
    this.close = first
    this.cabins.instanceMatrix.needsUpdate = true
  }
}

/** One cabin, hanging from its rope at the origin. */
function liftCabin() {
  const f = new Facets()
  box(f, [0, -0.9, 0], [0.16, 2, 0.16], RAMP.bark)
  box(f, [0, -2, 0], [2.3, 0.3, 2.5], RAMP.cap)
  box(f, [0, -3.2, 0], [2.1, 2.2, 2.3], RAMP.flagRed)
  box(f, [0, -3.75, 0], [2.18, 0.22, 2.38], RAMP.cap)
  box(f, [0, -4.35, 0], [1.9, 0.2, 2.1], RAMP.bark)
  box(f, [0, 0, 0], [0.4, 0.3, 1.1], RAMP.bark)
  box(f, [0, -2.9, 0], [2.2, 0.95, 1.7], RAMP.lamp)
  box(f, [0, -2.9, 0], [1.5, 0.95, 2.4], RAMP.lamp)
  return f.build()
}

function buildRope() {
  const f = new Facets()
  const { towers } = layout
  for (let i = 1; i < towers.length; i++)
    for (const s of [-3, 3]) {
      const [a, b] = [towers[i - 1], towers[i]]
      for (const [w, h] of [[0.09, 0], [0, 0.09]]) {
        f.tri([a.x + s - w, a.y - h, a.z], [a.x + s + w, a.y + h, a.z], [b.x + s + w, b.y + h, b.z], RAMP.bark)
        f.tri([a.x + s - w, a.y - h, a.z], [b.x + s + w, b.y + h, b.z], [b.x + s - w, b.y - h, b.z], RAMP.bark)
      }
    }
  return f.build()
}

/** How far down the mountain a point is, 0 to 1. */
export const progress = (z: number) => Math.max(0, Math.min(1, -z / mountain.length))
