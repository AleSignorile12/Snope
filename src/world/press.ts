import * as THREE from 'three'
import { RAMP } from '../look/palettes'
import { NO_TRACK, type Pose, type Print } from '../rider/pose'
import { terrainMaterial } from './materials'
import { height, mountain, onLake, surface } from './terrain'

const STEP_X = 0.06
const STEP_Z = 0.12
/** How many points wide and long the patch is, and how many rows of it lie ahead: for a rider, and for somebody smaller. */
const SIZE = { rider: [36, 40, 12], small: [30, 26, 7] } as const
/** How high the snow stands up beside what presses on it, and how far out it reaches, in metres. */
const LIP = 0.09
const REACH = 0.8
/** The groove closes this far behind, at most. */
const LONG = 3.2

const smooth = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k) }

/** Snow that gives way. The ground is one flat sheet in 5 m squares, so a small, fine patch lies over it around the
    rider: flat and shaded right under the board or skis, standing up beside them, with a groove behind. */
export class Press {
  readonly mesh: THREE.Mesh
  private pos: THREE.BufferAttribute
  private nor: THREE.BufferAttribute
  private cols: number
  private rows: number
  private ahead: number
  /** The groove closes this far behind, before the patch ends. */
  private get long() { return Math.min(LONG, (this.rows - this.ahead - 1) * STEP_Z) }
  private rise: Float32Array
  private under: Uint8Array
  private known = new Map<number, number>()
  private of = mountain

  constructor(size: keyof typeof SIZE = 'rider') {
    ;[this.cols, this.rows, this.ahead] = SIZE[size]
    this.rise = new Float32Array(this.cols * this.rows)
    this.under = new Uint8Array(this.cols * this.rows)
    const g = new THREE.BufferGeometry()
    this.pos = new THREE.BufferAttribute(new Float32Array(this.cols * this.rows * 3), 3)
    this.nor = new THREE.BufferAttribute(new Float32Array(this.cols * this.rows * 3), 3)
    const index: number[] = []
    for (let r = 0; r < this.rows - 1; r++)
      for (let c = 0; c < this.cols - 1; c++) {
        const a = r * this.cols + c
        index.push(a, a + this.cols, a + 1, a + 1, a + this.cols, a + this.cols + 1)
      }
    g.setAttribute('position', this.pos)
    g.setAttribute('normal', this.nor)
    g.setAttribute('ramp', new THREE.BufferAttribute(new Float32Array(this.cols * this.rows).fill(RAMP.snow), 1))
    g.setIndex(index)
    this.mesh = new THREE.Mesh(g, terrainMaterial)
    this.mesh.frustumCulled = false
  }

  /** Ground heights at the corners of the big squares, worked out once. */
  private corner = (x: number, z: number) => {
    const key = Math.round(x / 5) * 100003 + Math.round(-z / 5)
    let y = this.known.get(key)
    if (y === undefined) this.known.set(key, (y = height(x, z)))
    return y
  }

  update(pose: Pose, prints: Print[], light: THREE.Vector3) {
    this.mesh.visible = !onLake(pose.x, pose.z) && prints.length > 0
    if (!this.mesh.visible) return
    if (this.of !== mountain || this.known.size > 400) { this.of = mountain; this.known.clear() }
    // Moves in whole steps, so the snow stays put while the rider passes.
    const x0 = Math.round(pose.x / STEP_X - this.cols / 2) * STEP_X
    const z0 = Math.round(pose.z / STEP_Z - this.ahead) * STEP_Z
    const down = prints.map((p) => 1 - smooth(0.05, 0.22, p.y - surface(p.x, p.z, this.corner)))
    for (let r = 0; r < this.rows; r++) {
      const z = z0 + r * STEP_Z
      const behind = z - pose.z
      const trail = behind > 0 ? pose.trailX(behind) : NO_TRACK
      const tracked = Math.abs(trail) < 9e5
      const fade = 1 - smooth(this.long * 0.35, this.long, behind)
      for (let c = 0; c < this.cols; c++) {
        const x = x0 + c * STEP_X
        const i = r * this.cols + c
        // The nearest thing pressing here: how far away, how hard, and on which side of it this is.
        let [near, hard, side, under] = [9, 0, 0, 0]
        prints.forEach((p, n) => {
          const [px, pz] = [x - p.x, z - p.z]
          const along = Math.max(0, Math.abs(px * p.dx + pz * p.dz) - p.half)
          const across = Math.max(0, Math.abs(px * p.dz - pz * p.dx) - p.wide)
          const d = Math.hypot(along, across)
          if (down[n] > 0.01 && d < near) [near, hard, side, under] = [d, down[n], px, d < 0.05 && down[n] > 0.5 ? 1 : 0]
          if (!tracked) return
          // Going sideways wipes a wide groove, going straight cuts a narrow one.
          const wide = pose.air ? p.wide : p.wide + Math.abs(p.dx) * p.half * (0.12 + 0.6 * pose.brake)
          const off = x - trail - (p.x - pose.x)
          const t = Math.max(0, Math.abs(off) - wide)
          if (t < near) [near, hard, side, under] = [t, 1, off, 0]
        })
        // Turning throws the snow outwards: that bank is higher.
        const bank = 1 + Math.max(-0.4, Math.min(1, -Math.sign(side) * pose.carve)) * 0.4
        const up = smooth(0, 0.18, near) * (1 - smooth(0.18, REACH, near))
        this.rise[i] = near >= REACH ? -0.02 : 0.004 + LIP * up * hard * bank * fade
        this.under[i] = under
      }
    }
    this.lay(pose, x0, z0, light)
  }

  private lay({ x: px, z: pz }: Pose, x0: number, z0: number, light: THREE.Vector3) {
    const { rise } = this
    const lean = [(surface(px + 1, pz, this.corner) - surface(px - 1, pz, this.corner)) / 2, (surface(px, pz + 1, this.corner) - surface(px, pz - 1, this.corner)) / 2]
    const away = Math.hypot(light.x, light.z) || 1
    for (let r = 0; r < this.rows; r++)
      for (let c = 0; c < this.cols; c++) {
        const i = r * this.cols + c
        const [x, z] = [x0 + c * STEP_X, z0 + r * STEP_Z]
        this.pos.setXYZ(i, x, surface(x, z, this.corner) + rise[i], z)
        const at = (dc: number, dr: number) => Math.max(0, rise[Math.min(this.rows - 1, Math.max(0, r + dr)) * this.cols + Math.min(this.cols - 1, Math.max(0, c + dc))])
        let gx = (at(1, 0) - at(-1, 0)) / (2 * STEP_X)
        let gz = (at(0, 1) - at(0, -1)) / (2 * STEP_Z)
        // Right under the board it is always in shade: that is what puts it on the ground.
        if (this.under[i]) [gx, gz] = [(light.x / away) * 0.5, (light.z / away) * 0.5]
        // Any steeper and the ground would turn to rock.
        const slope = Math.hypot(gx, gz)
        // Only the steep inner side of a bank shows a shade. The long outer side stays plain snow.
        const shown = smooth(0.2, 0.42, slope) * Math.min(1, 0.5 / (slope || 1))
        const [nx, nz] = [-lean[0] - gx * shown, -lean[1] - gz * shown]
        const n = Math.hypot(nx, 1, nz)
        this.nor.setXYZ(i, nx / n, 1 / n, nz / n)
      }
    this.pos.needsUpdate = this.nor.needsUpdate = true
  }
}
