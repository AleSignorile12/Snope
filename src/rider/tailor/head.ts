import type { Piece, P3 } from '../cloth'
import { ears } from './ears'
import { goggles } from './eyes'
import { face } from './face'
import { beard } from './beards'
import { hair } from './hair'
import { hat } from './hats'

/** Turns head sizes into metres. */
export type At = (x: number, y: number, z: number) => P3
/** What is worn above the neck. */
export interface Top { hat: string; hair: string; beard: string; eyes: string; ears: string; warmer: boolean }

/** Everything above the neck, around the middle of the head. */
export function head(p: Piece, r: number, top: Top) {
  const at: At = (x, y, z) => [x * r, y * r, z * r]
  const covered = top.hat === 'racer' || top.eyes === 'goalie'
  face(p, r, at, top.warmer && !covered && top.beard === 'none', !covered)
  hair(p, r, top.hair, at, top.hat !== 'none', top.eyes, !['none', 'buds', 'wired'].includes(top.ears))
  if (!covered) beard(p, r, top.beard, at)
  hat(p, r, top.hat, at)
  goggles(p, r, top.eyes, at)
  ears(p, r, top.ears, top.hat, at)
}
