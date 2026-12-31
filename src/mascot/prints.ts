import { BufferAttribute, BufferGeometry, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three'
import { RAMP } from '../look/palettes'
import { terrainMaterial, worldUniforms } from '../world/materials'

/** So many stay behind. After that the oldest is snowed in. */
const MANY = 64
const SIDES = 6
const UP = new Vector3(0, 1, 0)
const NOWHERE = new Matrix4().makeScale(0, 0, 0)

/** Paw prints: small dents in the shade, drawn in one go. */
export class PawPrints {
  readonly mesh: InstancedMesh
  private n = 0
  private normal: BufferAttribute

  constructor() {
    const g = new BufferGeometry()
    const at: number[] = [0, 0, 0]
    const index: number[] = []
    for (let i = 0; i < SIDES; i++) {
      at.push(Math.cos((i / SIDES) * Math.PI * 2) * 0.05, 0, Math.sin((i / SIDES) * Math.PI * 2) * 0.065)
      index.push(0, 1 + ((i + 1) % SIDES), 1 + i)
    }
    g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3))
    this.normal = new BufferAttribute(new Float32Array(at.length), 3)
    g.setAttribute('normal', this.normal)
    g.setAttribute('ramp', new BufferAttribute(new Float32Array(SIDES + 1).fill(RAMP.snow), 1))
    g.setIndex(index)
    this.mesh = new InstancedMesh(g, terrainMaterial, MANY)
    this.mesh.frustumCulled = false
    this.clear()
  }

  clear() {
    for (let i = 0; i < MANY; i++) this.mesh.setMatrixAt(i, NOWHERE)
    this.n = this.mesh.count = 0
    this.mesh.instanceMatrix.needsUpdate = true
  }

  /** One paw, on snow that rises by sx and sz a metre. */
  add(x: number, y: number, z: number, sx: number, sz: number, size = 1) {
    const turn = new Quaternion().setFromUnitVectors(UP, new Vector3(-sx, 1, -sz).normalize())
    this.mesh.setMatrixAt(this.n++ % MANY, new Matrix4().compose(new Vector3(x, y + 0.012, z), turn, new Vector3(size, 1, size)))
    this.mesh.count = Math.min(MANY, this.n)
    this.mesh.instanceMatrix.needsUpdate = true
  }

  /** Turned away from the light, wherever that is now: a dent is always in the shade. */
  shade() {
    const { x, z } = worldUniforms.uLight.value
    const long = Math.hypot(x, 1, z)
    for (let i = 0; i <= SIDES; i++) this.normal.setXYZ(i, (-x * 0.45) / long, 1, (-z * 0.45) / long)
    this.normal.needsUpdate = true
  }
}
