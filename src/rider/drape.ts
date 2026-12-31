import * as THREE from 'three'
import { edgeOf, SLOTS, type Slot } from './cloth'

/** The loose bottom of something worn on the body. Lengths in metres, angles from the front. */
export interface Layer {
  slot: Slot
  /** Half its depth at the waist, how far it hangs, and how much wider it gets on the way. */
  r: number
  long: number
  flare: number
  /** Half the opening in front. 0 is closed. */
  gap: number
  /** Another colour along the bottom edge, and along the opening, or the zip. */
  band?: Slot
  trim?: Slot
  /** Swells between the waist and the edge, like down. */
  swell?: number
}
type V = THREE.Vector3
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const COLS = 26
/** Where it is sewn on, above the hips. */
const WAIST = 0.13
const WAYS = [[0, 1, 2], [0, 2, 3]] as const

/** Hems and cords: the only parts of the rider that change shape. A hem hangs from the waist and lies on top of the legs. */
export class Drape {
  readonly hem: THREE.Mesh
  readonly cord: THREE.Mesh
  private layers: { l: Layer; rows: number; start: number }[] = []
  private wide = 1

  constructor(cloth: THREE.ShaderMaterial) {
    // The same colours, but seen from the inside too.
    const both = cloth.clone()
    both.uniforms = cloth.uniforms
    both.side = THREE.DoubleSide
    // A hem counts as a few centimetres nearer than it is: a knee just under the cloth never flickers through.
    const over = both.clone()
    over.uniforms = cloth.uniforms
    over.vertexShader = cloth.vertexShader.replace(/\}\s*$/, '  vec4 nearer = projectionMatrix * (viewMatrix * w + vec4(0.0, 0.0, 0.05, 0.0));\n  gl_Position.z = nearer.z / nearer.w * gl_Position.w;\n}')
    this.hem = new THREE.Mesh(new THREE.BufferGeometry(), over)
    this.cord = new THREE.Mesh(new THREE.BufferGeometry(), both)
    this.hem.frustumCulled = this.cord.frustumCulled = false
  }

  private make(slots: Slot[]) {
    const g = new THREE.BufferGeometry()
    const n = slots.length * 6
    const fill = (of: (s: Slot) => number) => new THREE.BufferAttribute(new Float32Array(n).map((_, i) => of(slots[Math.floor(i / 6)])), 1)
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    g.setAttribute('slot', fill((s) => SLOTS.indexOf(s)))
    g.setAttribute('edge', fill(edgeOf))
    g.setAttribute('part', fill(() => 0))
    return g
  }

  /** New clothes. wide: how much wider than deep the body is. corded: something hangs from the ears. */
  cut(layers: Layer[], wide: number, corded: boolean) {
    this.wide = wide
    const slots: Slot[] = []
    this.layers = layers.map((l) => {
      const rows = Math.max(3, Math.round((l.long + 0.06) / 0.05) + 1)
      const start = slots.length
      for (let j = 0; j < rows; j++) for (let i = 0; i < COLS; i++) slots.push(l.trim && (i === 0 || (l.gap && i === COLS - 1)) ? l.trim : l.band && j === rows - 1 ? l.band : l.slot)
      return { l, rows, start }
    })
    this.hem.geometry.dispose()
    this.hem.geometry = this.make(slots)
    this.hem.visible = !!layers.length
    this.cord.visible = corded
    this.cord.geometry.dispose()
    this.cord.geometry = this.make(corded ? Array<Slot>(2 * 8 * 4).fill('ears') : [])
  }

  /** Writes a grid of points as faces, shaded by which way the cloth lies. */
  private write(g: THREE.BufferGeometry, start: number, grid: V[][], shut: boolean) {
    const [pos, nor] = [g.getAttribute('position'), g.getAttribute('normal')]
    const rows = grid.length - 1
    const cols = grid[0].length - 1
    const normal = grid.map((row, j) => row.map((_, i) => {
      const [left, right] = shut && (i === 0 || i === cols) ? [row[cols - 1], row[1]] : [row[Math.max(0, i - 1)], row[Math.min(cols, i + 1)]]
      const [up, down] = [grid[Math.max(0, j - 1)][i], grid[Math.min(rows, j + 1)][i]]
      return v().subVectors(right, left).cross(v().subVectors(up, down)).normalize()
    }))
    let n = start * 6
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const q = [[j + 1, i], [j + 1, i + 1], [j, i + 1], [j, i]]
      for (const way of WAYS) for (const k of way) {
        const [a, b] = q[k]
        const [p, d] = [grid[a][b], normal[a][b]]
        pos.setXYZ(n, p.x, p.y, p.z)
        nor.setXYZ(n++, d.x, d.y, d.z)
      }
    }
    pos.needsUpdate = nor.needsUpdate = true
  }

  /** legs: every thigh and shin as [from, to, radius there, radius here], in the space of the body. down: where the ground is. */
  hang(legs: [V, V, number, number][], down: V) {
    // Half along the back, half straight down.
    const fall = v(0, -1, 0).lerp(down, 0.55).normalize()
    const near = v()
    const dir = v()
    const centre = v()
    const floor = Math.max(...legs.map(([, b]) => b.dot(down))) + 0.02
    const leg = legs.map(([a, b, ra, rb]) => ({ a, d: v().subVectors(b, a), sq: a.distanceToSquared(b), ra, rb }))
    /** How far inside the thickest leg a point is. */
    const inside = (p: V, room: number) => {
      let most = 0
      for (const { a, d, sq, ra, rb } of leg) {
        const k = Math.max(0, Math.min(1, near.subVectors(p, a).dot(d) / sq))
        most = Math.max(most, ra + (rb - ra) * k + room - near.addScaledVector(d, -k).length())
      }
      return most
    }
    /** Moves a point one way until it is clear of the legs. Says how far that was. */
    const clear = (p: V, way: V, room: number) => {
      let gone = 0
      for (let s = 0; s < 14; s++) {
        const deep = inside(p, room)
        if (deep < 0.002) break
        gone += Math.max(deep, 0.01)
        p.addScaledVector(way, Math.max(deep, 0.01))
      }
      return gone
    }
    const up = fall.clone().negate()
    this.layers.forEach(({ l, rows, start }, n) => {
      const room = n ? 0.012 : 0.026
      const grid: V[][] = []
      const angle = (i: number) => l.gap + ((Math.PI - l.gap) * 2 * i) / COLS
      for (let j = 0; j <= rows; j++) {
        const t = j / rows
        const middle = v(0, WAIST, 0).addScaledVector(fall, (l.long + 0.06) * t)
        const r = l.r * (1 + (l.flare - 1) * t + (l.swell ?? 0) * Math.sin(Math.PI * Math.min(1, t * 1.1)))
        const ways = Array.from({ length: COLS + 1 }, (_, i) => v(-Math.sin(angle(i)) * this.wide, 0, -Math.cos(angle(i))))
        // Out until it is clear of the legs, but no further than there is cloth.
        const most = r + 0.035 + l.long * t * 0.8
        const p = v()
        const reach = (way: V, k: number) => k + clear(p.copy(middle).addScaledVector(way, k), dir.copy(way).normalize(), room) / way.length()
        const far = ways.map((way) => Math.min(reach(way, r), most))
        // Cloth goes straight from one knee to the other, not down between them.
        for (let s = 0; s < 6; s++) for (let i = 0; i <= COLS; i++) {
          const [a, b] = l.gap ? [far[Math.max(0, i - 1)], far[Math.min(COLS, i + 1)]] : [far[(i + COLS - 1) % COLS], far[(i + 1) % COLS]]
          far[i] = Math.max(far[i], (a + b) / 2)
        }
        if (!l.gap) far[COLS] = far[0] = Math.max(far[0], far[COLS])
        grid.push(ways.map((way, i) => {
          const out = reach(way, far[i])
          const p = v().copy(middle).addScaledVector(way, out > most + 0.03 ? far[i] : out)
          // It lies down on the snow instead of going through it, and on top of a leg that is in the way.
          const under = p.dot(down) - floor
          if (under > 0) p.addScaledVector(down, -under)
          clear(p, up, room)
          return p
        }))
      }
      // Clear at the corners can still be a leg through the middle of a patch: those are pushed off it as a whole.
      for (let pass = 0; pass < 3; pass++) for (let j = 1; j < rows; j++) for (let i = 0; i < COLS; i++) {
        const four = [grid[j][i], grid[j][i + 1], grid[j + 1][i], grid[j + 1][i + 1]]
        const deep = inside(centre.set(0, 0, 0).add(four[0]).add(four[1]).add(four[2]).add(four[3]).multiplyScalar(0.25), room / 2)
        if (deep < 0.004) continue
        const a = angle(i + 0.5)
        dir.set(-Math.sin(a), 0, -Math.cos(a)).addScaledVector(up, 0.6).normalize()
        for (const p of four) p.addScaledVector(dir, deep)
      }
      // The first and the last column are the same seam.
      if (!l.gap) for (const row of grid) row[COLS].copy(row[0].lerp(row[COLS], 0.5))
      this.write(this.hem.geometry, start, grid, !l.gap)
    })
  }

  /** The two cords, each from an ear to where they meet, hanging a little loose. */
  tie(ears: V[], meet: V, collar: V[]) {
    ears.forEach((ear, n) => {
      const curve = new THREE.CatmullRomCurve3([ear, ear.clone().lerp(collar[n], 0.5).add(v((n ? 1 : -1) * 0.012, -0.012, 0)), collar[n], collar[n].clone().lerp(meet, 0.5).add(v((n ? 1 : -1) * 0.02, 0, -0.012)), meet])
      const points = curve.getPoints(8)
      const grid = points.map((p) => Array.from({ length: 5 }, (_, i) => { const a = (i / 4) * Math.PI * 2; return v(Math.cos(a) * 0.012, 0, -Math.sin(a) * 0.012).add(p) }))
      this.write(this.cord.geometry, n * 32, grid, true)
    })
  }
}
