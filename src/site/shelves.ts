import { RAILS, type Garment, type RailId, type Swatches } from '../rider/wardrobe'
import { priceOf, shelved } from '../game/prices'
import { purse } from '../game/purse'
import { many } from './shop'

export type Tab = RailId | 'shorts' | 'shape' | 'art' | 'saved'
/** Four places to dress, each with a few things. */
export const GROUPS: Record<string, Tab[]> = { head: ['head', 'eyes', 'hair', 'beard', 'ears'], body: ['jacket', 'shirt', 'pack', 'extra', 'gloves'], legs: ['trousers', 'shorts', 'boots'], gear: ['shape', 'art', 'poles'], saved: ['saved'] }
/** How far off to stand for each, how high to look, and from which side: a face from the front, clear of whatever is on the back. */
export const CLOSE: Record<string, [far: number, aim: number, around: number]> = { head: [2.6, 1.5, 2.4], body: [3.6, 1.16, 0.55], legs: [3, 0.5, 0.55], gear: [4.9, 0.95, 0.55], saved: [4.9, 0.95, 0.55] }
export const NAMES: Record<string, string> = { head: 'Head', body: 'Body', legs: 'Legs', saved: 'Saved' }
/** What a shelf dresses, if it holds clothes. Shorts are trousers with a shelf of their own. */
export const railOf = (tab: Tab): RailId | null => (tab === 'shorts' ? 'trousers' : tab === 'shape' || tab === 'art' || tab === 'saved' ? null : tab)
/** Whose colours Customize changes there: a beard has those of the hair. */
export const paintOf = (tab: Tab): RailId | null => (tab === 'beard' ? 'hair' : railOf(tab))
/** The clothes on a shelf. */
export const stock = (tab: Tab): Record<string, Garment> => {
  const all = Object.entries(RAILS[railOf(tab)!].items as Record<string, Garment>)
  return Object.fromEntries(railOf(tab) === 'trousers' ? all.filter(([, g]) => !!g.short === (tab === 'shorts')) : all)
}

export const dyes = (label: string, at: number, colours: Swatches, on: string) =>
  `<fieldset><legend>${label}<em>${colours[on].name}</em></legend><div class="dyes">${Object.entries(colours).map(([id, c]) =>
    `<button data-key="dye:${at}:${id}" aria-pressed="${id === on}" aria-label="${c.name}" title="${c.name}" style="--c:${c.hex}"></button>`).join('')}</div></fieldset>`
/** Where a race bib goes. */
const WHERE = { both: 'Both', front: 'Front', back: 'Back' }
export const sides = (on = 'both') =>
  `<fieldset class="sides"><legend>Where</legend><div class="seg">${Object.entries(WHERE).map(([id, name]) => `<button data-key="side:${id}" aria-pressed="${id === on}">${name}</button>`).join('')}</div></fieldset>`
/** A picture of each, and its price if it isn't yours: yours first, then from cheap to dear. The name of the chosen one is under the shelf. */
export const tiles = (kind: string, shelf: string, chosen: string, items: Record<string, { name: string }>) =>
  `<div class="tiles">${(shelf ? shelved(Object.keys(items), shelf, purse.has) : Object.keys(items)).map((id) => [id, items[id]] as const).map(([id, { name }]) => `<button data-key="${kind}:${id}" aria-pressed="${id === chosen}" aria-label="${name}${!shelf || purse.has(`${shelf}:${id}`) ? '' : `, ${many(priceOf(`${shelf}:${id}`))}`}"><img alt="" data-thumb="${id}">${!shelf || purse.has(`${shelf}:${id}`) ? '' : `<em class="purse">${priceOf(`${shelf}:${id}`)}</em>`}</button>`).join('')}</div>`
