import { Mesh, SphereGeometry, type Group, type Material } from 'three'

const LUMP = new SphereGeometry(1, 7, 5)
const MANY = 11
/** Seconds until the last lump is gone. */
const LONG = 0.9

/** A heap of snow that falls apart: it sinks and spreads, and lumps fly out of it all round. */
export class Burst {
  private lumps: Mesh[]
  constructor(private spot: Group, private heap: Mesh, snow: Material, private from: number) {
    this.lumps = Array.from({ length: MANY }, (_, i) => {
      const m = new Mesh(LUMP, snow)
      m.scale.setScalar(0.05 + (i % 3) * 0.022)
      return m
    })
    spot.add(...this.lumps)
  }
  /** Returns true when it is over and everything is cleared away. */
  step(t: number) {
    const k = t - this.from
    if (k >= LONG) { this.spot.remove(this.heap, ...this.lumps); return true }
    const flat = Math.min(1, k / 0.45)
    this.heap.scale.set(1 + flat * 0.5, Math.max(0.001, 1 - flat), 1 + flat * 0.5)
    this.lumps.forEach((m, i) => {
      const way = (i / MANY) * Math.PI * 2 + (i % 2) * 0.4
      const fast = 0.75 + (i % 4) * 0.22
      const y = 0.2 + (1.5 + (i % 3) * 0.45) * k - 4.6 * k * k
      m.position.set(Math.sin(way) * fast * k, y, Math.cos(way) * fast * k)
      m.visible = y > 0
    })
    return false
  }
}
