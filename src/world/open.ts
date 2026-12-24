import * as THREE from 'three'
import { RAMP } from '../look/palettes'
import type { PlaceId } from '../look/places'
import { box } from './buildings'
import { Facets } from './facets'
import { layout, useMountain } from './layout'
import { farGroundMaterial, farTreeMaterial, propMaterial, terrainMaterial, treeMaterial, worldUniforms } from './materials'
import { buildProps } from './props'
import { buildFarGround, buildGround, CHUNK, FAR_STEP, LENGTH, mountain } from './terrain'
import { farTree, treesOf } from './trees'
import { wildAt } from './wild'

/** Ground is detailed this far ahead. Beyond it the coarse sheet takes over. */
const AHEAD = 360
const TREES_AHEAD = 190
const FAR_TREES_AHEAD = 1000
const MOST_TREES = 1400
const MOST_FAR = 3500
const CABINS = 26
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
  private groves: THREE.InstancedMesh[]
  /** Trees of each kind, sorted into the same squares as the ground. */
  private stands = new Map<string, THREE.Matrix4[][]>()
  private rope = new THREE.Mesh(new THREE.BufferGeometry(), propMaterial)
  private cabins = new THREE.InstancedMesh(liftCabin(), propMaterial, CABINS * 2)
  private around = ''
  private wide = false
  private farAt = 0

  constructor() {
    this.groves = treesOf('alps').map((g) => new THREE.InstancedMesh(g, treeMaterial, MOST_TREES))
    for (const m of [...this.groves, this.farTrees, this.far, this.rope, this.cabins]) {
      m.frustumCulled = false
      this.root.add(m)
    }
    for (const m of [...this.groves, this.cabins]) m.layers.enable(2)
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
    mountain.runs.forEach((r, i) => u.uRuns.value[i].set(...r))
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
      wide: someone is looking around, so bring in the sides too. */
  follow(x: number, z: number, wide = false) {
    this.wide = wide
    const missing: [string, number, number, number][] = []
    const wanted = new Set<string>()
    for (let cz = Math.floor((-z - 20) / CHUNK); cz <= Math.floor((-z + AHEAD) / CHUNK); cz++) {
      const away = Math.max(0, (cz + 1) * CHUNK + z)
      const near = 60 + away * 1.02
      const reach = this.reach(near, away)
      for (let cx = Math.floor((x - reach) / CHUNK); cx <= Math.floor((x + reach) / CHUNK); cx++) {
        const key = `${cx},${cz}`
        wanted.add(key)
        // The sides are never urgent: one a frame, before you have turned that far.
        const extra = cx < Math.floor((x - near) / CHUNK) || cx > Math.floor((x + near) / CHUNK) ? 400 : 0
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
    const here = `${Math.floor(x / 40)},${Math.floor(z / 40)},${wide}`
    if (here !== this.around) {
      this.around = here
      this.plant(x, z)
    }
  }

  /** Half the width of what is shown this far ahead. */
  private reach(near: number, ahead: number) {
    return this.wide ? Math.max(near, Math.min(SIDE, 60 + ahead * WIDE)) : near
  }

  private plant(x: number, z: number) {
    const count = [0, 0, 0]
    let far = 0
    for (let cz = Math.floor((-z - 60) / CHUNK); cz <= Math.floor((-z + FAR_TREES_AHEAD) / CHUNK); cz++) {
      const most = Math.max(0, (cz + 1) * CHUNK + z)
      const reach = this.reach(110 + most * 1.05, most)
      for (let cx = Math.floor((x - reach) / CHUNK); cx <= Math.floor((x + reach) / CHUNK); cx++)
        for (const trees of [this.stands.get(`${cx},${cz}`), wildAt(cx, cz).trees]) trees?.forEach((list, kind) => {
          for (const m of list) {
            const ahead = z - m.elements[14]
            if (ahead < -45 || Math.abs(m.elements[12] - x) > this.reach(60 + Math.max(0, ahead) * 1.05, Math.max(0, ahead))) continue
            if (ahead > 90 && far < MOST_FAR) this.farTrees.setMatrixAt(far++, m)
            if (ahead < TREES_AHEAD && count[kind] < MOST_TREES) this.groves[kind].setMatrixAt(count[kind]++, m)
          }
        })
    }
    this.farTrees.count = far
    this.farTrees.instanceMatrix.needsUpdate = true
    this.groves.forEach((m, i) => {
      m.count = count[i]
      m.instanceMatrix.needsUpdate = true
    })
  }

  /** The lift never stops: cabins go up on one side and come down on the other. */
  ride(t: number) {
    const { towers } = layout
    const m = new THREE.Matrix4()
    const [top, end] = [-towers[0].z, -towers[towers.length - 1].z]
    const span = end - top
    for (let i = 0; i < CABINS * 2; i++) {
      const down = i % 2 === 0
      const k = (((i / (CABINS * 2) + (t * 5) / span) % 1) + 1) % 1
      const d = top + (down ? k : 1 - k) * span
      let n = 1
      while (n < towers.length - 1 && -towers[n].z < d) n++
      const [a, b] = [towers[n - 1], towers[n]]
      const s = (d + a.z) / (a.z - b.z)
      m.makeTranslation(a.x + (down ? 3 : -3), a.y + (b.y - a.y) * s, -d)
      this.cabins.setMatrixAt(i, m)
    }
    this.cabins.instanceMatrix.needsUpdate = true
  }
}

/** One cabin, hanging from its rope at the origin. */
function liftCabin() {
  const f = new Facets()
  box(f, [0, -0.9, 0], [0.16, 2, 0.16], RAMP.bark)
  box(f, [0, -2, 0], [2.3, 0.3, 2.5], RAMP.cap)
  box(f, [0, -3.2, 0], [2.1, 2.2, 2.3], RAMP.flagRed)
  box(f, [0, -2.9, 0], [2.2, 0.95, 1.7], RAMP.window)
  box(f, [0, -2.9, 0], [1.5, 0.95, 2.4], RAMP.window)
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
export const progress = (z: number) => Math.max(0, Math.min(1, -z / LENGTH))
