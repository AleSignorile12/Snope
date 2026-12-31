import type { Feat } from '../game/feats'
import type { PlaceId } from '../look/places'
import type { Piece, Slot } from '../rider/cloth'
import { DOG_MOVES, type Act, type Around, type Moves } from './acts'
import { cat, CAT_DYES } from './cat'
import { CAT_MOVES, CAT_STAND } from './catActs'
import { dog, DOG_DYES, type Joint } from './dog'
import { GUANACO_MOVES, GUANACO_STAND, REINDEER_MOVES, REINDEER_STAND } from './hoofActs'
import { STAND, type Frame, type Stand } from './joints'
import { guanaco, GUANACO_DYES, GUANACO_FRAME, macaque, MACAQUE_DYES, MACAQUE_FRAME, marmot, MARMOT_DYES, MARMOT_FRAME, reindeer, REINDEER_DYES, REINDEER_FRAME } from './localBodies'
import { NEWCOMERS } from './newcomers'
import { shepherd, SHEPHERD_DYES } from './shepherd'
import { SHEPHERD_MOVES, SHEPHERD_STAND } from './shepherdActs'
import { MACAQUE_MOVES, MACAQUE_STAND, MARMOT_MOVES, MARMOT_STAND } from './uprightActs'

/** Somebody who may come along: their body, their colours, how they stand, their own ways of doing everything, and what is said about them. */
export interface Pet {
  name: string; build: () => Record<Joint, Piece>; dyes: Partial<Record<Slot, string>>; stands: Stand; moves: Moves
  /** Chicco is 1. */
  size: number
  /** Where the joints grow, for whoever isn't built like Chicco. */
  frame?: Frame
  /** Comes with this mountain. They don't turn up and ask: you pick them. */
  lives?: PlaceId
  /** Can't come yet, and never asks: it has to be in the purse as pet:its-name first. */
  hides?: true
  /** Comes out of the snow for this many coins. */
  coins?: number
  /** Comes out of the snow once you have done this often enough, over all rides. */
  wants?: { feat: Feat; many: number }
  /** Who it is, what it's like, and how it rides. */
  about: [what: string, habit: string, down: string]
  /** Under the question; after a yes; after a no; and sent home. */
  asks?: string; join: string[]; alone?: string[]; home: string[]
}
export type PetId = 'chicco' | 'oscar' | 'aki' | 'tappo' | 'sento' | 'viento' | 'brunost' | keyof typeof NEWCOMERS

// The owner's own animals. All of them are real.
const CHICCO: Pet = {
  name: 'Chicco', build: dog, dyes: DOG_DYES, stands: STAND, moves: DOG_MOVES, size: 1,
  about: ['A small black and white dog in a green harness. He’s real.', 'One ear listens to you. The other one has the day off.', 'Stands on his own board, tongue out. Nobody taught him.'],
  asks: 'He brings his own board.',
  join: ['He was coming anyway.', 'He picks his own jumps. Don’t argue.', 'Don’t wait for him. He won’t wait for you.', 'He has already forgotten there was a question.'],
  alone: ['He’s fine. He has a whole mountain.', 'Another time, then.', 'He took it well. He found a stick.'],
  home: ['He knows the way.', 'Off he goes. Dinner is at six.', 'He’ll be back when he feels like it.'],
}
const OSCAR: Pet = {
  name: 'Oscar', build: cat, dyes: CAT_DYES, stands: CAT_STAND, moves: CAT_MOVES, size: 1,
  about: ['A large ginger and white cat. Also real.', 'Blinks slowly once. That was the compliment.', 'Folds himself up on his own board and lets it do the work.'],
  asks: 'He isn’t asking. He’s just standing there.',
  join: ['He was going that way anyway.', 'You may ride with him.', 'He allows it.', 'Don’t look too happy. He’ll leave.'],
  alone: ['He never asked. You imagined it.', 'He was only passing.', 'He’ll remember this.'],
  home: ['He was about to leave anyway.', 'The good chair is free again. Not for long.', 'He goes. It was his idea.'],
}
const AKI: Pet = {
  name: 'Aki', build: shepherd, dyes: SHEPHERD_DYES, stands: SHEPHERD_STAND, moves: SHEPHERD_MOVES, size: 1.22,
  about: ['A German shepherd with two very large ears. Real as well.', 'Counts everybody, all day. Then she sleeps with all four paws in the air.', 'Rides at your side and looks round to see if you’re still there. She worries.'],
  asks: 'She has already checked the slope. Twice.',
  join: ['She counts you. One.', 'You’re being looked after now.', 'She has seen how you ride. She’s coming anyway.', 'Stay together, please.'],
  alone: ['She’ll watch from over there.', 'Fine. Text when you get home.', 'She sits down and waits for someone sensible.'],
  home: ['Her shift is over.', 'Straight to bed. All four paws up.', 'Off she goes. She looks back twice.'],
}

// And one from every mountain.
const TAPPO: Pet = {
  name: 'Tappo', build: marmot, dyes: MARMOT_DYES, stands: MARMOT_STAND, moves: MARMOT_MOVES, frame: MARMOT_FRAME, size: 1, lives: 'alps',
  about: ['A marmot from the Alps, shaped like a cork.', 'Sleeps half the year. Is offended by the other half.', 'Stands guard on its own board. You stop, it’s asleep.'],
  join: ['He’s on guard. Wake him if anything happens.', 'He was up anyway. That’s what he says.', 'If he whistles, look up.'],
  home: ['Back in the hole until spring.', 'He was asleep already. Nobody tell him.', 'He goes. The hat stays on.'],
}
const SENTO: Pet = {
  name: 'Sento', build: macaque, dyes: MACAQUE_DYES, stands: MACAQUE_STAND, moves: MACAQUE_MOVES, frame: MACAQUE_FRAME, size: 1, lives: 'japan',
  about: ['A snow monkey from Japan, straight from the hot spring.', 'The towel stays on. Nothing is urgent.', 'Sideways, arms loose, like someone who has done this for years.'],
  join: ['No hurry. The towel comes too.', 'You smell a little of hot spring now.', 'Breathe in. Breathe out. Go.'],
  home: ['The water is still warm.', 'Off for a bath. The usual.', 'He bows. The towel doesn’t move.'],
}
const VIENTO: Pet = {
  name: 'Viento', build: guanaco, dyes: GUANACO_DYES, stands: GUANACO_STAND, moves: GUANACO_MOVES, frame: GUANACO_FRAME, size: 1, lives: 'patagonia',
  about: ['A baby guanaco from Patagonia. Mostly neck.', 'Wears your hat. It used to be your hat.', 'You lean left, the neck leans right. It works out.'],
  join: ['The hat comes too. Don’t ask for it back.', 'He sees over you. Get used to it.', 'Lean left. He’ll do the rest.'],
  home: ['He leaves. So does your hat.', 'You can see him going for a long time.', 'Home, with the wind behind him.'],
}
const BRUNOST: Pet = {
  name: 'Brunost', build: reindeer, dyes: REINDEER_DYES, stands: REINDEER_STAND, moves: REINDEER_MOVES, frame: REINDEER_FRAME, size: 1, lives: 'norway',
  about: ['A reindeer calf from Norway, the colour of the cheese.', 'Its knees click when it walks. It thinks it is very quiet.', 'Four legs, four opinions. They agree in the air.'],
  join: ['Three legs said yes.', 'Click, click, click. That’s him being quiet.', 'You’ll hear him before you see him.'],
  home: ['He sneaks off. Everybody hears it.', 'All four legs agree: home.', 'Click, click, click. Gone.'],
}

/** This build has all of them. Only Chicco is on the website; the others are for the app (owner, 2026-12-27), and a normal build leaves them out completely,
    name and all. `vite build --mode app` has everybody, and so has the dev server, for the lab. */
export const PETS = (import.meta.env.DEV || import.meta.env.MODE === 'app' ? { chicco: CHICCO, oscar: OSCAR, aki: AKI, tappo: TAPPO, sento: SENTO, viento: VIENTO, brunost: BRUNOST, ...NEWCOMERS } : { chicco: CHICCO }) as Record<PetId, Pet>
export const PET_IDS = Object.keys(PETS) as PetId[]
export const isPet = (v: unknown): v is PetId => PET_IDS.includes(v as PetId)
/** The game with everybody in it. The dev server plays the website, unless its address says /?app, or somebody's name: then they come first. */
const asked = import.meta.env.DEV ? new URLSearchParams(location.search) : null
export const APP = import.meta.env.MODE === 'app' || (!!asked && (asked.has('app') || PET_IDS.some((id) => id !== 'chicco' && asked.has(id))))
/** Who turns up by themselves and asks. */
export const OUT: PetId[] = APP ? PET_IDS.filter((id) => !PETS[id].lives && !PETS[id].hides) : ['chicco']
export const FIRST = asked ? OUT.find((id) => asked.has(id)) : undefined
/** Asked for in the address as &who=oscar. */
export const petOf = (params: URLSearchParams): PetId => { const p = params.get('who'); return isPet(p) ? p : 'chicco' }

/** The same words for the drawings. */
export const told = (id: PetId) => { const { name, about: [what, habit, down] } = PETS[id]; return { name, what, habit, down } }

/** How one of them stands this long into an act. */
export function stand(act: Act, k: number, around: Partial<Around> = {}, who: PetId = 'chicco'): Stand {
  const { stands, moves } = PETS[who]
  const s = { ...stands }
  moves[act](s, k, { t: k, speed: 0, carve: 0, you: -0.9, look: { x: 0, y: 0 }, stride: k * 3.4, board: 0, ...around })
  return s
}
