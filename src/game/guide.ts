import type { Ride } from '../rider/board'
import { moves, type Move, type Way } from '../rider/moves'
import type { Act } from '../rider/preview'

export type Key = Exclude<Way, ''> | 'grab' | 'style' | 'then' | 'hold'
export interface Entry { id: string; name: string; keys: Key[]; how: string; act: Act }
export interface Part { title: string; note: string; entries: Entry[] }

const e = (id: string, name: string, keys: Key[], how: string, act: Act): Entry => ({ id, name, keys, how, act })

/** Every trick the game knows by name, in the order you'd learn them. */
export function guide(ride: Ride): Part[] {
  const board = ride === 'board'
  const grab = board ? 'indy' : 'safety'
  const hands = (key: Move['key']) => moves.filter(([, m]) => m.ride === ride && m.key === key).map(([id, m]) => {
    const from = m.tweak ? moves.find(([, o]) => (o as Move).held === id)![0] : id
    const keys: Key[] = [key, ...(m.way ? [m.way] : []), ...(m.tweak ? ['hold' as const] : [])]
    return e(id, m.name, keys, m.how, { moves: [from], tweak: !!m.tweak })
  })
  return [
    { title: 'Spins', note: board ? 'Left opens your chest to the way down: frontside. Right is backside.' : 'Let go before you land and you’ll straighten out.', entries: [
      e('spin180', '180', ['left'], 'Half a turn. You land riding backwards, which is called switch.', { half: 1 }),
      e('spin360', '360', ['left'], 'All the way round. A big jump gives you time.', { half: 2 }),
      e('spin540', '540', ['right'], 'One and a half turns, landing switch.', { half: -3 }),
      e('spin720', '720 and up', ['right'], 'Two turns or more. Take the biggest jump you can find.', { half: -4 }),
      board
        ? e('switch', 'Cab', ['left', 'then', 'right'], 'Land a 180, then jump while still riding switch. Frontside from there is a cab.', { half: -2, switch: true })
        : e('switch', 'Switch 360', ['left', 'then', 'right'], 'Land a 180, then jump while still riding backwards.', { half: -2, switch: true }),
    ] },
    { title: 'Flips', note: 'Hold it for one turn over, then let go.', entries: [
      e('back', board ? 'Wildcat' : 'Backflip', ['down'], board ? 'A backflip straight over the tail.' : 'Lean back and look for the snow.', { flip: 1 }),
      e('front', board ? 'Tamedog' : 'Front flip', ['up'], board ? 'A front flip straight over the nose.' : 'Over the tips and round again.', { flip: -1 }),
      ...(board ? [] : [e('flair', 'Flair', ['down', 'left'], 'A backflip with half a turn, landing switch.', { flip: 1, half: 1 })]),
      e('rodeo', 'Rodeo', ['down', 'left'], 'A backflip with a full spin or more in it.', { flip: 1, half: 3 }),
      e('misty', 'Misty', ['up', 'right'], 'A front flip with a full spin or more in it.', { flip: -1, half: -3 }),
      e('dcork', 'Double cork', ['down', 'right'], 'Upside down twice, spinning all the while. Good luck.', { flip: 2, half: -4 }),
    ] },
    { title: 'Grabs', note: 'Pick one with an arrow. Hold it longer for more points.', entries: hands('grab') },
    { title: 'Style', note: 'Press again in the air. Let go in time to land.', entries: hands('style') },
    { title: 'Combos', note: 'Land another trick within seven seconds and it pays double, then three and four times.', entries: [
      e('combo', board ? 'Backside 360 indy to nose grab' : '360 safety to tail grab', ['right', 'then', 'grab', 'then', board ? 'up' : 'down'], 'Start the spin, let go, then grab. The spin keeps going. Press another arrow to change grab.', { half: -2, moves: board ? ['indy', 'nose'] : ['safety', 'tail2'] }),
      e('combo2', board ? 'Wildcat indy' : 'Backflip safety', ['down', 'then', 'grab'], 'Start the flip, let go, then grab until you’re nearly round.', { flip: 1, moves: [grab] }),
    ] },
  ]
}

const KEY = 'snope-landed'
const read = (): string[] => { try { const a = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(a) ? a : [] } catch { return [] } }
const known = new Set(read())
/** Which entries have been landed. Spins and flips count for each ride apart. */
export const landed = {
  has: (ride: Ride, id: string) => known.has(`${ride} ${id}`),
  /** Returns true if any of them is new. */
  add(ride: Ride, ids: string[]) {
    const all = ids.map((id) => `${ride} ${id}`)
    if (ids.some((id) => ['back', 'front', 'rodeo', 'misty', 'flair', 'dcork'].includes(id)) && ids.some((id) => moves.some(([m]) => m === id))) all.push(`${ride} combo2`)
    const fresh = all.filter((id) => !known.has(id))
    fresh.forEach((id) => known.add(id))
    if (fresh.length) try { localStorage.setItem(KEY, JSON.stringify([...known])) } catch { /* private window */ }
    return fresh.length > 0
  },
}
