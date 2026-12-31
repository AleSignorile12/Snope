import type { Ride } from '../rider/board'
import { moves, type Move, type Way } from '../rider/moves'
import type { Act } from '../rider/preview'

export type Key = Exclude<Way, ''> | 'grab' | 'style' | 'then' | 'hold' | 'jump'
export interface Entry { id: string; name: string; keys: Key[]; how: string; act: Act }
export interface Part { title: string; note: string; entries: Entry[] }

const e = (id: string, name: string, keys: Key[], how: string, act: Act): Entry => ({ id, name, keys, how, act })

const onRail = (turns: [number, number, number], press = 0): Act => ({ line: 'rail', turns, press })

/** On rails, boxes and logs, and turning on the snow. */
function railPart(ride: Ride): Part {
  const board = ride === 'board'
  const [nose, tail] = board ? ['Nosepress', 'Tailpress'] : ['Nose press', 'Tail press']
  return { title: 'Rails and butters', note: 'Patagonia and Norway have the rails. Left and right turn you, up and down lean on one end.', entries: [
    e('fifty', board ? '50-50' : 'Straight grind', [], 'Ride up the little snow ramp and stay straight.', onRail([0, 0, 0])),
    e('slide', board ? 'Boardslide' : 'Rail slide', ['left'], 'Turn sideways on the rail and slide across it.', onRail([0, 0.5, -0.5])),
    e('nosepress', nose, ['up'], board ? 'Lean on the nose and lift the tail.' : 'Lean on the tips and lift the tails.', onRail([0, 0, 0], 1)),
    e('tailpress', tail, ['down'], board ? 'Lean on the tail and lift the nose.' : 'Lean on the tails and lift the tips.', onRail([0, 0, 0], -1)),
    e('noseslide', board ? 'Noseslide' : 'Nose slide', ['left', 'then', 'up'], 'Sideways, with only the front end on the rail.', onRail([0, 0.5, -0.5], 1)),
    e('tailslide', board ? 'Tailslide' : 'Tail slide', ['left', 'then', 'down'], 'Sideways, with only the back end on the rail.', onRail([0, 0.5, -0.5], -1)),
    e('switchup', 'Switch-up', ['left', 'then', 'right', 'then', 'right'], 'Sideways one way, then the other, without getting off.', onRail([0.5, -1, 0.5])),
    e('on270', '270 on', ['left'], 'Three quarters of a turn in the air, and onto the rail sideways.', onRail([1.5, 0, 0.5])),
    e('off270', '270 off', ['left', 'then', 'left'], 'Leave the rail sideways and keep turning, three quarters of the way.', onRail([0.5, 0, 1.5])),
    e('pretzel', 'Pretzel 270', ['left', 'then', 'right'], 'Turn onto the rail one way, jump off and spin back the other.', onRail([1.5, 0, -1.5])),
    e('butter', 'Tail butter', ['jump', 'then', 'down', 'left'], 'On the snow: crouch, lean back on the tail and spin. Let go of the crouch and jump right out of it.', { butter: 1, half: 1 }),
  ] }
}

/** Ramps and rails in one go. */
function linePart(ride: Ride): Part {
  const turn = ride === 'board' ? 0.5 : 0
  return { title: 'Lines', note: 'Ramps and rails in one go. Every link pays more points and coins than the last.', entries: [
    e('ramprail', 'Ramp to rail', [], 'Look for a rail a little to one side behind a jump, and land on it.', { line: 'ramprail', turns: [0, turn, -turn] }),
    e('railrail', 'Rail to rail', [], 'Off one rail and onto the next. A moment on the snow in between is fine.', { line: 'railrail', turns: [0, 0, 0] }),
    e('railramp', 'Rail to ramp', [], 'Some rails end just before a jump. Ride off the end and straight up it.', { line: 'railramp', turns: [0, turn, -turn], half: 2 }),
    e('line', 'Three or more', [], 'Ramp, rail, ramp, rail. Go on until something goes wrong.', { line: 'line', turns: [0, turn, -turn], half: 2 }),
  ] }
}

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
      e('spin720', '720', ['right'], 'Two turns. Big jumps only.', { half: -4 }),
      e('spin1080', '1080', ['right'], 'Three turns. Keep holding: the longer you stay tucked in, the faster you go round.', { half: -6 }),
      e('spin1440', '1440 and up', ['left'], 'Four turns, from the biggest jump on the mountain. People win medals with these.', { half: 8 }),
      board
        ? e('switch', 'Cab', ['left', 'then', 'right'], 'Land a 180, then jump while still riding switch. Frontside from there is a cab.', { half: -2, switch: true })
        : e('switch', 'Switch 360', ['left', 'then', 'right'], 'Land a 180, then jump while still riding backwards.', { half: -2, switch: true }),
    ] },
    { title: 'Flips', note: 'Hold it for one turn over, then let go.', entries: [
      e('back', board ? 'Wildcat' : 'Backflip', ['down'], board ? 'A backflip straight over the tail.' : 'Lean back and look for the snow.', { flip: 1 }),
      e('front', board ? 'Tamedog' : 'Front flip', ['up'], board ? 'A front flip straight over the nose.' : 'Over the tips and round again.', { flip: -1 }),
      ...(board ? [e('under', 'Underflip', ['down', 'left'], 'A backflip with half a turn, frontside. You land switch.', { flip: 1, half: 1 })] : [e('flair', 'Flair', ['down', 'left'], 'A backflip with half a turn, landing switch.', { flip: 1, half: 1 })]),
      e('rodeo', 'Rodeo', ['down', 'left'], 'A backflip with a full spin in it, or one and a half.', { flip: 1, half: 3 }),
      e('misty', 'Misty', ['up', 'right'], 'A front flip with a full spin or more in it.', { flip: -1, half: -3 }),
      e('cork', 'Cork', ['down', 'right'], 'Upside down only once, but two spins or more. Keep turning after the flip.', { flip: 1, half: -4 }),
      e('dcork', 'Double cork', ['down', 'right'], 'Upside down twice, spinning all the while. Good luck.', { flip: 2, half: -4 }),
      e('tcork', 'Triple cork', ['down', 'left'], 'Three times over. The big air one. Needs a huge jump and a calm face.', { flip: 3, half: 8 }),
    ] },
    { title: 'Grabs', note: 'Pick one with an arrow. Hold it longer for more points.', entries: hands('grab') },
    { title: 'Style', note: 'Press again in the air. Let go in time to land.', entries: hands('style') },
    railPart(ride),
    linePart(ride),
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
    if (ids.some((id) => ['back', 'front', 'rodeo', 'misty', 'flair', 'dcork', 'cork', 'tcork', 'under'].includes(id)) && ids.some((id) => moves.some(([m]) => m === id))) all.push(`${ride} combo2`)
    const fresh = all.filter((id) => !known.has(id))
    fresh.forEach((id) => known.add(id))
    if (fresh.length) try { localStorage.setItem(KEY, JSON.stringify([...known])) } catch { /* private window */ }
    return fresh.length > 0
  },
}
