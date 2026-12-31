import * as THREE from 'three'
import { ball, box, Piece, tube, type P3 } from '../cloth'
import { mask, visage } from './forms'
import type { At } from './head'

export type Q = [x: number, y: number]
export const round = (n: number, at: (a: number) => Q): Q[] => Array.from({ length: n }, (_, i) => at((i / n) * Math.PI * 2))
const FLAT: P3 = [Math.PI / 2, 0, 0]
/** Outlines of the right-hand lens, about 1 wide. The other side is its mirror. */
const LINES: Record<string, Q[]> = {
  thick: [[-0.44, 0.24], [-0.34, 0.34], [0.44, 0.38], [0.56, 0.26], [0.44, -0.2], [0.26, -0.34], [-0.16, -0.34], [-0.36, -0.14]],
  // Straight along the top, rounded to a point below: what pirates wear.
  patch: [[-0.33, 0.24], [0.33, 0.24], [0.37, 0.12], [0.33, -0.08], [0.2, -0.3], [0.06, -0.41], [-0.06, -0.41], [-0.2, -0.3], [-0.33, -0.08], [-0.37, 0.12]],
  flame: [[-0.42, 0.1], [-0.2, 0.3], [-0.12, 0.62], [0.12, 0.34], [0.3, 0.8], [0.42, 0.36], [0.78, 0.66], [0.6, 0], [0.34, -0.34], [-0.1, -0.38], [-0.38, -0.18]],
}
const shape = (line: Q[], k: number, r: number) => line.map(([x, y]) => new THREE.Vector2(x * k * r, y * k * r))
const solid = (s: THREE.Shape, thick: number) => new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false })

/** Glasses sit within the face: this is how much smaller than the head's own measures they are. */
export const SMALL: P3 = [0.78, 0.78, 0.93]
/** The arms of ordinary glasses, from the frame back over the ears. */
export const arms = (p: Piece, at: At, y = 0.06, thick = 0.08) => { for (const s of [-1, 1]) p.add(box, 'eyes', at(s * 0.86, y, -0.39), at(0.07, thick, 1.2), [0.04, s * 0.17, 0]) }

/** Ordinary glasses and some that aren't. False when the item is a pair of goggles. */
export function glasses(p: Piece, r: number, item: string, at: At, strap: (high: number, y?: number, k?: number, tilt?: number) => void): boolean {
  // Drawn as wide as the head, then made to fit.
  const q = new Piece(6)
  /** Two lenses in a frame. bold: how wide the rim is. */
  const pair = (line: Q[], size: number, bold: number, y = -0.02, far = 1.1) => {
    for (const s of [-1, 1]) {
      const mine = line.map(([x, h]): Q => [x * s, h])
      const rim = new THREE.Shape(shape(mine, size, r))
      const inner = shape(mine, size * (1 - bold), r)
      rim.holes.push(new THREE.Path(inner))
      const turn: P3 = [0, s * -0.2, 0]
      q.add(solid(rim, r * 0.13), 'eyes', at(s * 0.46, y, -far), [1, 1, 1], turn).add(solid(new THREE.Shape(inner), r * 0.05), 'eyes2', at(s * 0.46, y, -far + 0.03), [1, 1, 1], turn)
    }
    q.add(box, 'eyes', at(0, y + 0.07, -far - 0.02), at(0.2, 0.09, 0.1))
  }
  if (item === 'thick') { pair(LINES.thick, 1.04, 0.24); arms(p, at, 0.09, 0.13) }
  else if (item === 'flame') { pair(LINES.flame, 0.98, 0.26); arms(p, at, 0.06, 0.09) }
  else if (item === 'cinema') {
    // One lens of each, and a paper frame.
    for (const s of [-1, 1]) q.add(box, 'white', at(s * 0.47, 0, -1.04), at(0.98, 0.72, 0.09), [0, s * -0.2, 0]).add(box, s < 0 ? 'eyes' : 'eyes2', at(s * 0.47, 0, -1.09), at(0.62, 0.42, 0.06), [0, s * -0.2, 0])
    for (const s of [-1, 1]) p.add(box, 'white', at(s * 0.86, 0.08, -0.39), at(0.06, 0.16, 1.2), [0, s * 0.17, 0])
  } else if (item === 'shutter') {
    for (const s of [-1, 1]) q.add(box, 'dark', at(s * 0.46, 0, -1.03), at(0.8, 0.66, 0.05), [0, s * -0.2, 0])
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) q.add(box, 'eyes', at(s * 0.46, 0.33 - i * 0.22, -1.08), at(i === 0 || i === 3 ? 0.84 : 0.9, 0.12, 0.1), [0, s * -0.2, 0])
    for (const s of [-1, 1]) for (const x of [0.06, 0.88]) q.add(box, 'eyes', at(s * x, 0, -1.08 + x * 0.12), at(0.09, 0.76, 0.1))
    arms(p, at, 0.08, 0.11)
  } else if (item === 'patch') {
    // A thin cord, low over the ear on this side and high over the brow on the other.
    p.add(tube(r * 0.99, r * 0.99, r * 0.07, 20), 'eyes', at(0, 0.27, 0), [0.97, 1, 1], [0.1, 0, -0.3])
    const cloth = new THREE.ExtrudeGeometry(new THREE.Shape(shape(LINES.patch, 1, r)), { depth: r * 0.05, bevelEnabled: true, bevelThickness: r * 0.05, bevelSize: r * 0.04, bevelSegments: 1 })
    p.add(cloth, 'eyes', at(0.36, 0.02, -0.98), [1, 1, 1], [0.08, -0.34, 0])
  }
  else if (item === 'cucumber') for (const s of [-1, 1]) {
    p.add(tube(r * 0.38, r * 0.38, r * 0.12, 14), 'eyes', at(s * 0.4, 0, -0.98), [1, 1, 1], [Math.PI / 2, 0, s * 0.2]).add(tube(r * 0.31, r * 0.31, r * 0.12, 12), 'eyes2', at(s * 0.4, 0, -1.01), [1, 1, 1], [Math.PI / 2, 0, s * 0.2])
    for (let i = 0; i < 5; i++) p.add(ball, 'eyes', at(s * 0.4 + Math.sin(i * 1.26) * 0.15, Math.cos(i * 1.26) * 0.15, -1.08), at(0.035, 0.055, 0.03))
  } else if (item === 'flower') {
    arms(p, at)
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) q.add(ball, 'eyes', at(s * 0.48 + Math.sin(i * 1.047) * 0.29, Math.cos(i * 1.047) * 0.29, -1.02 + Math.abs(Math.sin(i * 1.047)) * 0.05), at(0.19, 0.19, 0.08))
      q.add(tube(r * 0.25, r * 0.25, r * 0.1, 12), 'eyes2', at(s * 0.48, 0, -1.1), [1, 1, 1], FLAT)
    }
  } else if (item === 'swim') {
    strap(0.09, 0.04)
    for (const s of [-1, 1]) p.add(ball, 'eyes', at(s * 0.42, -0.02, -0.96), at(0.36, 0.25, 0.18), [0, s * -0.3, s * 0.12]).add(ball, 'eyes2', at(s * 0.42, -0.02, -1.04), at(0.27, 0.17, 0.14), [0, s * -0.3, s * 0.12])
    p.add(tube(r * 0.04, r * 0.04, r * 0.3, 5), 'eyes', at(0, 0.02, -1.08), [1, 1, 1], [0, 0, Math.PI / 2])
  } else if (item === 'moto') {
    // Dirt goggles: a deep frame, a beak over the nose and a peak above.
    strap(0.42)
    p.add(mask(r * 1.24, r * 0.36, 0.98, r * 0.56, 0.2, 0.35), 'dark', at(0, 0, 0)).add(mask(r * 1.33, r * 0.3, 0.94, r * 0.5, 0.35, 0.3), 'eyes', at(0, 0.02, 0)).add(mask(r * 1.38, r * 0.12, 0.78, r * 0.32, 0.5, 0.3), 'eyes2', at(0, 0.05, 0))
      .add(tube(r * 0.1, r * 0.4, r * 0.42, 4), 'eyes', at(0, -0.44, -1.2), [1, 1, 0.5], [0.35, 0, 0])
    for (const s of [-1, 1]) p.add(box, 'eyes', at(s * 0.98, 0.06, -0.74), at(0.16, 0.62, 0.26), [0, s * -0.6, 0]).add(ball, 'dark', at(s * 0.5, 0.52, -1.14), at(0.14, 0.05, 0.08))
  } else if (item === 'goalie') {
    // The whole face behind a hard shell: two holes to look through, a few to breathe, stripes over the brow.
    for (const s of [-1, 1]) p.add(box, 'dark', at(s * 0.98, 0.06, 0), at(0.06, 0.12, 0.66), [0, s * 0.1, 0])
    p.add(visage(r, 1.15, 1.32, 0.78), 'eyes')
    for (const s of [-1, 1]) {
      p.add(ball, 'dark', at(s * 0.35, -0.02, -0.99), at(0.23, 0.16, 0.1), [0, s * -0.36, s * 0.12])
      for (const [x, y, z] of [[0.13, -0.5, -1.02], [0.36, -0.44, -0.95], [0.25, -0.68, -0.92]]) p.add(ball, 'dark', at(s * x, y, z), at(0.06, 0.07, 0.05))
      p.add(box, 'eyes2', at(s * 0.17, 0.4, -0.97), at(0.42, 0.15, 0.09), [-0.4, s * -0.2, s * 0.5]).add(box, 'eyes2', at(s * 0.72, -0.36, -0.74), at(0.3, 0.1, 0.08), [0, s * -0.8, s * 0.3])
    }
  } else if (item === 'masque') {
    // For the ball, with feathers on one side.
    strap(0.07, 0.04)
    p.add(mask(r * 1.12, r * 0.1, 1.12, r * 0.42, 0.7, 0.15), 'eyes', at(0, 0.02, 0))
    for (const s of [-1, 1]) p.add(ball, 'dark', at(s * 0.4, 0, -1.03), at(0.24, 0.13, 0.08), [0, s * -0.38, s * 0.2])
    for (const [i, h] of [0.9, 0.72, 0.52].entries()) p.add(ball, 'eyes2', at(0.86 + i * 0.12, 0.34 + h * 0.5, -0.72 + i * 0.12), at(0.11, h * 0.62, 0.05), [0.2, 0, -0.2 - i * 0.28])
  } else return false
  if (!q.empty) p.put(q, SMALL)
  return true
}
