import { SLOTS, type Dyes, type Slot, type Weave } from './cloth'
import { HOUSE, type Look, type Pick3, type RailId } from './wardrobe'

/** One thing by itself: something to wear, or the board or skis. */
export type Solo = RailId | 'gear'

/** Where to stand to see it best: how far round, and how far up for each metre away. */
export const ANGLES: Record<Solo, [around: number, high: number]> = {
  jacket: [2.6, 0.12], shirt: [2.6, 0.12], trousers: [2.2, 0.12], head: [2.5, 0.22], eyes: [2.75, 0.05], hair: [0.7, 0.2], beard: [2.6, 0], ears: [1.9, 0.1],
  gloves: [2.3, 0.5], poles: [1, 0.4], boots: [1.75, 0.3], pack: [0.5, 0.2], extra: [0.5, 0.25], gear: [0.5, 1.5],
}

/** A jacket whose tail and spikes say more than its front. */
export const TAIL_VIEW = 1.15

/** Every haircut from the side that tells it apart. The rest are seen from behind. */
const [FACE, HALF, PROFILE] = [2.5, 2.95, 1.75]
export const HAIR_VIEW: Record<string, number> = {
  fringe: FACE, quiff: FACE, edgar: FACE, twoblock: FACE, blowout: FACE, perm: FACE, twists: FACE, wolf: HALF, cornrows: 1.5, flow: 1.2, layers: HALF, tucked: 1.9, sweep: HALF, shag: HALF, halfup: 1.2, pixie: FACE, short: FACE, bob: FACE, bun: FACE, undercut: FACE, pigtails: FACE, crop: FACE, sidepart: FACE, surfer: FACE, slick: 2, flattop: FACE, curlytop: FACE,
  mop: HALF, curtains: HALF, curls: HALF, afro: HALF, wavy: HALF, mullet: PROFILE, mohican: PROFILE, manbun: 1.5, topknot: FACE, spikes: FACE, dreads: FACE, buzz: FACE, bald: FACE, sidebraid: HALF,
}

/** Extras worn on the chest. */
const CHEST = ['tie', 'bowtie', 'medal', 'chain', 'camera', 'bib', 'sash', 'ring', 'garland']
/** Whether this is best seen from the front. */
export const faces = (id: Solo, item: string) => id === 'jacket' || id === 'shirt' || (id === 'extra' && CHEST.includes(item))

const DUMMY = '#b4d3e0'
/** Parts of an item that have a colour of their own, like a buckle or a frog's eye. */
const OWN: Slot[] = ['metal', 'white', 'dark']

/** Everything that isn't the thing itself turns the pale colour of a shop dummy. */
export function ghost([dyes, weaves]: [Dyes, Partial<Record<Slot, Weave>>], only: Solo | null): [Dyes, Partial<Record<Slot, Weave>>] {
  if (!only || only === 'gear') return [dyes, weaves]
  const mine = (s: Slot) => s === only || s === `${only}2` || s === `${only}3` || (only === 'jacket' && s === 'badge') || (only === 'trousers' && s === 'legFlag') || OWN.includes(s) || ((only === 'hair' || only === 'beard') && (s === 'skin' || s === 'hair' || s.startsWith('fade')))
  return [
    Object.fromEntries(SLOTS.map((s) => [s, mine(s) ? dyes[s] : DUMMY])) as Dyes,
    Object.fromEntries(Object.entries(weaves).filter(([s]) => mine(s as Slot))),
  ]
}

/** The plain outfit with one thing in it, and without whatever would hide it. */
export function bare(id: RailId, pick: Pick3): Look {
  const look: Look = { ...HOUSE, extra: ['none', 'gold', 'cream'], pack: ['none', 'teal', 'cream'] }
  // Its colour comes with the pick; next to it, as little hair as possible.
  if (id === 'beard') look.hair = ['buzz', pick[1], pick[2]]
  if (['eyes', 'hair', 'ears', 'beard'].includes(id) || pick[0] === 'warmer') look.head = ['none', 'cream', 'red']
  // Small glasses leave the ears and the cheeks in the picture.
  if (id === 'shirt') look.jacket = ['none', 'red', 'ink']
  if (id === 'ears' || id === 'hair' || id === 'beard' || pick[0] === 'warmer') look.eyes = ['glacier', 'red', 'orange']
  return { ...look, [id]: pick }
}
