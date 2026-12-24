import { ball, box, padded, tube, type Piece, type P3 } from '../cloth'

const LYING: P3 = [0, 0, Math.PI / 2]
/** What hangs on the back, around its own middle: z is away from the back. */
const PACKS: Record<string, (p: Piece) => void> = {
  none: () => {},
  day: (p) => p.add(box, 'pack', [0, 0, 0], [0.27, 0.33, 0.13]).add(box, 'metal', [0, 0.032, 0.07], [0.16, 0.08, 0.03]),
  tall: (p) => p.add(box, 'pack', [0, 0.02, 0.03], [0.33, 0.44, 0.2]).add(box, 'pack2', [0, -0.07, 0.15], [0.21, 0.16, 0.06]).add(tube(0.085, 0.085, 0.46), 'pack2', [0, 0.28, 0.09], [1, 1, 1], LYING),
  hip: (p) => p.add(box, 'pack', [0, -0.2, 0.02], [0.3, 0.15, 0.13]).add(box, 'pack2', [0, -0.18, 0.09], [0.18, 0.04, 0.03]),
  barrel: (p) => {
    p.add(padded([[-0.19, 0.11], [0, 0.15], [0.19, 0.11]]), 'pack', [0, -0.02, 0.07], [1, 1, 1], LYING)
    for (const x of [-0.1, 0.1]) p.add(tube(0.152, 0.152, 0.045), 'pack2', [x, -0.02, 0.07], [1, 1, 1], LYING)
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
    for (const s of [-1, 1]) p.add(tube(0.095, 0.095, 0.03, 12), 'dark', [s * 0.13, -0.01, 0.12], [1, 1, 1], [Math.PI / 2, 0, 0]).add(tube(0.05, 0.05, 0.03, 10), 'pack2', [s * 0.13, -0.01, 0.135], [1, 1, 1], [Math.PI / 2, 0, 0]).add(box, 'dark', [s * 0.14, 0.145, 0.05], [0.03, 0.06, 0.04])
  },
  duck: (p) => p.add(ball, 'pack', [0, -0.08, 0.11], [0.2, 0.15, 0.2]).add(ball, 'pack', [0, 0.13, 0.05], [0.125, 0.125, 0.125]).add(box, 'pack2', [0, 0.1, 0.18], [0.12, 0.045, 0.1]).add(ball, 'pack', [0, 0, 0.3], [0.07, 0.1, 0.08])
    .add(ball, 'dark', [-0.06, 0.16, 0.155], [0.02, 0.025, 0.02]).add(ball, 'dark', [0.06, 0.16, 0.155], [0.02, 0.025, 0.02]),
}
export const pack = (p: Piece, item: string) => { PACKS[item](p) }
