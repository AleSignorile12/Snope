import { TorusGeometry } from 'three'
import { ball, box, tube, type Piece, type P3 } from '../cloth'
import type { At } from './head'
import { plugs } from './wires'

/** Too tall or too wide for a band over the top: it goes round the neck side instead. */
const TALL = ['santa', 'nightcap', 'propeller', 'cowboy', 'cone', 'fondue', 'crown', 'bear', 'dino', 'frog', 'trapper', 'bobble', 'viking', 'knight', 'unicorn', 'hardhat', 'astronaut', 'aero', 'mohawk', 'shark']
const SIDE: P3 = [0, 0, Math.PI / 2]

/** Things on the ears. Over a hat they sit further out. */
export function ears(p: Piece, r: number, item: string, hat: string, at: At) {
  if (item === 'none') return
  if (item === 'wired') return plugs(p, at)
  if (item === 'buds') {
    for (const s of [-1, 1]) p.add(ball, 'ears', at(s * 1.08, -0.24, -0.08), at(0.17, 0.2, 0.2)).add(box, 'ears', at(s * 1.1, -0.5, -0.14), at(0.13, 0.42, 0.13))
    return
  }
  const big = hat === 'astronaut' ? 1.42 : hat === 'none' ? 1.1 : 1.22
  const behind = TALL.includes(hat)
  const band = (thick: number, slot: 'ears' | 'ears2' = 'ears') => p.add(new TorusGeometry(r * big, r * thick, 6, 16, Math.PI), slot, at(0, behind ? -0.2 : -0.08, 0), [1, behind ? 1 : 1.04, 1], behind ? [Math.PI / 2 + 0.25, 0, 0] : [0, 0, 0])
  const cup = (wide: number, deep: number, slot: 'ears' | 'ears2', out = 0) => { for (const s of [-1, 1]) p.add(tube(r * wide, r * wide, r * deep, 12), slot, at(s * (big + out), -0.12, 0.04), [1, 1, 1], SIDE) }
  if (item === 'headphones') { band(0.08); cup(0.42, 0.2, 'ears2', -0.05); cup(0.36, 0.2, 'ears', 0.1) }
  if (item === 'studio') {
    band(0.13)
    cup(0.56, 0.24, 'ears2', -0.03)
    cup(0.5, 0.24, 'ears', 0.15)
    for (const s of [-1, 1]) p.add(tube(r * 0.2, r * 0.2, r * 0.1, 10), 'ears2', at(s * (big + 0.29), -0.12, 0.04), [1, 1, 1], SIDE)
  }
  if (item === 'cat') {
    band(0.1)
    cup(0.46, 0.3, 'ears', 0.02)
    cup(0.26, 0.1, 'ears2', 0.2)
    for (const s of [-1, 1]) {
      const [x, y, z] = behind ? [s * (big + 0.1), 0.5, 0.04] : [s * big * 0.62, big * 0.98, 0]
      p.add(tube(0, r * 0.34, r * 0.56, 4), 'ears', at(x, y, z), [1, 1, 0.5], [0, 0, s * -0.42]).add(tube(0, r * 0.19, r * 0.34, 4), 'ears2', at(x, y - 0.06, z + 0.12), [1, 1, 0.5], [0, 0, s * -0.42])
    }
  }
  if (item === 'muffs') {
    band(0.06, 'ears2')
    for (const s of [-1, 1]) for (const [y, z] of [[0, 0], [0.22, 0.1], [-0.22, 0.12], [0.02, 0.28], [0, -0.22]]) p.add(ball, 'ears', at(s * (big + 0.04), -0.12 + y, 0.04 + z), at(0.24, 0.3, 0.3))
  }
  if (item === 'donuts') {
    band(0.07, 'ears2')
    for (const s of [-1, 1]) {
      p.add(new TorusGeometry(r * 0.3, r * 0.17, 7, 12), 'ears2', at(s * big, -0.12, 0.04), [1, 1, 1], [0, Math.PI / 2, 0]).add(new TorusGeometry(r * 0.3, r * 0.15, 7, 12), 'ears', at(s * (big + 0.09), -0.12, 0.04), [1, 1, 1], [0, Math.PI / 2, 0])
      for (const [i, slot] of (['white', 'metal', 'dark', 'white', 'metal'] as const).entries()) p.add(box, slot, at(s * (big + 0.24), -0.12 + Math.cos(i * 1.26) * 0.3, 0.04 + Math.sin(i * 1.26) * 0.3), at(0.06, 0.12, 0.05), [i, 0, 0])
    }
  }
  if (item === 'headset') {
    band(0.07)
    cup(0.4, 0.26, 'ears', 0.02)
    p.add(tube(r * 0.05, r * 0.05, r * 0.9, 5), 'ears2', at(-big * 0.86, -0.52, -0.52), [1, 1, 1], [1.15, 0, -0.35]).add(ball, 'dark', at(-big * 0.6, -0.7, -0.92), at(0.14, 0.12, 0.12))
      .add(tube(r * 0.04, r * 0.04, r * 1.1, 5), 'ears2', at(big + 0.1, 0.55, 0.14), [1, 1, 1], [0.15, 0, -0.1]).add(ball, 'ears2', at(big + 0.16, 1.12, 0.22), at(0.1, 0.1, 0.1))
  }
}
