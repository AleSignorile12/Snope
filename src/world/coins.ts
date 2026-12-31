import * as THREE from 'three'
import { RAMP } from '../look/palettes'
import type { Pose } from '../rider/pose'
import { points } from './particles'
import { seeded } from './random'
import { height } from './terrain'

const MOST = 18
const LIFE = 0.95

/** Coins thrown up around the rider when a trick is landed. They fly along, so they stay in the picture. */
export class Coins {
  readonly points = points(MOST, RAMP.window)
  private from = -9
  private many = 0
  private round = 0
  private now = 0

  constructor() {
    ;(this.points.material as THREE.Material).depthWrite = false
    this.points.renderOrder = 11
    this.points.visible = false
  }

  throw(n: number) {
    this.from = this.now
    this.many = Math.min(MOST, 2 + n)
    this.round++
  }

  update(t: number, pose: Pose) {
    this.now = t
    const age = t - this.from
    this.points.visible = age >= 0 && age < LIFE
    if (!this.points.visible) return
    const { position, size } = this.points.geometry.attributes as Record<string, THREE.BufferAttribute>
    for (let i = 0; i < MOST; i++) {
      const rand = seeded(i * 7919 + this.round * 131)
      const a = ((i + rand() * 0.6) / this.many) * Math.PI * 2
      const out = 0.5 + (1 + rand() * 1.1) * (1 - Math.exp(-3 * age))
      const x = pose.x + Math.cos(a) * out
      const z = pose.z + Math.sin(a) * out * 0.7
      const y = Math.max(height(x, z) + 0.1, pose.y + 0.6 + (4.6 + rand() * 1.8) * age - 6.5 * age * age)
      position.setXYZ(i, x, i < this.many ? y : -999, z)
      // Turning over: wide, thin, wide.
      size.setX(i, age > LIFE - 0.15 ? 3 : Math.sin(age * 16 + i) > -0.3 ? 6 : 4)
    }
    position.needsUpdate = size.needsUpdate = true
  }
}
