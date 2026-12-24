import type { Ride } from '../rider/board'
import { MOVES, type MoveId } from '../rider/moves'

/** What happened between take-off and landing. Angles in radians; plus is left and backwards. */
export interface Jump { ride: Ride; switch: boolean; spin: number; flip: number; grabs: [MoveId, number][]; time: number }
/** ids mark which entries of the trick guide this jump ticks off. */
export interface Landed { name: string; points: number; ids: string[] }

const TIMES = ['', '', 'Double ', 'Triple ', 'Quad ']

/** The real name of the turning part of a jump, and its id in the guide. */
function turning({ ride, switch: sw, spin, flip }: Jump): [name: string, id: string] {
  const half = Math.abs(Math.round(spin / Math.PI))
  const flips = Math.round(flip / (Math.PI * 2))
  const n = Math.min(4, Math.abs(flips))
  const deg = half * 180
  const board = ride === 'board'
  // Left foot in front: turning left opens your chest to the way down, which is frontside. Switch swaps it.
  const side = board && half ? (spin > 0 !== sw ? 'Frontside ' : 'Backside ') : ''
  const lead = sw ? 'Switch ' : ''
  if (!n) {
    if (!half) return ['', '']
    const id = half > 4 ? 'spin720' : `spin${deg}`
    // Switch frontside has its own name, after Steve Caballero.
    if (sw && side === 'Frontside ') return [half === 1 ? 'Half cab' : `Cab ${deg}`, id]
    return [`${lead}${side}${deg}`, id]
  }
  const back = flips > 0
  if (n > 1 && back && half) return [`${lead}${side}${TIMES[n]}cork ${deg}`, 'dcork']
  if (half < 2) {
    if (!board && back && half && n === 1) return [`${lead}Flair`, 'flair']
    const plain = board ? (back ? 'Wildcat' : 'Tamedog') : back ? 'Backflip' : 'Front flip'
    return [`${lead}${TIMES[n]}${plain}${half ? ` ${deg}` : ''}`, back ? 'back' : 'front']
  }
  return [`${lead}${side}${TIMES[n]}${back ? 'Rodeo' : 'Misty'} ${deg}`, back ? 'rodeo' : 'misty']
}

/** What a landed jump is called and what it pays. Null when nothing much happened. */
export function trick(jump: Jump): Landed | null {
  const half = Math.abs(Math.round(jump.spin / Math.PI))
  const flips = Math.abs(Math.round(jump.flip / (Math.PI * 2)))
  const [turn, id] = turning(jump)
  const { grabs } = jump
  let points = half * 100 + flips * 300 + (half > 1 && flips ? 200 : 0)
  for (const [move, held] of grabs) points += MOVES[move].points + Math.min(20, Math.round(held * 10)) * 10
  // One jump, several grabs: each extra one is worth more than the last.
  points += grabs.slice(1).reduce((sum, _, i) => sum + 150 * (i + 1), 0)
  if (jump.switch && points) points += 100
  if (!points) return jump.time > 1.2 ? { name: 'Straight air', points: 50, ids: [] } : null
  // Real tricks are said in this order: turn first, then the grabs.
  const words = [turn, grabs.map(([m]) => MOVES[m].name).join(' to ')].filter(Boolean).join(' ')
  const name = words.toLowerCase().replace(/^./, (c) => c.toUpperCase())
  const ids = [...grabs.map(([m]) => m as string), id, jump.switch ? 'switch' : '', grabs.length > 1 ? 'combo' : ''].filter(Boolean)
  return { name, points: Math.round(points / 10) * 10, ids }
}
