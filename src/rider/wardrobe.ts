import { DYES, HAIR, SKIN } from './dyes'

/** One thing to wear. two: it has a second colour. */
export interface Garment { name: string; note: string; two?: string; /** The colours it arrives in. Without them it takes the ones you had. */ comes?: [main: string, second: string] }
interface Rail { name: string; patterned?: true; items: Record<string, Garment>; main: Swatches; second: Swatches }
export type Swatches = Record<string, { name: string; hex: string }>

const dyed = (name: string, items: Record<string, Garment>): Rail => ({ name, items, main: DYES, second: DYES })
/** The same, for things big enough to carry a pattern. */
const patterned = (name: string, items: Record<string, Garment>): Rail => ({ ...dyed(name, items), patterned: true })
/** Patterns drawn in the second colour. Own is whatever the item was made with. */
export const PATTERNS = { own: 'As made', plain: 'Plain', stripes: 'Stripes', zigzag: 'Zigzag', dots: 'Dots', patches: 'Cow', halves: 'Half and half', stars: 'Stars', flowers: 'Flowers' } as const
export type PatternId = keyof typeof PATTERNS
const NOTHING: Garment = { name: 'Nothing', note: 'Travelling light.' }

/** Everything there is to wear. The shapes are in tailor/, under the same names. */
export const RAILS = {
  jacket: patterned('Jacket', {
    shell: { name: 'Shell', note: 'Light, with a waist.', two: 'Hem' },
    puffer: { name: 'Puffer', note: 'A duvet with sleeves.', two: 'Shoulders' },
    parka: { name: 'Parka', note: 'Long, with a furry hood.', two: 'Fur' },
    jumper: { name: 'Jumper', note: 'Somebody’s aunt made it.', two: 'Stripes' },
    vest: { name: 'Body warmer', note: 'Arms not included.', two: 'Sleeves' },
    tails: { name: 'Tailcoat', note: 'Dinner is at the bottom.', two: 'Collar' },
    holiday: { name: 'Holiday shirt', note: 'Wrong mountain. Right attitude.', two: 'Flowers' },
    moo: { name: 'Cow suit', note: 'The other cows know.', two: 'Patches' },
  }),
  trousers: patterned('Trousers', {
    straight: { name: 'Straight', note: 'They go with everything.' },
    baggy: { name: 'Baggy', note: 'Room for a second pair.', two: 'Side stripe' },
    slim: { name: 'Slim', note: 'Fast, even standing still.', two: 'Knee pads' },
    bib: { name: 'Bib', note: 'Braces keep the snow out.', two: 'Braces' },
    shorts: { name: 'Shorts', note: 'It’s only minus ten.', two: 'Long johns' },
    flares: { name: 'Flares', note: 'Extra drag, extra style.', two: 'Hems' },
    pyjamas: { name: 'Pyjamas', note: 'Straight from bed.', two: 'Stripes' },
    tutu: { name: 'Tutu', note: 'For the pirouettes.', two: 'Net' },
  }),
  head: patterned('Hat', {
    helmet: { name: 'Helmet', note: 'The sensible one.', two: 'Rim' },
    racer: { name: 'Full-face', note: 'Nobody will know it was you.', two: 'Stripe' },
    mohawk: { name: 'Mohawk', note: 'Foam, but it means it.', two: 'Spikes' },
    shark: { name: 'Shark', note: 'Swims in powder.', two: 'Rim' },
    bobble: { name: 'Bobble hat', note: 'The bobble is half the weight.', two: 'Bobble' },
    santa: { name: 'Santa hat', note: 'One night of work a year.', two: 'Fur', comes: ['red', 'cream'] },
    trapper: { name: 'Trapper', note: 'Warm ears, bad hearing.', two: 'Fur' },
    nightcap: { name: 'Nightcap', note: 'For the first lift.', two: 'Stripes' },
    bear: { name: 'Bear', note: 'Should be asleep by now.', two: 'Ears' },
    frog: { name: 'Frog', note: 'Always looks surprised.', two: 'Edge' },
    propeller: { name: 'Propeller cap', note: 'Turns faster when you do.', two: 'Propeller' },
    cowboy: { name: 'Cowboy hat', note: 'How it stays on is a secret.', two: 'Band' },
    cone: { name: 'Traffic cone', note: 'Borrowed. Will bring back.', two: 'Bands' },
    fondue: { name: 'Fondue pot', note: 'Somebody finished it.', two: 'Cheese' },
    crown: { name: 'Crown', note: 'King of the bunny slope.', two: 'Velvet' },
    none: { name: 'No hat', note: 'Hair in the wind.' },
  }),
  eyes: dyed('Goggles', {
    goggles: { name: 'Goggles', note: 'Snow stays outside.', two: 'Lens' },
    wide: { name: 'Big goggles', note: 'You can see behind you. Nearly.', two: 'Lens' },
    glacier: { name: 'Glacier glasses', note: 'Round, like it’s 1950.', two: 'Lens' },
    shield: { name: 'Speed glasses', note: 'Two seconds faster. In theory.', two: 'Lens' },
    pixel: { name: 'Pixel shades', note: 'Eight bits of attitude.', two: 'Shine', comes: ['ink', 'cream'] },
    visor: { name: 'Night visor', note: 'It sees you first.', two: 'Light', comes: ['red', 'sky'] },
    snorkel: { name: 'Mask and snorkel', note: 'For very deep snow.', two: 'Pipe' },
  }),
  gloves: dyed('Gloves', {
    gloves: { name: 'Gloves', note: 'Five fingers, all present.' },
    mittens: { name: 'Mittens', note: 'Warm and useless.', two: 'Cuff' },
    gauntlets: { name: 'Gauntlets', note: 'Snow never gets up the sleeve.', two: 'Cuff' },
    knitted: { name: 'Knitted', note: 'Wet by lunch.', two: 'Cuff' },
    boxing: { name: 'Boxing gloves', note: 'The mountain started it.', two: 'Cuff' },
    claws: { name: 'Lobster claws', note: 'Good for grabs. Only grabs.', two: 'Cuff' },
    foam: { name: 'Foam hands', note: 'Cheers for itself.', two: 'Palm' },
    oven: { name: 'Oven gloves', note: 'Hot hands guaranteed.', two: 'Dots' },
  }),
  boots: dyed('Boots', {
    classic: { name: 'Classic', note: 'Laced, mostly.', two: 'Straps' },
    moon: { name: 'Space boots', note: 'One small step.', two: 'Bands' },
    furry: { name: 'Furry', note: 'Like two small dogs.', two: 'Fur' },
    racer: { name: 'Racer', note: 'Stiff, with buckles.', two: 'Buckles' },
    bunny: { name: 'Bunny slippers', note: 'Soft on landings.', two: 'Ears' },
    monster: { name: 'Monster feet', note: 'Leaves confusing tracks.', two: 'Claws' },
    rocket: { name: 'Rocket boots', note: 'Not switched on. Probably.', two: 'Tanks' },
    wellies: { name: 'Wellies', note: 'It might rain.', two: 'Trim' },
  }),
  pack: patterned('Backpack', {
    day: { name: 'Day pack', note: 'Sandwich, map, spare gloves.' },
    tall: { name: 'Expedition', note: 'Packed for a week. Out for an hour.', two: 'Bedroll' },
    hip: { name: 'Hip bag', note: 'Chocolate only.', two: 'Belt' },
    barrel: { name: 'Little barrel', note: 'Hot chocolate, for rescues.', two: 'Bands' },
    jetpack: { name: 'Jetpack', note: 'Out of fuel since 1962.', two: 'Fins' },
    turtle: { name: 'Turtle shell', note: 'Slow is a choice.', two: 'Spots' },
    wings: { name: 'Dragon wings', note: 'They open when you jump.', two: 'Bones', comes: ['ink', 'red'] },
    guitar: { name: 'Guitar', note: 'One song, badly.', two: 'Neck' },
    bread: { name: 'Bread basket', note: 'Fresh this morning.', two: 'Basket' },
    boombox: { name: 'Boombox', note: 'Heavier than it sounds.', two: 'Speakers' },
    duck: { name: 'Rubber duck', note: 'It sees everything behind you.', two: 'Beak' },
    none: NOTHING,
  }),
  extra: patterned('Extra', {
    scarf: { name: 'Scarf', note: 'It flies when you do.' },
    bandana: { name: 'Bandana', note: 'Wanted in three valleys.', two: 'Dots' },
    collar: { name: 'Fluffy collar', note: 'No neck, no cold.', two: 'Clasp' },
    flag: { name: 'Flag', note: 'So the others can find you.', two: 'Stripe' },
    cape: { name: 'Cape', note: 'Not that kind of hero.', two: 'Clasp' },
    balloon: { name: 'Balloon', note: 'Won at the village fair.', two: 'String' },
    garland: { name: 'Flower garland', note: 'Picked in July.', two: 'Flowers' },
    bell: { name: 'Cowbell', note: 'More of it, always.', two: 'Strap' },
    none: NOTHING,
  }),
  hair: { name: 'Hair', main: HAIR, second: SKIN, items: {
    short: { name: 'Short', note: 'Fits under anything.', two: 'Skin' },
    bob: { name: 'Bob', note: 'Looks good after a hat.', two: 'Skin' },
    ponytail: { name: 'Ponytail', note: 'Out of the way.', two: 'Skin' },
    curls: { name: 'Curls', note: 'Extra padding.', two: 'Skin' },
    long: { name: 'Long', note: 'Arrives a second after you.', two: 'Skin' },
    braids: { name: 'Braids', note: 'Two rudders.', two: 'Skin' },
    bun: { name: 'Two buns', note: 'Built-in ear warmers.', two: 'Skin' },
    mop: { name: 'Mop', note: 'Woke up like this.', two: 'Skin' },
    mullet: { name: 'Mullet', note: 'Work in front, holiday behind.', two: 'Skin' },
    beard: { name: 'Beard', note: 'Holds a day of snow.', two: 'Skin' },
  } } as Rail,
  ears: dyed('Ears', {
    none: { name: 'Nothing', note: 'Wind, snow, board.' },
    buds: { name: 'Earbuds', note: 'Ready for when the radio comes.' },
  }),
} satisfies Record<string, Rail>
export type RailId = keyof typeof RAILS
export const RAIL_IDS = Object.keys(RAILS) as RailId[]

/** What a rider has on: for every rail an item, its colour, its second colour and maybe a pattern. */
export type Pick3 = [item: string, main: string, second: string, pattern?: string]
export type Look = Record<RailId, Pick3>

/** What the rider wears until someone opens the wardrobe. */
export const HOUSE: Look = {
  jacket: ['shell', 'red', 'ink'], trousers: ['straight', 'denim', 'ink'], head: ['helmet', 'cream', 'ink'], eyes: ['goggles', 'red', 'orange'],
  gloves: ['gloves', 'ink', 'gold'], boots: ['classic', 'ink', 'ink'], pack: ['day', 'teal', 'cream'], extra: ['scarf', 'gold', 'cream'], hair: ['short', 'auburn', 'b'], ears: ['none', 'cream', 'cream'],
}

/** What you have on after taking an item: some come in their own colours. */
export function take(id: RailId, item: string, now: Pick3): Pick3 {
  const { comes } = (RAILS[id].items as Record<string, Garment>)[item]
  return comes ? [item, ...comes] : ([item, ...now.slice(1)] as unknown as Pick3)
}

/** Makes a look out of whatever was saved. Anything unknown becomes the house look. */
export function tidy(saved: unknown): Look {
  const from = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>
  return Object.fromEntries(RAIL_IDS.map((id) => {
    const rail: Rail = RAILS[id]
    const [item, main, second, pattern] = Array.isArray(from[id]) ? (from[id] as unknown[]).map(String) : []
    const has = (o: object, k: string | undefined): k is string => !!k && Object.hasOwn(o, k)
    const [a, b, c] = HOUSE[id]
    const pick: Pick3 = [has(rail.items, item) ? item : a, has(rail.main, main) ? main : b, has(rail.second, second) ? second : c]
    if (rail.patterned && has(PATTERNS, pattern) && pattern !== 'own') pick[3] = pattern
    return [id, pick]
  })) as Look
}

// Outfits thrown together by hand of chance, but around a few colours that go well: jacket, trousers, one bright extra.
const SETS = [
  ['red', 'denim', 'gold'], ['gold', 'ink', 'teal'], ['sky', 'cream', 'red'], ['pine', 'orange', 'cream'], ['violet', 'gold', 'pink'], ['cream', 'pine', 'red'],
  ['pink', 'ink', 'sky'], ['orange', 'teal', 'cream'], ['denim', 'red', 'cream'], ['teal', 'cream', 'orange'], ['moss', 'ink', 'gold'], ['ink', 'violet', 'pink'],
] as const

/** A whole random outfit. Give it a seeded source for the same outfits every time. */
export function surprise(rnd: () => number = Math.random): Look {
  const one = <T>(list: readonly T[]) => list[Math.floor(rnd() * list.length)]
  const item = (id: RailId, skip = '') => one(Object.keys(RAILS[id].items).filter((k) => k !== skip))
  const [a, b, c] = one(SETS)
  // One loud pattern at a time.
  const loud = one(['jacket', 'jacket', 'trousers', 'head', 'pack', 'extra', '', ''] as const)
  const quiet = one(['ink', 'cream'] as const)
  const look: Look = {
    jacket: [item('jacket'), a, one([b, c])], trousers: [item('trousers'), b, one([a, c])], head: [item('head'), one([c, quiet]), one([a, b])],
    eyes: [item('eyes'), one([c, a, quiet]), one(['orange', 'orange', 'sky', 'gold', 'pink', 'teal'])], gloves: [item('gloves'), one([c, 'ink']), one([a, b])],
    boots: [item('boots'), one([c, 'ink']), one([quiet, a])], pack: [item('pack'), c, one([quiet, b])], extra: [item('extra'), c, one([a, quiet === c ? 'gold' : quiet])],
    hair: [item('hair'), one(Object.keys(HAIR)), one(Object.keys(SKIN))], ears: [rnd() < 0.3 ? 'buds' : 'none', 'cream', 'cream'],
  }
  if (loud) look[loud][3] = one(Object.keys(PATTERNS).slice(2))
  return look
}
