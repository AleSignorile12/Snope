import * as THREE from 'three'
import { ball, tube, type Piece, type P3 } from '../cloth'

type Point = [x: number, y: number, z: number]
const WRIST: Point = [0.3, 0.36, 0.03]
const TIPS: Point[] = [[0.86, 0.3, 0.12], [0.74, -0.1, 0.1], [0.44, -0.34, 0.07]]
const ROOT: Point = [0.02, -0.24, 0.01]
/** How deep the skin is cut in between two fingers. */
const SCALLOP = 0.3

/** One dragon wing, opened out flat from the shoulder: an arm, a claw, three long fingers and the skin between them. */
export function wing(p: Piece, side: number) {
  const at = ([x, y, z]: Point): P3 => [x * side, y, z]
  const edge: Point[] = []
  ;[...TIPS, ROOT].forEach((tip, i, all) => {
    edge.push(tip)
    const next = all[i + 1]
    if (next) edge.push(tip.map((n, k) => { const mid = (n + next[k]) / 2; return mid + (WRIST[k] - mid) * SCALLOP }) as Point)
  })
  edge.push([0, 0, 0])
  // The skin has two sides, both drawn.
  const pos: number[] = []
  for (let i = 0; i + 1 < edge.length; i++) {
    const [a, b, c] = [WRIST, edge[i], edge[i + 1]].map(at)
    pos.push(...a, ...b, ...c, ...a, ...c, ...b)
  }
  const skin = new THREE.BufferGeometry()
  skin.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  skin.computeVertexNormals()
  p.add(skin, 'pack')
  const bone = (from: Point, to: Point, thick: number, thin: number) => {
    const [a, b] = [from, to].map((n) => new THREE.Vector3(...at(n)))
    const way = b.clone().sub(a)
    const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()))
    p.add(tube(thin, thick, way.length(), 6), 'pack2', a.add(b).multiplyScalar(0.5).toArray(), [1, 1, 1], [turn.x, turn.y, turn.z])
  }
  bone([0, 0, 0], WRIST, 0.05, 0.036)
  for (const tip of TIPS) bone(WRIST, tip, 0.03, 0.012)
  bone(WRIST, [0.27, 0.53, 0.0], 0.036, 0)
  p.add(ball, 'pack2', at(WRIST), [0.045, 0.045, 0.045])
}
