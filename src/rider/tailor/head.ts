import { ball, box, type Piece, type P3 } from '../cloth'
import { goggles } from './eyes'
import { face } from './face'
import { hair } from './hair'
import { hat } from './hats'

/** Turns head sizes into metres. */
export type At = (x: number, y: number, z: number) => P3

/** Eyewear that leaves a strip of cheek free, so the warmer sits lower and the two don't run together. */
const SLIM = ['pixel', 'glacier', 'shield']

/** Everything above the neck, around the middle of the head. */
export function head(p: Piece, r: number, item: string, cut: string, eyes: string, buds: boolean) {
  const at: At = (x, y, z) => [x * r, y * r, z * r]
  face(p, r, at, cut === 'beard' || item === 'racer' ? null : SLIM.includes(eyes) ? -0.44 : -0.2)
  hair(p, r, cut, at, item !== 'none')
  hat(p, r, item, at)
  goggles(p, r, eyes, at)
  if (buds) for (const s of [-1, 1]) p.add(ball, 'white', at(s * 1.12, -0.24, -0.08), at(0.17, 0.2, 0.2)).add(box, 'white', at(s * 1.14, -0.5, -0.14), at(0.13, 0.42, 0.13))
}
