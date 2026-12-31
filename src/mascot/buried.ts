import { feats, type Feat } from '../game/feats'
import { purse } from '../game/purse'
import { yours } from '../game/yours'
import type { PlaceId } from '../look/places'
import type { CreatureId } from './creatures'
import { Critter } from './critter'
import type { Hidden } from './gathering'
import { many, short } from '../site/shop'
import { PET_IDS, PETS, type PetId } from './pets'

/** What sticks out of the snow, what is said about it, and how far down it stands. App only: these names never reach the website. */
interface Clue { deep: number; back?: number; sees: string; says: string }
const CLUES = {
  tappo: { deep: 0.36, sees: 'A green hat', says: 'Somebody is asleep in there. Make it down the Alps once and it wakes up.' },
  sento: { deep: 0.33, sees: 'A folded towel', says: 'Somebody in there is having a bath. Open Japan and it comes out. No hurry.' },
  viento: { deep: 0.5, back: 0.2, sees: 'A bobble hat', says: 'It used to be yours. Open Patagonia and you’ll see who has it now.' },
  brunost: { deep: 0.4, back: 0.27, sees: 'Antlers. Two of them.', says: 'Somebody thinks you can’t see it. Open Norway and it comes out.' },
  vongola: { deep: 0.27, sees: 'Two small ears', says: 'Somebody is in there with a clam. It doesn’t want to share it yet.' },
  budino: { deep: 0.13, sees: 'Another bobble hat', says: 'It’s there so nobody steps on whoever is under it. Please don’t.' },
  granita: { deep: 0.36, sees: 'A drink with a straw', says: 'It’s eight below zero and somebody ordered it with ice.' },
  espresso: { deep: -0.02, sees: 'Something knitted', says: 'Somebody is on the way out. It started on Tuesday.' },
  cannoli: { deep: 0.13, sees: 'The top of a head', says: 'Somebody heard you long before you came. It’s hoping you’ll walk past.' },
  contessa: { deep: 0.36, sees: 'A red comb', says: 'Somebody is waiting for the terrace to open.' },
  pesto: { deep: 0.2, sees: 'Two eyes', says: 'Somebody was told there would be sun. It’s staying in there until there is.' },
  nonno: { deep: 0.24, sees: 'A row of spikes', says: 'Somebody has been in there for sixty-six million years. Another week won’t hurt.' },
} satisfies Partial<Record<CreatureId, Clue>>

export interface Buried extends Hidden { sees: string; says: string; place?: PlaceId }

/** Everybody you don't have yet, up to the ears in snow. */
export const buried = (have: PetId[]): Buried[] => (Object.keys(CLUES) as (keyof typeof CLUES)[]).filter((id) => !have.includes(id as PetId)).map((id) => {
  const lives = PETS[id as PetId]?.lives
  return { id, root: new Critter(id, 'stand').root, ...CLUES[id], place: lives === 'alps' ? undefined : lives }
})

/** How far you are, in words. */
const n = (x: number) => x.toLocaleString('en-US')
const SO_FAR: Record<Feat, (done: number, many: number) => string> = {
  flips: (d, m) => `${n(d)} of ${n(m)} flips landed. A double counts as two.`,
  combos: (d, m) => `${n(d)} of ${n(m)} combos. Land another trick within seven seconds.`,
  coins: (d, m) => `${n(d)} of ${n(m)} coins earned. What you spend still counts.`,
  races: (_, m) => `Comes out when you’ve won ${m} races. There are no races yet.`,
}
const DONE: Record<Feat, string> = { flips: 'flips landed', combos: 'combos landed', coins: 'coins earned', races: 'races won' }
const ready = (id: PetId) => { const w = PETS[id]?.wants; return !!w && feats.of(w.feat) >= w.many }

/** What the card of a heap says when coins or a challenge bring somebody out, and how to get them out. No label: nothing to press yet. Null: neither helps here. */
export function offer(id: string) {
  const pet = PETS[id as PetId]
  if (pet?.wants) {
    const { feat, many: goal } = pet.wants
    if (!ready(id as PetId)) return { how: SO_FAR[feat](feats.of(feat), goal), enough: false }
    return { how: `${n(goal)} ${DONE[feat]}. It’s ready to come out.`, label: 'Dig it out', enough: true, buy: () => (purse.give([`pet:${id}`]), true) }
  }
  const cost = pet?.coins
  if (!cost) return null
  const enough = purse.coins >= cost
  return { how: `Comes out for ${many(cost)}. ${short(cost)}${enough ? '' : ' Land tricks to earn more.'}`, label: `Dig it out for ${n(cost)}`, enough, buy: () => purse.buy([`pet:${id}`]) }
}

/** Who is in there, as far as you can tell from outside. */
const HINTS: Partial<Record<PetId, string>> = {
  vongola: 'Somebody with a clam', budino: 'Somebody in a bobble hat', granita: 'Somebody with a drink', contessa: 'Somebody with a red comb',
  cannoli: 'Somebody very shy', pesto: 'Somebody with two big eyes', nonno: 'Somebody with spikes', espresso: 'Somebody in knitwear',
}
/** Who the card in the village tells you about. First whoever is done waiting for a challenge, every time until you dig them out, because that costs nothing.
    Otherwise the dearest one you can pay for since this ride and couldn't before it, so that is said once. lead: left out where there is little room. */
export function due(won: number) {
  const have = yours()
  const rest = PET_IDS.filter((p) => !have.includes(p))
  const done = rest.find(ready)
  if (done) {
    const { feat, many: goal } = PETS[done].wants!
    return { id: done, lead: `${n(goal)} ${DONE[feat]}.`, line: `${HINTS[done]} is ready to come out.`, label: 'Dig it out' }
  }
  const id = rest.filter((p) => { const c = PETS[p].coins; return c && c <= purse.coins && c > purse.coins - won }).sort((a, b) => PETS[b].coins! - PETS[a].coins!)[0]
  if (!id) return null
  const cost = n(PETS[id].coins!)
  return { id, lead: `You have ${many(purse.coins)} now.`, line: `${HINTS[id]} comes out for ${cost}.`, label: `A pet for ${cost}` }
}
export type Due = NonNullable<ReturnType<typeof due>>
