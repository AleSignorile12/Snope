import type { Ride } from '../rider/board'
import { MOVES, type MoveId } from '../rider/moves'

/** What happened between take-off and landing. Angles in radians; plus is left and backwards. */
export interface Jump {
  ride: Ride; switch: boolean; spin: number; flip: number; grabs: [MoveId, number][]; time: number
  /** Popped out of a butter; onto a rail; off a rail, and the way they had turned onto it (plus is left). */
  butter?: boolean; on?: boolean; off?: boolean; came?: number
}
/** ids mark which entries of the trick guide this jump ticks off. */
export interface Landed { name: string; points: number; ids: string[]; /** Times upside down. */ flips?: number; air?: { seconds: number; points: number } }

const TIMES = ['', '', 'Double ', 'Triple ', 'Quad ']

/** The real name of the turning part of a jump, and its id in the guide. */
function turning({ ride, switch: sw, spin, flip, on, off, came = 0 }: Jump): [name: string, id: string] {
  const quarters = Math.abs(Math.round(spin / (Math.PI / 2)))
  const half = Math.floor(quarters / 2)
  const flips = Math.round(flip / (Math.PI * 2))
  const n = Math.min(4, Math.abs(flips))
  const deg = half * 180
  const board = ride === 'board'
  // Left foot in front: turning left opens your chest to the way down, which is frontside. Switch swaps it.
  const side = board && half ? (spin > 0 !== sw ? 'Frontside ' : 'Backside ') : ''
  const lead = sw ? 'Switch ' : ''
  if (!n) {
    if (!half) return ['', '']
    // On and off rails, turns end sideways: three quarters, five quarters.
    if (quarters % 2) {
      const pretzel = off && came && came !== Math.sign(spin)
      return [`${pretzel ? 'Pretzel ' : side}${quarters * 90}${on ? ' on' : pretzel ? '' : ' off'}`, pretzel ? 'pretzel' : on ? 'on270' : 'off270']
    }
    const id = half >= 8 ? 'spin1440' : half >= 6 ? 'spin1080' : half > 4 ? 'spin720' : `spin${deg}`
    // Switch frontside has its own name, after Steve Caballero.
    if (sw && side === 'Frontside ') return [half === 1 ? 'Half cab' : `Cab ${deg}`, id]
    return [`${lead}${side}${deg}`, id]
  }
  const back = flips > 0
  if (n > 1 && back && half) return [`${lead}${side}${TIMES[n]}cork ${deg}`, n > 2 ? 'tcork' : 'dcork']
  if (half < 2) {
    if (!board && back && half && n === 1) return [`${lead}Flair`, 'flair']
    if (side === 'Frontside ' && back && n === 1) return [`${lead}Underflip`, 'under']
    const plain = board ? (back ? 'Wildcat' : 'Tamedog') : back ? 'Backflip' : 'Front flip'
    return [`${lead}${TIMES[n]}${plain}${half ? ` ${deg}` : ''}`, back ? 'back' : 'front']
  }
  if (back && half > 3) return [`${lead}${side}Cork ${deg}`, 'cork']
  return [`${lead}${side}${TIMES[n]}${back ? 'Rodeo' : 'Misty'} ${deg}`, back ? 'rodeo' : 'misty']
}

/** Every half turn and every flip pays more than the one before, so a long hard trick always beats two easy ones. */
const spins = (half: number) => 100 * half + 25 * half * (half - 1)
/** Out of a butter. */
const BUTTER = 120
const rolls = (flips: number) => 300 * flips + 100 * flips * (flips - 1)
/** Air time: free for this long, then points for every second. */
const AIR = { from: 0.9, pays: 200 }
export const airTime = (time: number) => Math.round((Math.max(0, time - AIR.from) * AIR.pays) / 10) * 10

/** What a landed jump is called and what it pays. Null when nothing much happened. */
export function trick(jump: Jump): Landed | null {
  // Three quarters of a turn, onto or off a rail, pays like one and a half halves. A quarter is just how you get on.
  const quarters = Math.abs(Math.round(jump.spin / (Math.PI / 2)))
  const half = quarters < 2 ? 0 : quarters / 2
  const flips = Math.abs(Math.round(jump.flip / (Math.PI * 2)))
  const [turn, id] = turning(jump)
  const { grabs } = jump
  let points = spins(half) + rolls(flips) + (half > 1 && flips ? 200 : 0)
  for (const [move, held] of grabs) points += MOVES[move].points + Math.round(held * 10) * 10
  // One jump, several grabs: each extra one is worth more than the last.
  points += grabs.slice(1).reduce((sum, _, i) => sum + 150 * (i + 1), 0)
  if (jump.switch && points) points += 100
  if (jump.butter) points += BUTTER
  const extra = airTime(jump.time)
  const air = extra ? { seconds: jump.time, points: extra } : undefined
  if (!points) return jump.time > 1.2 ? { name: 'Straight air', points: 50 + extra, ids: [], air } : null
  // Real tricks are said in this order: turn first, then the grabs.
  const words = [jump.butter ? 'Tail butter' : '', turn, grabs.map(([m]) => MOVES[m].name).join(' to ')].filter(Boolean).join(' ')
  const name = words.toLowerCase().replace(/^./, (c) => c.toUpperCase()).replace('dracula', 'Dracula')
  const ids = [...grabs.map(([m]) => m as string), id, id === 'spin1440' ? 'spin1080' : '', id === 'tcork' ? 'dcork' : '', jump.butter ? 'butter' : '', jump.switch ? 'switch' : '', grabs.length > 1 ? 'combo' : ''].filter(Boolean)
  return { name, points: Math.round(points / 10) * 10 + extra, ids, flips, air }
}
