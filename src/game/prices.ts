import { BOARDS } from '../rider/board'
import { OUTFITS } from '../rider/outfits'
import { SHAPES } from '../rider/shapes'
import { HOUSE, RAIL_IDS, RAILS, type Look } from '../rider/wardrobe'
import type { PlaceId } from '../look/places'

/** What a landed trick brings in, for its points. */
export const coinsFor = (points: number) => Math.max(1, Math.round(points / 50))

/** Extra coins for going from a ramp or a rail straight on to the next, and more for every one after that. */
export const linkCoins = (parts: number) => [0, 0, 15, 30, 50, 75][Math.min(5, parts)]

const [LOW, MID, NICE, HIGH, SHOW, RARE, TEAM] = [30, 60, 90, 120, 150, 180, 240]
/** What finding a place brings in, the first time. Gates pay points, never coins: the owner's choice. */
export const FIND_COINS = 20
/** Everything not listed costs MID. Hair, colours and patterns are free, and so is what you start in. */
const PRICES: Record<string, number> = {
  ...of(LOW, 'jacket:jumper vest track hoodie', 'shirt:tee raglan sailor polo thermal tank', 'trousers:baggy slim joggers cargo cargoshorts cycling running sweat boxers', 'head:bobble nightcap beanie', 'eyes:wide glacier retro swim', 'gloves:mittens knitted', 'boots:furry wellies trainers hiking garden', 'pack:hip tall rolltop school', 'extra:bandana collar warmer tie bowtie bib', 'ears:buds wired', 'poles:powder bamboo birch', 'art:plain dawn pines checker hearts tape toast ticket plaid'),
  ...of(NICE, 'jacket:puffer parka varsity holiday', 'shirt:flannel band', 'trousers:pyjamas quilted jorts kit', 'head:pilot santa bear frog', 'eyes:snorkel aviator cateye cinema', 'gloves:oven', 'boots:moon combat', 'pack:bread present logs', 'extra:garland medal camera', 'poles:broom hockey golf', 'ears:headphones', 'art:donut pizza piano leopard zebra sushi maze', 'board:pintail skate', 'skis:twin blades'),
  ...of(HIGH, 'jacket:tails biker', 'shirt:football', 'trousers:cowboy smart', 'head:racer mohawk cone propeller egg', 'eyes:visor heart star brass cucumber shutter', 'gloves:foam', 'boots:bunny cowboy', 'pack:turtle duck teddy', 'extra:cape chain', 'poles:umbrella plunger tooth', 'ears:studio', 'art:rainbow metro invaders postcard', 'board:surf swallow', 'skis:planks'),
  ...of(SHOW, 'jacket:moo dino', 'shirt:tux', 'trousers:tutu leder', 'head:shark dino viking knight unicorn', 'eyes:pixel flame moto masque', 'gloves:claws talons boxing', 'boots:monster flippers duck', 'pack:guitar boombox cactus sled', 'extra:balloon lights ring', 'poles:candy axe icicle', 'ears:cat headset', 'art:shark space koi aurora', 'board:ironing', 'skis:bananas'),
  ...of(RARE, 'jacket:coat', 'trousers:team', 'head:fondue crown astronaut disco', 'eyes:headset goalie', 'ears:donuts', 'boots:rocket', 'pack:wings jetpack', 'poles:wand', 'board:door baguette'),
  // The only thing at this price: the owner's choice.
  ...of(TEAM, 'jacket:team'),
  'place:japan': 5_000, 'place:patagonia': 15_000, 'place:norway': 30_000,
}
function of(price: number, ...lists: string[]) {
  return Object.fromEntries(lists.flatMap((l) => {
    const [kind, ids] = l.split(':')
    return ids.split(' ').map((id) => [`${kind}:${id}`, price])
  }))
}

const FREE = new Set(['place:alps', 'art:gates', 'board:classic', 'skis:classic', ...RAIL_IDS.flatMap((r) => [`${r}:none`, `${r}:${HOUSE[r][0]}`]), ...Object.keys(RAILS.hair.items).map((id) => `hair:${id}`), ...Object.keys(RAILS.beard.items).map((id) => `beard:${id}`)])

/** Whoever costs coins says so themselves (pets.ts), so that a build without them doesn't know a price either. */
export const sell = (key: string, coins: number) => { SOLD[key] = coins }
const SOLD: Record<string, number> = {}

/** A thing for sale is named by its kind and id: jacket:moo, art:shark, board:door, place:japan. */
export const priceOf = (key: string) => (FREE.has(key) ? 0 : (PRICES[key] ?? SOLD[key] ?? MID))
/** The keys of everything in a look. */
export const keysOf = (look: Look) => RAIL_IDS.map((r) => `${r}:${look[r][0]}`)

/** Every key there is, for checking. */
export const everything = () => [
  ...RAIL_IDS.flatMap((r) => Object.keys(RAILS[r].items).map((id) => `${r}:${id}`)),
  ...Object.keys(BOARDS).map((id) => `art:${id}`),
  ...(['board', 'skis'] as const).flatMap((ride) => Object.keys(SHAPES[ride]).map((id) => `${ride}:${id}`)),
  ...(['alps', 'japan', 'patagonia', 'norway'] satisfies PlaceId[]).map((id) => `place:${id}`),
]
/** Wearing nothing at all first (but a skier starts with poles), then what is yours, then the rest from cheap to dear. What costs the same stays in its own order. */
export const shelved = (ids: string[], shelf: string, has: (key: string) => boolean) => {
  const rank = (id: string) => (id === 'none' && shelf !== 'poles' ? -2 : has(`${shelf}:${id}`) ? -1 : priceOf(`${shelf}:${id}`))
  return [...ids].sort((a, b) => rank(a) - rank(b))
}
export const strayPrices = () => Object.keys(PRICES).filter((k) => !everything().includes(k))
export const outfitKeys = (id: string) => [...keysOf(OUTFITS[id].look), `art:${OUTFITS[id].board}`]
