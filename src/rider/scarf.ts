import * as THREE from 'three'
import { box, Piece } from './cloth'
import { Chain, type Drive } from './physics'

type V = THREE.Vector3
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)

/** The loose end of a scarf: a chain of short pieces that flies behind the rider. */
export class Scarf {
  readonly links: THREE.Mesh[]
  private chain = new Chain(6)

  constructor(cloth: THREE.Material) {
    this.links = Array.from({ length: this.chain.links }, () => new THREE.Mesh(new THREE.BufferGeometry(), cloth))
  }

  /** How wide it is at the neck and at the end; null when there is none. */
  cut(width: [number, number] | null) {
    this.chain.cape = !!width && width[0] > 0.2
    this.chain.wide.forEach((w) => (this.chain.cape ? w.set(1, 0, 0) : w.set(0, 1, 0)))
    this.links.forEach((m, i) => {
      m.visible = !!width
      if (!width) return
      const k = i / (this.links.length - 1)
      const wide = width[0] + (width[1] - width[0]) * k
      m.geometry.dispose()
      m.geometry = new Piece(0).add(box, 'extra', [0, 0, 0], [0.145, wide, wide > 0.2 ? 0.035 : 0.06]).cut()
    })
  }

  /** Hangs the links on the chain. world: where the body is; from: the knot; round: what it slides off, as [middle, radius]. */
  step(d: Drive, world: THREE.Matrix4, root: V, from: V, round: [V, number][], floor: number) {
    const at = (p: V) => p.applyMatrix4(world).sub(root)
    this.chain.step(d, at(from), round.map(([p, r]) => [at(p), r]), v(0, 0, 1).transformDirection(world), floor)
    const back = world.clone().invert()
    const turn = new THREE.Quaternion().setFromRotationMatrix(back)
    this.links.forEach((m, i) => {
      const [a, b] = [this.chain.at[i], this.chain.at[i + 1]]
      m.position.addVectors(a, b).multiplyScalar(0.5).add(root).applyMatrix4(back)
      const along = v().subVectors(a, b).normalize()
      const wide = this.chain.wide[i]
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, wide, v().crossVectors(along, wide))).premultiply(turn)
    })
  }
}
