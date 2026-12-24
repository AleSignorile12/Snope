import { Euler, Vector3 } from 'three'
import type { BufferGeometry } from 'three'
import { ball, box, tube, type Piece, type P3, type Slot } from '../cloth'

/** Puts a shape down, counted from the ankle. */
type Put = (g: BufferGeometry, slot: Slot, at: P3, size?: P3, turn?: P3) => void

/** The part of a boot that is fixed to the board or ski. The toes are towards minus z; it all turns round the ankle. k: boot size. */
export function foot(p: Piece, k: number, item: string, [x, y, z]: P3, yaw = 0) {
  const spin = new Euler(0, yaw, 0)
  const put: Put = (g, slot, at, size = [1, 1, 1], turn = [0, 0, 0]) => {
    const o = new Vector3(at[0] * k, at[1], at[2] * k).applyEuler(spin)
    p.add(g, slot, [x + o.x, y + o.y, z + o.z], [size[0] * k, size[1], size[2] * k], [turn[0], turn[1] + yaw, turn[2]])
  }
  /** Sole, heel, and a round toe that slopes down from the ankle. */
  const shoe = (wide = 1, sole: Slot = 'dark') => {
    put(box, sole, [0, 0.12, -0.05], [0.19 * wide, 0.045, 0.36])
    put(ball, 'boots', [0, 0.19, 0.03], [0.1 * wide, 0.1, 0.12])
    put(ball, 'boots', [0, 0.165, -0.12], [0.1 * wide, 0.08, 0.125])
    put(box, 'boots', [0, 0.2, -0.05], [0.15 * wide, 0.09, 0.15], [-0.5, 0, 0])
  }
  if (item === 'moon') { shoe(1.3, 'boots2'); put(ball, 'boots', [0, 0.19, -0.1], [0.14, 0.095, 0.16]); return }
  if (item === 'bunny') {
    put(ball, 'boots', [0, 0.17, -0.06], [0.125, 0.09, 0.21])
    for (const s of [-1, 1]) { put(ball, 'boots', [s * 0.055, 0.3, -0.12], [0.035, 0.14, 0.03], [0.35, 0, s * -0.25]); put(ball, 'boots2', [s * 0.055, 0.305, -0.145], [0.02, 0.1, 0.015], [0.35, 0, s * -0.25]); put(ball, 'dark', [s * 0.05, 0.2, -0.235], [0.018, 0.022, 0.018]) }
    put(ball, 'boots2', [0, 0.18, 0.17], [0.06, 0.06, 0.06])
    return
  }
  if (item === 'monster') {
    put(ball, 'boots', [0, 0.17, -0.02], [0.14, 0.1, 0.19])
    for (const s of [-1, 0, 1]) { put(ball, 'boots', [s * 0.09, 0.15, -0.19 + Math.abs(s) * 0.03], [0.058, 0.06, 0.08]); put(tube(0, 0.035, 0.1, 5), 'boots2', [s * 0.095, 0.145, -0.28 + Math.abs(s) * 0.03], [1, 1, 1], [-1.5, 0, 0]) }
    return
  }
  shoe(item === 'racer' ? 1.08 : 1, item === 'wellies' ? 'boots2' : 'dark')
  if (item === 'classic' || item === 'furry') put(box, 'boots2', [0, 0.225, -0.08], [0.2, 0.05, 0.045], [-0.5, 0, 0])
  if (item === 'racer') put(box, 'boots2', [0, 0.21, -0.1], [0.215, 0.05, 0.04], [-0.5, 0, 0])
}

/** The part that goes up the shin and leans with it. Shins are one unit long and stretched, so heights are divided by bone, their real length. */
export function shaft(p: Piece, k: number, item: string, bone: number) {
  const put: Put = (g, slot, [x, y, z], size = [1, 1, 1], turn = [0, 0, 0]) => { p.add(g, slot, [x * k, -0.5 + y / bone, z * k], [size[0] * k, size[1] / bone, size[2] * k], turn) }
  const leg = (low: number, top: number, from: number, to: number, slot: Slot = 'boots') => put(tube(top, low, to - from, 10), slot, [0, (from + to) / 2, 0])
  // The joint, round so nothing opens when the ankle bends.
  put(ball, item === 'bunny' ? 'boots2' : 'boots', [0, -0.04, 0], [0.095, 0.09, 0.1])
  if (item === 'classic') { leg(0.1, 0.112, -0.05, 0.1); put(box, 'boots2', [0, 0.03, -0.1], [0.12, 0.04, 0.04]) }
  if (item === 'bunny') leg(0.085, 0.09, -0.05, 0.08, 'boots2')
  if (item === 'furry') { leg(0.1, 0.112, -0.05, 0.08); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; put(ball, 'boots2', [Math.sin(a) * 0.115, 0.085 + (i % 2) * 0.02, Math.cos(a) * 0.115], [0.055, 0.06, 0.055]) } }
  if (item === 'moon') { leg(0.14, 0.152, -0.06, 0.17); for (const y of [0.02, 0.13]) put(tube(0.16, 0.16, 0.04, 10), 'boots2', [0, y, 0]) }
  if (item === 'racer') { leg(0.115, 0.135, -0.05, 0.17); for (const y of [0.02, 0.11]) { put(box, 'boots2', [0, y, -0.02], [0.27, 0.035, 0.24]); put(box, 'metal', [0.03, y, -0.145], [0.08, 0.05, 0.03]) } }
  if (item === 'monster') { leg(0.115, 0.125, -0.05, 0.08); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; put(tube(0, 0.062, 0.11, 4), 'boots2', [Math.sin(a) * 0.115, 0.09, Math.cos(a) * 0.115], [1, 1, 1], [Math.cos(a) * 0.35, 0, Math.sin(a) * -0.35]) } }
  if (item === 'rocket') { leg(0.125, 0.145, -0.05, 0.13); for (const s of [-1, 1]) { put(tube(0.05, 0.05, 0.17, 8), 'boots2', [s * 0.145, 0.06, 0.07]); put(tube(0, 0.05, 0.07, 8), 'white', [s * 0.145, 0.18, 0.07]); put(tube(0.03, 0.05, 0.04, 8), 'dark', [s * 0.145, -0.045, 0.07]) } }
  if (item === 'wellies') { leg(0.128, 0.15, -0.06, 0.22); put(tube(0.158, 0.156, 0.04, 10), 'boots2', [0, 0.21, 0]) }
}
