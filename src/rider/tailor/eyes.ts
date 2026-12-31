import * as THREE from 'three'
import { ball, box, Piece, tube, type P3 } from '../cloth'
import { mask } from './forms'
import { arms, glasses, round, SMALL, type Q } from './glasses'
import type { At } from './head'

const FLAT: P3 = [Math.PI / 2, 0, 0]

/** A box whose sides all take the light alike. */
function even(size: P3, up = -1) {
  const g = box.clone().scale(...size)
  const n = g.getAttribute('normal') as THREE.BufferAttribute
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, up, 0)
  return g
}

/** Glasses with a shape: the outline of the right-hand lens, about 1 wide. The other side is its mirror. */
const PANES: Record<string, Q[]> = {
  retro: [[-0.46, 0.24], [-0.3, 0.36], [0.4, 0.36], [0.52, 0.2], [0.5, -0.2], [0.36, -0.36], [-0.2, -0.36], [-0.42, -0.14]],
  aviator: [[-0.42, 0.28], [0.1, 0.34], [0.46, 0.24], [0.5, -0.04], [0.32, -0.38], [0.04, -0.46], [-0.24, -0.32], [-0.42, 0]],
  cateye: [[-0.42, 0.14], [0.1, 0.26], [0.7, 0.52], [0.54, 0.02], [0.3, -0.3], [-0.1, -0.34], [-0.38, -0.16]],
  heart: round(24, (a) => [(0.5 * 16 * Math.sin(a) ** 3) / 16, (0.5 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))) / 15]),
  star: round(10, (a) => { const k = Math.round((a / Math.PI) * 5) % 2 ? 0.27 : 0.6; return [Math.sin(a) * k, Math.cos(a) * k] }),
}
/** A flat piece cut along an outline. */
function pane(points: Q[], r: number, k: number, thick: number) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x * k * r, y * k * r))), { depth: thick * r, bevelEnabled: false })
  return g
}

/** Goggles and glasses. The lens is in bands of light, like a sunrise you can wear. */
export function goggles(p: Piece, r: number, item: string, at: At) {
  const strap = (high: number, y = -0.04, k = 1.11, tilt = 0) => p.add(tube(r * k, r * k, r * high, 16), 'dark', at(0, y, 0), [1, 1, 1], [tilt, 0, 0]).add(tube(r * (k + 0.02), r * (k + 0.02), r * high * 0.36, 16), 'eyes', at(0, y, 0), [1, 1, 1], [tilt, 0, 0])
  if (glasses(p, r, item, at, strap)) return
  const q = new Piece(6)
  /** A padded frame bent round the face with the lens set into it. */
  const frame = (wide: number, tall: number, rim: number, y: number, turn: P3 = [0, 0, 0], out = 1.26, nose = 0.5) => {
    p.add(mask(r * (out - 0.06), r * 0.3, wide + 0.07, r * (tall + 0.05), nose), 'dark', at(0, y, 0), [1, 1, 1], turn)
    p.add(mask(r * out, r * 0.2, wide, r * tall, nose), 'eyes', at(0, y, 0), [1, 1, 1], turn)
    p.add(mask(r * (out + 0.07), r * 0.12, wide - rim * 1.1, r * (tall - rim), nose), 'eyes2', at(0, y, 0), [1, 1, 1], turn)
  }
  if (item === 'goggles') { strap(0.34); clip(0.34); frame(1, 0.48, 0.18, 0, [0, 0, 0], 1.18, 0.8) }
  if (item === 'wide') { strap(0.46); clip(0.46); frame(1.2, 0.58, 0.13, 0.02, [0, 0, 0], 1.23, 0.6) }
  if (item === 'shield') { strap(0.16); p.add(mask(r * 1.24, r * 0.14, 1.25, r * 0.22, 0.4, 0.75), 'eyes2', at(0, -0.02, 0)).add(mask(r * 1.26, r * 0.14, 1.27, r * 0.07, 0, 0.2), 'eyes', at(0, 0.2, 0)) }
  if (item === 'glacier') {
    arms(p, at, -0.02)
    for (const s of [-1, 1]) q.add(box, 'dark', at(s * 0.9, -0.06, -0.84), at(0.1, 0.44, 0.3), [0, s * -0.3, 0])
    for (const s of [-1, 1]) q.add(tube(r * 0.4, r * 0.4, r * 0.2, 12), 'eyes', at(s * 0.44, -0.06, -1), [1, 1, 1], FLAT).add(tube(r * 0.28, r * 0.28, r * 0.1, 12), 'eyes2', at(s * 0.44, -0.06, -1.1), [1, 1, 1], FLAT)
  }
  if (item === 'pixel') {
    // Cut out of squares, with a stepped shine.
    arms(p, at, 0.08, 0.11)
    q.add(even(at(1.56, 0.24, 0.14)), 'eyes', at(0, 0.155, -1.04))
    for (const s of [-1, 1]) {
      for (const [i, wide] of [0.68, 0.54, 0.4].entries()) q.add(even(at(wide, 0.13, 0.12)), 'eyes', at(s * 0.42, -0.03 - i * 0.13, -1.03))
      for (const i of [0, 1, 2]) q.add(even(at(0.13, 0.13, 0.1), 1), 'eyes2', at(s * 0.42 - 0.18 + i * 0.13, -0.03 - i * 0.13, -1.06))
    }
  }
  if (item === 'visor') {
    // One dark band from ear to ear with a line of light in it.
    strap(0.3)
    p.add(mask(r * 1.2, r * 0.26, 1.42, r * 0.36, 0.25, 0.3), 'dark', at(0, -0.02, 0)).add(mask(r * 1.23, r * 0.2, 1.45, r * 0.07, 0, 0.1), 'eyes', at(0, 0.29, 0)).add(mask(r * 1.25, r * 0.12, 1.18, r * 0.085, 0, 0.2), 'eyes2', at(0, 0, 0))
    for (const s of [-1, 1]) p.add(tube(r * 0.24, r * 0.24, r * 0.16, 10), 'eyes', at(s * 1.13, -0.02, -0.12), [1, 1, 1], [0, 0, Math.PI / 2])
  }
  if (PANES[item]) {
    const [thin, far] = item === 'retro' ? [false, 1.16] : [true, 1.06]
    if (thin) arms(p, at)
    else strap(0.32)
    for (const s of [-1, 1]) {
      const line = PANES[item].map(([x, y]): Q => [x * s, y])
      // A little turned, to follow the face. Drawn towards the eyes, so it is moved out by its own thickness.
      const [x, turn]: [number, P3] = [s * 0.48, [0, s * -0.32, 0]]
      q.add(pane(line, r, 1.08, 0.12), 'eyes', at(x, -0.06, -far), [1, 1, 1], turn).add(pane(line, r, item === 'star' ? 0.74 : 0.82, 0.12), 'eyes2', at(x + s * 0.01, -0.06, -far - 0.05), [1, 1, 1], turn)
      if (!thin) q.add(pane(line, r, 1.2, 0.3), 'dark', at(x, -0.06, -far + 0.06), [1, 1, 1], turn)
    }
    q.add(box, 'eyes', at(0, 0.06, -far), at(0.26, 0.1, 0.1))
  }
  if (item === 'bubble') {
    // One lens like half a ball.
    strap(0.36)
    p.add(mask(r * 1.2, r * 0.24, 0.98, r * 0.56, 0.4, 0.5), 'eyes', at(0, 0.02, 0)).add(ball, 'eyes2', at(0, 0.02, -0.86), at(0.82, 0.48, 0.5))
  }
  if (item === 'brass') {
    // Rings, tubes and a third lens nobody can explain.
    strap(0.24)
    for (const s of [-1, 1]) p.add(tube(r * 0.46, r * 0.42, r * 0.34, 12), 'metal', at(s * 0.46, -0.06, -1.02), [1, 1, 1], [-Math.PI / 2, 0, s * -0.2]).add(tube(r * 0.4, r * 0.4, r * 0.12, 12), 'eyes', at(s * 0.5, -0.06, -1.18), [1, 1, 1], [-Math.PI / 2, 0, s * -0.2]).add(tube(r * 0.3, r * 0.3, r * 0.1, 12), 'eyes2', at(s * 0.51, -0.06, -1.24), [1, 1, 1], [-Math.PI / 2, 0, s * -0.2])
    p.add(box, 'metal', at(0, -0.02, -1.04), at(0.3, 0.14, 0.12)).add(tube(r * 0.2, r * 0.2, r * 0.1, 10), 'metal', at(0.86, 0.34, -1.1), [1, 1, 1], FLAT).add(tube(r * 0.13, r * 0.13, r * 0.12, 10), 'eyes2', at(0.86, 0.34, -1.12), [1, 1, 1], FLAT)
  }
  if (item === 'headset') {
    // A box over the eyes.
    strap(0.3)
    p.add(box, 'dark', at(0, 0, -0.9), at(1.5, 0.78, 0.4)).add(even(at(1.62, 0.86, 0.5)), 'eyes', at(0, 0, -1.18)).add(box, 'eyes2', at(0, 0.02, -1.44), at(1.2, 0.2, 0.06))
    for (const s of [-1, 1]) p.add(ball, 'dark', at(s * 0.62, -0.28, -1.42), at(0.1, 0.1, 0.06))
  }
  if (item === 'snorkel') {
    strap(0.3)
    frame(0.8, 0.5, 0.13, 0, [0, 0, 0], 1.2, 0.8)
    // The pipe goes past the ear and up, so everyone behind can see it.
    p.add(tube(r * 0.13, r * 0.13, r * 2.1, 8), 'eyes2', at(1.26, 0.56, -0.1), [1, 1, 1], [0.1, 0, -0.08]).add(tube(r * 0.17, r * 0.17, r * 0.34, 8), 'eyes', at(1.35, 1.58, 0.02), [1, 1, 1], [0.1, 0, -0.08])
  }
  if (!q.empty) p.put(q, item === 'retro' ? [0.9, 0.9, 0.96] : SMALL)

  /** The buckle at the back, and the ends of the strap at the frame. */
  function clip(high: number) {
    p.add(box, 'eyes2', at(0, -0.04, 1.12), at(0.36, high * 0.62, 0.1))
    for (const s of [-1, 1]) p.add(box, 'eyes2', at(s * 1.1, -0.05, -0.34), at(0.1, high * 0.8, 0.22))
  }
}
