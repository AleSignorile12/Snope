import * as THREE from 'three'
import { RAMP } from '../look/palettes'
import { pointMaterial } from './materials'
import { seeded } from './random'
import { TUMBLE } from '../game/settling'
import type { Pose } from '../rider/pose'
import type { Ride } from '../rider/board'
import { fallOf } from '../rider/settle'
import { height } from './terrain'

export function points(count: number, ramp: number) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
  g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(count).fill(1), 1))
  g.setAttribute('bright', new THREE.BufferAttribute(new Float32Array(count).fill(1), 1))
  const p = new THREE.Points(g, pointMaterial(ramp))
  p.frustumCulled = false
  return p
}

export function buildStars(seed: number) {
  const n = 230
  const p = points(n, RAMP.sky)
  const rand = seeded(seed + 9)
  const { position, size, bright } = p.geometry.attributes as Record<string, THREE.BufferAttribute>
  for (let i = 0; i < n; i++) {
    const a = (rand() - 0.5) * 2.8
    const e = 0.08 + rand() * 0.75
    position.setXYZ(i, Math.sin(a) * Math.cos(e) * 3200, Math.sin(e) * 3200, -Math.cos(a) * Math.cos(e) * 3200)
    // One grid cell wide, so a drifting star fades from dot to dot instead of jumping.
    size.setX(i, 3)
    bright.setX(i, rand() > 0.9 ? 0.5 : 0.06 + rand() * 0.14)
  }
  return p
}

/** Snow thrown up by the board. Position is a pure function of time, so sheets repeat exactly. */
export class Spray {
  private n = 70
  readonly points = points(this.n, RAMP.spray)

  constructor() {
    // Drawn last and behind the rider: a flake in front would punch a hole in them.
    ;(this.points.material as THREE.Material).depthWrite = false
    this.points.renderOrder = 10
    // White flakes on white snow are nowhere to be seen, so many are in the shade.
    const { bright } = this.points.geometry.attributes as Record<string, THREE.BufferAttribute>
    for (let i = 0; i < this.n; i++) if (i % 5 < 3) bright.setX(i, -1)
  }

  update(t: number, pose: Pose, ride: Ride) {
    if (pose.tumble) return this.burst(pose, ride)
    this.points.visible = !pose.air && !pose.rail && pose.speed > 3 && !pose.fall
    if (!this.points.visible) return
    const { position, size } = this.points.geometry.attributes as Record<string, THREE.BufferAttribute>
    const life = 0.75
    const side = Math.sign(pose.carve) || 1
    const push = Math.min(1, Math.abs(pose.carve) + pose.brake) * Math.min(1, pose.speed / 14)
    for (let i = 0; i < this.n; i++) {
      const phase = i / this.n
      const beat = Math.floor(t / life - phase)
      const age = (t / life - phase - beat) * life
      const rand = seeded(i * 7919 + beat * 104729)
      const behind = age * pose.speed
      const trail = pose.trailX(behind)
      const z = pose.z + behind
      const x = (Math.abs(trail) < 9e5 ? trail : pose.x) - side * (0.2 + age * (1 + rand() * 4) * push) + (rand() - 0.5) * 0.5
      const y = height(x, z) + 0.05 + age * (1.1 + rand() * 3.4 * push) - 4.9 * age * age * 0.75
      position.setXYZ(i, x, y, z - behind * 0.35)
      size.setX(i, rand() < 0.45 ? 2 : 1)
    }
    position.needsUpdate = size.needsUpdate = true
  }
  /** A cloud of snow at every bump of a fall. It stays where it was thrown up. */
  /** How far into the tumble they touched down, when it began in the air. */
  private struck = 0
  private burst(pose: Pose, ride: Ride) {
    const { tumble = 0 } = pose
    if (tumble < this.struck) this.struck = 0
    if (pose.air && pose.y - height(pose.x, pose.z) > 0.3) this.struck = tumble
    const { position, size } = this.points.geometry.attributes as Record<string, THREE.BufferAttribute>
    this.points.visible = true
    const { hits } = fallOf(pose, ride)
    for (let i = 0; i < this.n; i++) {
      const hit = i % hits.length
      // Digging out throws up snow again, with every scoop.
      const dug = pose.dug ?? 9
      const age = dug < 0.8 ? dug : (tumble - Math.max(this.struck, hits[hit])) * TUMBLE
      const rand = seeded(i * 7919 + 31)
      const around = rand() * Math.PI * 2
      const out = age * (0.8 + rand() * 2.6)
      const x = pose.x + Math.sin(pose.heading) * age * pose.speed + Math.cos(around) * out
      const z = pose.z + Math.cos(pose.heading) * age * pose.speed * 0.8 + Math.sin(around) * out * 0.6
      const y = height(x, z) + 0.1 + age * (1.6 + rand() * 3.4) - 5.5 * age * age
      position.setXYZ(i, x, age <= 0 ? -999 : y, z)
      size.setX(i, rand() < 0.35 ? 3 : 2)
    }
    position.needsUpdate = size.needsUpdate = true
  }
}
