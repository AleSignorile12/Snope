import * as THREE from 'three'
import { ball, box, tube, type P3, type Piece, type Slot } from '../cloth'

/** A ski pole, or whatever is used as one. It stands along y: the fist closes at 0.4, the end in the snow is at -0.5, and minus z is
    ahead of the hand. side: -1 left, 1 right. Kept thick: a pixel is about two centimetres. */
export function pole(p: Piece, item: string, side: number) {
  if (item === 'none') return
  const rod = (from: number, to: number, r: number, slot: Slot = 'poles', r2 = r, sides = 6) => p.add(tube(r, r2, from - to, sides), slot, [0, (from + to) / 2, 0])
  /** A straight piece between two points, for anything bent. */
  const link = (a: P3, b: P3, r: number, slot: Slot = 'poles', r2 = r) => {
    const [from, to] = [new THREE.Vector3(...a), new THREE.Vector3(...b)]
    const way = from.clone().sub(to)
    const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()))
    p.add(tube(r, r2, way.length() + r * 0.6, 6), slot, from.add(to).multiplyScalar(0.5).toArray() as P3, [1, 1, 1], [turn.x, turn.y, turn.z])
  }
  const path = (points: P3[], r: number, slot: Slot = 'poles') => points.slice(1).forEach((b, i) => link(points[i], b, r, slot))
  /** A handle like on a walking stick, bent forwards. */
  const crook = (r: number, slot: Slot) => path([[0, 0.5, 0], [0, 0.6, -0.03], [0, 0.63, -0.09], [0, 0.6, -0.15], [0, 0.53, -0.16]], r, slot)
  const basket = (r: number, y = -0.4) => p.add(tube(r * 0.8, r, 0.024, 8), 'poles2', [0, y, 0])
  const grip = (slot: Slot = 'poles2') => rod(0.52, 0.31, 0.027, slot, 0.024)

  if (item === 'classic') { rod(0.5, -0.5, 0.018, 'poles', 0.016); basket(0.055); grip() }
  if (item === 'powder') {
    rod(0.5, -0.5, 0.021)
    grip()
    // Like a snowflake: six spokes and a wheel.
    p.add(tube(0.115, 0.125, 0.018, 10), 'poles2', [0, -0.39, 0]).add(tube(0.04, 0.05, 0.05, 6), 'poles', [0, -0.375, 0])
  }
  if (item === 'race') {
    // Bent, so it goes round you in a tuck.
    path([[0, 0.5, 0], [0, 0.24, 0], [0, 0.02, 0.055], [0, -0.26, 0.055], [0, -0.5, 0]], 0.019)
    grip()
    p.add(box, 'poles2', [0, 0.4, -0.1], [0.05, 0.2, 0.025], [0.12, 0, 0]).add(tube(0.02, 0.045, 0.07, 7), 'poles2', [0, -0.42, 0.018])
  }
  if (item === 'bamboo') {
    rod(0.54, -0.5, 0.024)
    for (const y of [0.26, 0.08, -0.1, -0.28]) p.add(tube(0.032, 0.032, 0.022, 6), 'poles2', [0, y, 0])
    basket(0.1, -0.4)
  }
  if (item === 'birch') {
    path([[0.01, 0.56, 0.01], [0, 0.3, 0], [side * 0.03, 0.02, 0.01], [0, -0.24, 0.02], [side * 0.02, -0.5, 0]], 0.024)
    link([side * 0.03, 0.02, 0.01], [side * 0.13, -0.12, 0.06], 0.013)
    link([0, -0.24, 0.02], [side * -0.09, -0.36, 0.07], 0.012)
    for (const [y, a] of [[0.2, 0], [0.12, 2], [-0.08, 1], [-0.32, 3], [-0.16, 5]]) p.add(box, 'dark', [Math.sin(a) * 0.02 + side * 0.015, y, Math.cos(a) * 0.02], [0.022, 0.014, 0.022])
    // One leaf, still on.
    p.add(ball, 'poles2', [side * 0.155, -0.16, 0.08], [0.035, 0.05, 0.014], [0.3, 0, side * 0.6])
  }
  if (item === 'candy') { rod(0.52, -0.5, 0.029, 'poles', 0.027); crook(0.028, 'poles') }
  if (item === 'umbrella') {
    // Rolled up, with a strap round it.
    rod(0.5, 0.2, 0.014, 'metal')
    crook(0.02, 'poles2')
    p.add(tube(0.034, 0.066, 0.2, 7), 'poles', [0, 0.11, 0]).add(tube(0.066, 0.02, 0.42, 7), 'poles', [0, -0.2, 0]).add(tube(0.058, 0.052, 0.03, 7), 'poles2', [0, -0.13, 0])
    rod(-0.4, -0.52, 0.012, 'metal')
  }
  if (item === 'broom') {
    rod(0.54, -0.26, 0.02)
    p.add(tube(0.028, 0.06, 0.07, 8), 'poles', [0, -0.27, 0]).add(tube(0.058, 0.105, 0.24, 8), 'poles2', [0, -0.41, 0], [1, 1, 0.6])
    for (const x of [-0.05, 0, 0.05]) p.add(box, 'dark', [x, -0.47, 0.052], [0.01, 0.1, 0.02])
  }
  if (item === 'plunger') { rod(0.54, -0.36, 0.021); p.add(tube(0.035, 0.05, 0.05, 8), 'poles2', [0, -0.36, 0]).add(tube(0.06, 0.1, 0.1, 9), 'poles2', [0, -0.43, 0]).add(tube(0.108, 0.108, 0.02, 9), 'poles2', [0, -0.485, 0]) }
  if (item === 'hockey') {
    p.add(box, 'poles', [0, 0.06, 0], [0.028, 1.0, 0.042]).add(box, 'white', [0, 0.51, 0], [0.036, 0.1, 0.05])
    p.add(box, 'poles', [0, -0.44, 0.03], [0.03, 0.09, 0.12], [-0.35, 0, 0]).add(box, 'poles2', [0, -0.46, 0.15], [0.032, 0.085, 0.2], [-0.1, 0, 0])
  }
  if (item === 'golf') { rod(0.3, -0.46, 0.014, 'metal'); rod(0.54, 0.28, 0.026, 'poles', 0.02); p.add(ball, 'poles2', [0, -0.47, 0.06], [0.045, 0.045, 0.095]).add(box, 'poles', [0, -0.44, 0.07], [0.02, 0.05, 0.08]) }
  if (item === 'fork') {
    rod(0.32, -0.3, 0.014, 'metal')
    rod(0.54, 0.29, 0.026, 'poles', 0.02)
    // The bread, and the prongs coming out below.
    p.add(box, 'poles2', [0, -0.34, 0], [0.11, 0.1, 0.1], [0, 0.4, 0]).add(box, 'white', [0, -0.29, 0], [0.095, 0.025, 0.085], [0, 0.4, 0])
    for (const s of [-1, 1]) p.add(tube(0.012, 0.006, 0.14, 5), 'metal', [s * 0.025, -0.44, 0])
  }
  if (item === 'match') { p.add(box, 'poles', [0, 0.07, 0], [0.045, 0.96, 0.045]).add(ball, 'poles2', [0, -0.42, 0], [0.055, 0.085, 0.055]) }
  if (item === 'brush') {
    p.add(tube(0.02, 0.032, 0.6, 7), 'poles', [0, 0.24, 0]).add(tube(0.032, 0.022, 0.16, 7), 'poles', [0, -0.13, 0]).add(tube(0.036, 0.046, 0.12, 8), 'metal', [0, -0.26, 0])
    p.add(ball, 'poles2', [0, -0.37, 0], [0.058, 0.09, 0.05]).add(tube(0.045, 0, 0.14, 7), 'poles2', [0, -0.46, 0])
  }
  if (item === 'tooth') {
    rod(0.54, -0.2, 0.026, 'poles', 0.018)
    p.add(box, 'poles', [0, -0.34, 0], [0.05, 0.3, 0.03])
    for (const y of [-0.25, -0.32, -0.39, -0.46]) p.add(box, y < -0.3 && y > -0.42 ? 'poles2' : 'white', [0, y, 0.048], [0.048, 0.05, 0.075])
  }
  if (item === 'axe') {
    rod(0.5, -0.42, 0.021, 'poles', 0.021)
    rod(-0.4, -0.52, 0.018, 'metal', 0)
    rod(0.02, -0.16, 0.027, 'poles2')
    // The pick ahead, the shovel behind.
    path([[0, 0.53, 0.02], [0, 0.54, -0.1], [0, 0.49, -0.2]], 0.017, 'metal')
    p.add(box, 'metal', [0, 0.53, 0.08], [0.08, 0.018, 0.09], [0.25, 0, 0])
  }
  if (item === 'icicle') {
    p.add(tube(0.03, 0.044, 0.34, 6), 'poles', [0, 0.37, 0]).add(tube(0.044, 0.028, 0.4, 6), 'poles', [0, 0, 0]).add(tube(0.028, 0, 0.32, 6), 'poles', [0, -0.36, 0])
    for (const [y, a] of [[0.18, 1], [0.04, 3.4], [-0.1, 5.4]]) p.add(tube(0.018, 0, 0.17, 5), 'poles2', [Math.sin(a) * 0.045, y, Math.cos(a) * 0.045])
  }
  if (item === 'wand') {
    rod(0.52, -0.34, 0.021)
    for (const y of [0.52, 0.27]) p.add(tube(0.028, 0.028, 0.04, 6), 'poles2', [0, y, 0])
    // A star, leaning back so it shows from behind and from the side.
    const lean = 0.8
    const at = (x: number, y: number): P3 => [x, -0.43 + y * Math.cos(lean), y * Math.sin(lean)]
    p.add(ball, 'poles2', at(0, 0), [0.06, 0.06, 0.03], [lean, 0, 0])
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      const [x, y] = [Math.sin(a), Math.cos(a)]
      const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, 0, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -a))))
      p.add(tube(0, 0.04, 0.1, 4), 'poles2', at(x * 0.085, y * 0.085), [1, 1, 0.7], [turn.x, turn.y, turn.z])
    }
  }
}
