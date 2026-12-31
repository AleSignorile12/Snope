import * as THREE from 'three'
import { RAMP } from '../look/palettes'
import { Facets } from './facets'

/** Trees this close together, in metres, are one grove when they are far away. */
const CELL = 40
/** Fewer than this stay single trees. */
const FEW = 3

/** Several far trees as one shape: three tops, one lit side, a little snow on the tallest. */
export function groveShape() {
  const f = new Facets()
  const { foliage, cap } = RAMP
  f.skirt(-1.5, 11, 3.9, 3, foliage, 0, 0.2, 0, 0)
  f.skirt(-1.5, 8.6, 3.7, 3, foliage, 0, 1.1, -4.2, 0.8)
  f.skirt(-1.5, 7.4, 3.5, 3, foliage, 0, 2.3, 4, -0.6)
  f.skirt(4.6, 5.2, 1.7, 3, cap, 0.2, 1, 0, 0)
  return f.build()
}

export interface Far { groves: THREE.Matrix4[]; singles: THREE.Matrix4[] }
const known = new WeakMap<THREE.Matrix4[][], Far>()

/** What a square of trees looks like from far away. Worked out once for each square. */
export function farOf(trees: THREE.Matrix4[][]): Far {
  const have = known.get(trees)
  if (have) return have
  const cells = new Map<string, THREE.Matrix4[]>()
  for (const m of trees.flat()) {
    const key = `${Math.floor(m.elements[12] / CELL)},${Math.floor(m.elements[14] / CELL)}`
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key)!.push(m)
  }
  const far: Far = { groves: [], singles: [] }
  const [at, turn, size] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()]
  for (const list of cells.values()) {
    if (list.length < FEW) {
      far.singles.push(...list)
      continue
    }
    // It stands where the tree nearest the middle stands, so it is on the ground and off the runs.
    const mx = list.reduce((a, m) => a + m.elements[12], 0) / list.length
    const mz = list.reduce((a, m) => a + m.elements[14], 0) / list.length
    const off = (m: THREE.Matrix4) => Math.hypot(m.elements[12] - mx, m.elements[14] - mz)
    const middle = list.reduce((a, b) => (off(b) < off(a) ? b : a))
    at.setFromMatrixPosition(middle)
    const s = 0.78 + Math.min(9, list.length) * 0.045
    turn.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, Math.sin(mx * 1.7 + mz) * 0.5)
    // Some are the other way round, so they don't all look alike.
    far.groves.push(new THREE.Matrix4().compose(at, turn, size.set(Math.sin(mx * 3.1) > 0 ? s : -s, s * (0.92 + 0.14 * Math.sin(mz)), s)))
  }
  known.set(trees, far)
  return far
}
