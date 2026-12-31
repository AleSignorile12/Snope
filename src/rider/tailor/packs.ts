import { BufferGeometry, Float32BufferAttribute, TorusGeometry, Vector3 } from 'three'
import type { Build } from '../builds'
import { ball, box, padded, pillow, tube, type Piece, type P3 } from '../cloth'
import { cable } from './extras'

const LYING: P3 = [0, 0, Math.PI / 2]
const FACING: P3 = [Math.PI / 2, 0, 0]
/** What hangs on the back, around its own middle: z is away from the back. */
const PACKS: Record<string, (p: Piece) => void> = {
  none: () => {},
  day: (p) => {
    // A round top with a lid, a pocket in front with a zip, a bottle at the side, a loop to hang it by.
    p.add(pillow(0.31, 0.38, 0.19), 'pack', [0, -0.02, 0.05]).add(pillow(0.32, 0.15, 0.21, 0.5), 'pack', [0, 0.14, 0.055], [1, 1, 1], [0.12, 0, 0], 2)
      .add(pillow(0.23, 0.17, 0.09), 'pack2', [0, -0.09, 0.145]).add(box, 'dark', [0, -0.045, 0.188], [0.15, 0.014, 0.012])
      .add(box, 'pack2', [0, 0.085, 0.16], [0.035, 0.09, 0.02]).add(box, 'metal', [0, 0.05, 0.168], [0.05, 0.028, 0.02])
      .add(new TorusGeometry(0.035, 0.012, 4, 8, Math.PI), 'pack2', [0, 0.21, 0.01])
    for (const s of [-1, 1]) p.add(pillow(0.06, 0.15, 0.13), 'pack', [s * 0.165, -0.11, 0.05], [1, 1, 1], [0, 0, 0], 3)
    p.add(tube(0.03, 0.032, 0.17, 8), 'white', [0.178, 0, 0.05]).add(tube(0.02, 0.022, 0.035, 8), 'dark', [0.178, 0.1, 0.05])
  },
  tall: (p) => {
    p.add(pillow(0.35, 0.5, 0.23), 'pack', [0, 0.02, 0.07]).add(pillow(0.36, 0.13, 0.25, 0.5), 'pack2', [0, 0.27, 0.07]).add(pillow(0.24, 0.17, 0.1), 'pack2', [0, -0.1, 0.19]).add(padded([[-0.24, 0.07], [-0.2, 0.085], [0.2, 0.085], [0.24, 0.07]]), 'pack2', [0, -0.27, 0.11], [1, 1, 1], LYING)
    for (const x of [-0.13, 0.13]) p.add(box, 'dark', [x, 0.02, 0.185], [0.024, 0.36, 0.02]).add(tube(0.092, 0.092, 0.025, 10), 'dark', [x, -0.27, 0.11], [1, 1, 1], LYING)
    p.add(tube(0.014, 0.014, 0.44, 5), 'metal', [0.2, 0.02, 0.13]).add(box, 'metal', [0.2, 0.25, 0.13], [0.025, 0.025, 0.15])
  },
  rolltop: (p) => p.add(pillow(0.3, 0.42, 0.2, 0.75), 'pack', [0, -0.03, 0.06]).add(tube(0.045, 0.045, 0.32), 'pack', [0, 0.2, 0.06], [1, 1, 1], LYING, 2).add(box, 'pack2', [0, 0.02, 0.165], [0.045, 0.36, 0.016]).add(box, 'metal', [0, 0.09, 0.176], [0.07, 0.035, 0.016]).add(box, 'pack2', [0, -0.17, 0.09], [0.28, 0.1, 0.17]),
  school: (p) => {
    p.add(box, 'pack', [0, -0.02, 0.05], [0.36, 0.27, 0.12]).add(box, 'pack2', [0, 0.045, 0.115], [0.37, 0.16, 0.02]).add(cable([[-0.05, 0.12, 0.05], [0, 0.17, 0.05], [0.05, 0.12, 0.05]], 0.013), 'pack2')
    for (const x of [-0.1, 0.1]) p.add(box, 'pack', [x, -0.03, 0.128], [0.035, 0.12, 0.014]).add(box, 'metal', [x, -0.06, 0.137], [0.045, 0.035, 0.012])
  },
  hip: (p) => p.add(pillow(0.32, 0.17, 0.15, 0.5), 'pack', [0, -0.1, 0.05]).add(box, 'dark', [0, -0.07, 0.122], [0.2, 0.014, 0.014]),
  barrel: (p) => {
    p.add(padded([[-0.19, 0.11], [0, 0.15], [0.19, 0.11]]), 'pack', [0, -0.02, 0.07], [1, 1, 1], LYING)
    for (const x of [-0.1, 0.1]) p.add(tube(0.152, 0.152, 0.045), 'pack2', [x, -0.02, 0.07], [1, 1, 1], LYING)
  },
  teddy: (p) => {
    // It holds on by itself.
    p.add(ball, 'pack', [0, -0.08, 0.08], [0.15, 0.165, 0.12]).add(ball, 'pack2', [0, -0.09, 0.15], [0.09, 0.1, 0.06]).add(ball, 'pack', [0, 0.15, 0.08], [0.125, 0.115, 0.11]).add(ball, 'pack2', [0, 0.125, 0.175], [0.055, 0.045, 0.04]).add(ball, 'dark', [0, 0.14, 0.21], [0.02, 0.016, 0.014])
    for (const s of [-1, 1]) p.add(ball, 'pack', [s * 0.1, 0.24, 0.07], [0.045, 0.045, 0.03]).add(ball, 'dark', [s * 0.05, 0.175, 0.17], [0.015, 0.018, 0.015]).add(ball, 'pack', [s * 0.17, 0, 0.05], [0.055, 0.1, 0.06], [0, 0, s * 0.7]).add(ball, 'pack', [s * 0.11, -0.22, 0.12], [0.062, 0.055, 0.09])
  },
  present: (p) => {
    p.add(box, 'pack', [0, -0.04, 0.09], [0.3, 0.28, 0.2]).add(box, 'pack', [0, 0.11, 0.09], [0.325, 0.06, 0.22], [0, 0, 0], 2).add(box, 'pack2', [0, -0.01, 0.09], [0.05, 0.31, 0.226]).add(box, 'pack2', [0, -0.04, 0.09], [0.31, 0.045, 0.21])
    for (const s of [-1, 1]) p.add(new TorusGeometry(0.05, 0.02, 5, 9), 'pack2', [s * 0.055, 0.18, 0.09], [1.1, 0.75, 1], [0, 0, s * 0.5])
  },
  cactus: (p) => {
    p.add(tube(0.13, 0.095, 0.17, 10), 'pack2', [0, -0.15, 0.1]).add(tube(0.145, 0.145, 0.04, 10), 'pack2', [0, -0.06, 0.1], [1, 1, 1], [0, 0, 0], 2).add(padded([[-0.06, 0.08], [0.06, 0.092], [0.22, 0.085], [0.29, 0.04]], 0, 0, 8), 'pack', [0, 0, 0.1])
    for (const s of [-1, 1]) p.add(tube(0.036, 0.036, 0.1, 7), 'pack', [s * 0.11, 0.05 + s * 0.03, 0.1], [1, 1, 1], LYING).add(padded([[0, 0.04], [0.09, 0.04], [0.13, 0.015]], 0, 0, 7), 'pack', [s * 0.155, 0.04 + s * 0.03, 0.1])
    p.add(ball, 'pack2', [0.02, 0.3, 0.1], [0.045, 0.03, 0.045])
  },
  logs: (p) => {
    for (const [x, y] of [[-0.11, -0.13], [0, -0.13], [0.11, -0.13], [-0.055, -0.035], [0.055, -0.035], [0, 0.06]]) p.add(tube(0.054, 0.054, 0.4, 8), 'pack', [y * 0.5, x + 0.05, y + 0.18], [1, 1, 1], LYING)
      .add(tube(0.036, 0.036, 0.41, 8), 'pack2', [y * 0.5, x + 0.05, y + 0.18], [1, 1, 1], LYING)
    for (const x of [-0.11, 0.11]) p.add(box, 'dark', [x, 0.05, 0.02], [0.02, 0.34, 0.03])
  },
  sled: (p) => {
    // Standing on its end, runners outwards.
    for (const x of [-0.12, -0.04, 0.04, 0.12]) p.add(box, 'pack', [x, 0.05, 0.05], [0.065, 0.66, 0.025])
    for (const y of [-0.2, 0.05, 0.3]) p.add(box, 'pack2', [0, y, 0.075], [0.32, 0.04, 0.03])
    for (const s of [-1, 1]) p.add(cable([[s * 0.15, -0.32, 0.12], [s * 0.15, 0, 0.13], [s * 0.15, 0.32, 0.13], [s * 0.15, 0.43, 0.09], [s * 0.15, 0.42, 0.02]], 0.017), 'metal')
  },
  jetpack: (p) => {
    p.add(box, 'dark', [0, 0, 0.02], [0.12, 0.2, 0.1])
    for (const s of [-1, 1]) {
      p.add(tube(0.095, 0.095, 0.36), 'pack', [s * 0.11, 0.02, 0.08]).add(tube(0, 0.095, 0.15), 'pack2', [s * 0.11, 0.275, 0.08])
        .add(tube(0.05, 0.1, 0.09), 'dark', [s * 0.11, -0.2, 0.08]).add(box, 'pack2', [s * 0.23, -0.1, 0.08], [0.1, 0.14, 0.03], [0, 0, s * 0.5])
    }
  },
  turtle: (p) => {
    p.add(ball, 'pack2', [0, -0.02, 0.0], [0.27, 0.32, 0.07]).add(ball, 'pack', [0, -0.02, 0.05], [0.235, 0.285, 0.13])
    for (const [x, y] of [[0, 0], [0, 0.17], [0, -0.19], [0.14, 0.08], [-0.14, 0.08], [0.14, -0.12], [-0.14, -0.12]]) p.add(ball, 'pack2', [x, y - 0.02, 0.165 - (x * x + y * y) * 1.7], [0.06, 0.06, 0.03])
  },
  // Only what they are fixed to; the wings themselves move (wings.ts). A row of spikes down the back.
  wings: (p) => { for (const [i, y] of [0.16, 0.02, -0.12].entries()) p.add(ball, 'pack', [0, y, 0], [0.09, 0.09, 0.05]).add(tube(0, 0.05, 0.13 - i * 0.02, 4), 'pack2', [0, y, 0.07], [1, 1, 1], [1.2, 0, 0]) },
  guitar: (p) => {
    const lean: P3 = [0, 0, -0.6]
    p.add(ball, 'pack', [-0.08, -0.14, 0.05], [0.18, 0.17, 0.07], lean).add(ball, 'pack', [0.03, 0.02, 0.05], [0.13, 0.13, 0.068], lean).add(ball, 'dark', [-0.04, -0.08, 0.1], [0.055, 0.055, 0.03])
      .add(box, 'pack2', [0.17, 0.23, 0.06], [0.055, 0.42, 0.05], lean).add(box, 'dark', [0.31, 0.43, 0.06], [0.1, 0.13, 0.05], lean)
  },
  bread: (p) => {
    p.add(tube(0.17, 0.13, 0.34, 10), 'pack2', [0, -0.05, 0.08]).add(tube(0.18, 0.18, 0.05, 10), 'pack', [0, 0.11, 0.08])
    for (const [x, z, a] of [[-0.09, 0.06, 0.16], [0.02, 0.13, -0.05], [0.09, 0.05, -0.26]]) p.add(ball, 'pack', [x - a * 0.4, 0.26, z], [0.058, 0.26, 0.058], [0, 0, a])
  },
  boombox: (p) => {
    p.add(box, 'pack', [0, 0, 0.05], [0.46, 0.26, 0.13]).add(box, 'dark', [0, 0.17, 0.05], [0.3, 0.03, 0.04]).add(box, 'pack2', [0, 0.02, 0.12], [0.1, 0.08, 0.02])
    for (const s of [-1, 1]) p.add(tube(0.095, 0.095, 0.03, 12), 'dark', [s * 0.13, -0.01, 0.12], [1, 1, 1], FACING).add(tube(0.05, 0.05, 0.03, 10), 'pack2', [s * 0.13, -0.01, 0.135], [1, 1, 1], FACING).add(box, 'dark', [s * 0.14, 0.145, 0.05], [0.03, 0.06, 0.04])
  },
  duck: (p) => p.add(ball, 'pack', [0, -0.08, 0.11], [0.2, 0.15, 0.2]).add(ball, 'pack', [0, 0.13, 0.05], [0.125, 0.125, 0.125]).add(box, 'pack2', [0, 0.1, 0.18], [0.12, 0.045, 0.1]).add(ball, 'pack', [0, 0, 0.3], [0.07, 0.1, 0.08])
    .add(ball, 'dark', [-0.06, 0.16, 0.155], [0.02, 0.025, 0.02]).add(ball, 'dark', [0.06, 0.16, 0.155], [0.02, 0.025, 0.02]),
}
export const pack = (p: Piece, item: string) => { PACKS[item](p) }

type Spot = [x: number, y: number, side: -1 | 1]
/** A flat band lying on the body. Every spot is how far sideways, how high, and -1 for the front or 1 for the back. */
function band(b: Build, girth: (y: number) => number, spots: Spot[], wide: number, thick: number) {
  const k = b.chest[0] / b.chest[1]
  const on = ([x, y, side]: Spot) => {
    const g = girth(y)
    const z = side * Math.sqrt(Math.max(0, g * g - (x / k) ** 2))
    const slope = (girth(y + 0.004) - girth(y - 0.004)) / 0.008
    // Where the band goes over the edge, it lies on the edge.
    const at = new Vector3(Math.sign(x) * Math.min(Math.abs(x), g * k), y, z)
    return { at, out: new Vector3(at.x / (k * k), -g * slope, z).normalize() }
  }
  // Many small steps, so it follows the chest instead of cutting through it.
  const line = spots.flatMap((s, i) => { const n = spots[i + 1]; return n ? Array.from({ length: 4 }, (_, j): Spot => [s[0] + ((n[0] - s[0]) * j) / 4, s[1] + ((n[1] - s[1]) * j) / 4, j < 2 ? s[2] : n[2]]) : [s] }).map(on)
  const pos: number[] = []
  const ring = line.map(({ at, out }, i) => {
    const [a, z] = [line[Math.max(0, i - 1)].at, line[Math.min(line.length - 1, i + 1)].at]
    const across = new Vector3().subVectors(z, a).cross(out).normalize().multiplyScalar(wide / 2)
    const [low, top] = [at.clone().addScaledVector(out, -0.012), at.clone().addScaledVector(out, thick)]
    return [low.clone().sub(across), top.clone().sub(across.clone().multiplyScalar(0.85)), top.clone().add(across.clone().multiplyScalar(0.85)), low.clone().add(across)]
  })
  for (let i = 0; i + 1 < ring.length; i++) for (let j = 0; j < 3; j++) {
    const [p, q, r, s] = [ring[i][j], ring[i][j + 1], ring[i + 1][j + 1], ring[i + 1][j]]
    for (const v of [p, q, r, p, r, s]) pos.push(v.x, v.y, v.z)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  return g
}

/** Two padded straps: from the top of the pack over the shoulders, down the front, and back under the arms. girth: how thick the body is at each height. */
export function straps(p: Piece, b: Build, item: string, girth: (y: number) => number) {
  if (item === 'none' || item === 'wings' || item === 'teddy') return
  const { rise } = b
  const k = b.chest[0] / b.chest[1]
  const slot = ['day', 'tall', 'rolltop', 'school', 'hip'].includes(item) ? 'pack' : 'dark'
  if (item === 'hip') {
    // A belt, all the way round.
    const y = rise * 0.36
    const round = Array.from({ length: 13 }, (_, i): Spot => { const a = (i / 12) * Math.PI * 2; return [Math.sin(a) * girth(y) * k, y, Math.cos(a) < 0 ? 1 : -1] })
    p.add(band(b, girth, round, 0.045, 0.012), 'pack2').add(box, 'metal', [0, y, -girth(y) - 0.014], [0.06, 0.05, 0.02])
    return
  }
  const top = [0, 1, 2, 3, 4, 5, 6].map((i) => rise * 0.72 + (i / 6) * (rise * 0.28 + 0.045))
  for (const s of [-1, 1]) {
    const x = s * 0.148
    const edge = (y: number) => s * girth(y) * k
    const spots: Spot[] = [
      ...top.map((y): Spot => [x, y, 1]), [x, rise + 0.075, -1], ...[...top].reverse().map((y): Spot => [x, y, -1]),
      [s * 0.16, rise * 0.55, -1], [s * 0.19, rise * 0.42, -1], [edge(rise * 0.34) * 0.96, rise * 0.34, -1], [edge(rise * 0.32), rise * 0.32, 1], [s * 0.13, rise * 0.32, 1],
    ]
    p.add(band(b, girth, spots, 0.056, 0.016), slot)
    // The buckle to pull it tight.
    const y = rise * 0.56
    p.add(box, 'metal', [s * 0.158, y, -Math.sqrt(girth(y) ** 2 - (0.158 / k) ** 2) - 0.016], [0.05, 0.026, 0.016], [0, s * 0.5, 0])
  }
}
