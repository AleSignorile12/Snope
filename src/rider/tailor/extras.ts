import { type BufferGeometry, CatmullRomCurve3, TorusGeometry, TubeGeometry, Vector3 } from 'three'
import type { Build } from '../builds'
import { arc, ball, box, BULBS, tube, type P3, type Piece } from '../cloth'

/** A string or a strap through some points. */
export const cable = (points: P3[], thick = 0.011, closed = false) => new TubeGeometry(new CatmullRomCurve3(points.map((q) => new Vector3(...q)), closed), points.length * 3, thick, 4, closed)
/** A place on somebody's chest or back: how far round from the front, how high. deep: how thick they are there. */
export const surface = ({ rise }: Build, deep: number) => (round: number, y: number, out = 1.06): P3 => {
  const d = deep * out * (y > rise * 0.75 ? 1 - (y - rise * 0.75) * 1.1 : 0.9 + (0.1 * Math.max(0, y)) / (rise * 0.75))
  return [Math.sin(round) * d * 1.375, y, -Math.cos(round) * d]
}

/** Where the fairy lights hang: round and round, from the hip to the shoulders. */
export function bulbs(b: Build, deep: number, back: number): P3[] {
  const [on, behind] = [surface(b, deep), surface(b, back)]
  return Array.from({ length: BULBS }, (_, i) => { const a = -0.7 + i * 0.9; return (Math.cos(a) > 0 ? on : behind)(a, b.rise * (0.2 + i * 0.05), 1.1) })
}

/** Things worn on the front or round the middle. deep: how thick the chest is, back: the same behind. side: only there, for what can be worn on one side. */
export function trinket(p: Piece, b: Build, item: string, deep: number, back: number, side?: string) {
  const { rise } = b
  const on = surface(b, deep)
  const behind = surface(b, back)
  const hang = (low: number, thick: number, slot: 'extra' | 'extra2' | 'metal') => p.add(cable([[-0.13, rise + 0.04, -0.12], on(-0.42, rise * 0.8), on(0, low), on(0.42, rise * 0.8), [0.13, rise + 0.04, -0.12]], thick), slot)
  if (item === 'tie') {
    p.add(box, 'extra', on(0, rise * 0.95, 1.08), [0.055, 0.05, 0.04]).add(tube(0.03, 0.052, 0.26, 4), 'extra', on(0, rise * 0.7, 1.12), [1, 0.78, 0.45]).add(tube(0.052, 0, 0.06, 4), 'extra', on(0, rise * 0.41, 1.14), [1, 1, 0.45])
      .add(tube(0.15, 0.135, 0.035, 10), 'extra2', [0, rise + 0.07, -0.02])
  }
  if (item === 'bowtie') {
    for (const s of [-1, 1]) p.add(tube(0.012, 0.065, 0.12, 4), 'extra', [s * 0.065, rise + 0.02, -deep * 0.98], [1, 1, 0.5], [0, 0, s * Math.PI / 2])
    p.add(ball, 'extra2', [0, rise + 0.02, -deep * 1.04], [0.026, 0.03, 0.026])
  }
  if (item === 'medal') {
    hang(rise * 0.64, 0.02, 'extra2')
    const [x, y, z] = on(0, rise * 0.54, 1.12)
    p.add(tube(0.062, 0.062, 0.025, 12), 'extra', [x, y, z], [1, 1, 1], [Math.PI / 2, 0, 0]).add(tube(0.034, 0.034, 0.03, 8), 'extra2', [x, y, z - 0.004], [1, 1, 1], [Math.PI / 2, 0, 0])
  }
  if (item === 'chain') {
    hang(rise * 0.68, 0.019, 'extra')
    const [x, y, z] = on(0, rise * 0.57, 1.14)
    // A small mountain to go with the big one.
    p.add(tube(0, 0.075, 0.1, 3), 'extra', [x, y, z], [1, 1, 0.4]).add(tube(0, 0.032, 0.042, 3), 'extra2', [x, y + 0.03, z - 0.012], [1, 1, 0.5])
  }
  if (item === 'camera') {
    hang(rise * 0.62, 0.014, 'extra2')
    const k = 1.3
    const [x, y, z] = on(0, rise * 0.48, 1.3)
    const put = (g: BufferGeometry, slot: 'extra' | 'extra2' | 'dark' | 'white', [a, b, c]: P3, size: P3, turn?: P3) => p.add(g, slot, [x + a * k, y + b * k, z + c * k], [size[0] * k, size[1] * k, size[2] * k], turn)
    put(box, 'extra', [0, 0, 0], [0.17, 0.11, 0.07])
    put(box, 'extra', [0, 0.065, 0], [0.06, 0.03, 0.05])
    put(tube(0.042, 0.046, 0.07, 12), 'dark', [0, 0, -0.055], [1, 1, 1], [Math.PI / 2, 0, 0])
    put(ball, 'extra2', [0, 0, -0.09], [0.028, 0.028, 0.014])
    put(box, 'white', [0.06, 0.04, -0.036], [0.025, 0.02, 0.012])
  }
  if (item === 'sash') {
    const turn: P3[] = [[-0.5, 0.96], [-0.1, 0.66], [0.45, 0.42], [1.1, 0.24]].map(([a, y]) => on(a, rise * y, 1.09))
    const home: P3[] = [[1.9, 0.24], [2.7, 0.46], [3.3, 0.72], [3.7, 0.96]].map(([a, y]) => behind(a, rise * y, 1.09))
    p.add(cable([...turn, ...home], 0.034, true), 'extra').add(ball, 'extra2', on(0.95, rise * 0.29, 1.2), [0.06, 0.06, 0.03])
  }
  if (item === 'bib') for (const [a, d] of [[0, deep], [Math.PI, back]]) {
    if (side === (a ? 'front' : 'back')) continue
    // Number 7, front, back or both. The strings are pretend.
    const k = Math.cos(a)
    p.add(arc([[0.13, d * 1.02], [rise * 0.75, d * 1.07], [rise * 0.86, d * 1.0]], a, 1.5), 'extra', [0, 0, 0], [1.375, 1, 1])
      .add(box, 'extra2', [0, rise * 0.66, -k * d * 1.07], [0.13, 0.032, 0.03]).add(box, 'extra2', [k * -0.022, rise * 0.45, -k * d * 1.05], [0.036, 0.17, 0.03], [0, 0, k * 0.32])
  }
  if (item === 'lights') {
    const points = bulbs(b, deep, back)
    p.add(cable(points, 0.009), 'wire')
    points.forEach((q, i) => p.add(ball, (['bulb', 'bulb2', 'bulb3'] as const)[i % 3], q, [0.042, 0.05, 0.042]))
  }
  if (item === 'ring') {
    // Round the waist, with a head in front, like at the pool.
    const [r, y] = [0.31, 0.13]
    p.add(new TorusGeometry(r, 0.095, 8, 18), 'extra', [0, y, 0], [1.08, 0.92, 1], [Math.PI / 2, 0, 0])
      .add(ball, 'extra', [0, y + 0.12, -r - 0.05], [0.07, 0.13, 0.07]).add(ball, 'extra', [0, y + 0.25, -r - 0.08], [0.085, 0.08, 0.09]).add(box, 'extra2', [0, y + 0.235, -r - 0.18], [0.085, 0.035, 0.09])
    for (const s of [-1, 1]) p.add(ball, 'dark', [s * 0.058, y + 0.275, -r - 0.13], [0.016, 0.02, 0.016])
  }
}
