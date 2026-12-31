import { InstancedMesh, Matrix4, Vector3, type OrthographicCamera } from 'three'

/** Rider moved this far, in metres: time to look again. */
const AGAIN = 6
/** Taller than any tree, plus the way until the next look. */
const SPARE = 26

/** Trees again, but only those whose shadow can fall where shadows are drawn. The rest are too far away to throw one you see. */
export class Shades {
  readonly meshes: InstancedMesh[]
  private last = new Vector3(1e9)
  constructor(private trees: InstancedMesh[]) {
    this.meshes = trees.map((t) => {
      const m = new InstancedMesh(t.geometry, t.material, t.instanceMatrix.count)
      m.frustumCulled = false
      m.count = 0
      // Only the light sees these.
      m.layers.set(2)
      return m
    })
  }
  /** Other trees stand here now. */
  stale() { this.last.set(1e9, 0, 0) }

  look(cam: OrthographicCamera) {
    if (this.last.distanceTo(cam.position) < AGAIN) return
    this.last.copy(cam.position)
    const [at, m] = [new Vector3(), new Matrix4()]
    const reach = cam.right + SPARE
    this.trees.forEach((trees, k) => {
      const mesh = this.meshes[k]
      mesh.geometry = trees.geometry
      let n = 0
      for (let i = 0; i < trees.count; i++) {
        trees.getMatrixAt(i, m)
        at.setFromMatrixPosition(m).applyMatrix4(cam.matrixWorldInverse)
        if (Math.abs(at.x) < reach && Math.abs(at.y) < reach) mesh.setMatrixAt(n++, m)
      }
      mesh.count = n
      mesh.instanceMatrix.needsUpdate = true
    })
  }
}
