import { fit, opens } from './clash'
import { DYES, HAIR, SKIN } from './dyes'
import { HOME, NATIONS, nationOf } from './nations'
import { BEARD_ITEMS, BOOT_ITEMS, HAIR_ITEMS, POLE_ITEMS, TROUSER_ITEMS, type Garment } from './goods'
export type { Garment }

interface Rail { name: string; patterned?: true; items: Record<string, Garment>; main: Swatches; second: Swatches }
export type Swatches = Record<string, { name: string; hex: string }>

const dyed = (name: string, items: Record<string, Garment>): Rail => ({ name, items, main: DYES, second: DYES })
/** The same, for things big enough to carry a pattern. */
const patterned = (name: string, items: Record<string, Garment>): Rail => ({ ...dyed(name, items), patterned: true })
/** Patterns drawn in the second colour. Own is whatever the item was made with. */
export const PATTERNS = { own: 'As made', plain: 'Plain', stripes: 'Stripes', zigzag: 'Zigzag', dots: 'Dots', patches: 'Cow', halves: 'Half and half', stars: 'Stars', flowers: 'Flowers',
  checks: 'Checks', tartan: 'Tartan', argyle: 'Diamonds', hearts: 'Hearts', camo: 'Camouflage', leopard: 'Leopard', waves: 'Waves', bolts: 'Lightning', peaks: 'Peaks' } as const
export type PatternId = keyof typeof PATTERNS
const NOTHING: Garment = { name: 'Nothing', note: 'Travelling light.' }

/** Everything there is to wear. The shapes are in tailor/, under the same names. */
export const RAILS = {
  jacket: patterned('Jacket', {
    none: { name: 'Just the shirt', note: 'It’s warm in the sun. There is some sun.' },
    shell: { name: 'Shell', note: 'Light, with a waist.', two: 'Hem' },
    puffer: { name: 'Puffer', note: 'A duvet with sleeves.', two: 'Shoulders' },
    parka: { name: 'Parka', note: 'Long, with a furry hood.', two: 'Fur' },
    jumper: { name: 'Jumper', note: 'Somebody’s aunt made it.', two: 'Stripes' },
    team: { name: 'National team', note: 'Picked for the team. The team is you.', nation: true },
    vest: { name: 'Body warmer', note: 'Arms not included.', two: 'Collar' },
    tails: { name: 'Tailcoat', note: 'Dinner is at the bottom.', two: 'Collar' },
    holiday: { name: 'Holiday shirt', note: 'Wrong mountain. Right attitude.', two: 'Flowers', open: true },
    moo: { name: 'Cow suit', note: 'The other cows know.', two: 'Patches' },
    dino: { name: 'Dino suit', note: 'The tail has right of way.', two: 'Belly', comes: ['moss', 'gold'] },
    bomber: { name: 'Bomber', note: 'No plane needed.', two: 'Cuffs', comes: ['moss', 'ink'] },
    denim: { name: 'Denim jacket', note: 'Not waterproof. Not sorry.', two: 'Stitching', comes: ['denim', 'gold'], open: true },
    biker: { name: 'Biker', note: 'The motorbike is in the car park.', two: 'Lapels', comes: ['ink', 'cream'], open: true },
    varsity: { name: 'Varsity', note: 'Captain of a very small team.', two: 'Sleeves', comes: ['red', 'cream'], open: true },
    hoodie: { name: 'Hoodie', note: 'The front pocket is for snacks.', two: 'Hem' },
    track: { name: 'Track top', note: 'Fast on the way to the bakery. Shines at night.', two: 'Stripes', comes: ['teal', 'cream'] },
    cardigan: { name: 'Cardigan', note: 'Buttoned up one wrong.', two: 'Diamonds', comes: ['orange', 'cream'], open: true },
    raincoat: { name: 'Raincoat', note: 'It only snows here. Just in case.', two: 'Lining', comes: ['gold', 'denim'] },
    coat: { name: 'Long coat', note: 'Dramatic on every corner.', two: 'Lapels', comes: ['ink', 'violet'], open: true },
    poncho: { name: 'Poncho', note: 'Used to be a blanket.', two: 'Zigzag', comes: ['orange', 'cream'] },
  }),
  shirt: patterned('Shirt', {
    long: { name: 'Long sleeves', note: 'Plain. It’s having a rest.', two: 'Cuffs' },
    tee: { name: 'T-shirt', note: 'Fine until the first cloud.', two: 'Neck' },
    raglan: { name: 'Two-tone', note: 'Couldn’t agree on a colour.', two: 'Sleeves', comes: ['cream', 'red'] },
    sailor: { name: 'Sailor', note: 'A long way from the harbour.', two: 'Stripes', comes: ['cream', 'denim'] },
    flannel: { name: 'Lumber shirt', note: 'Smells of campfire.', two: 'Checks', comes: ['red', 'ink'] },
    polo: { name: 'Polo', note: 'Somewhere there is a golf course.', two: 'Collar' },
    band: { name: 'Band tee', note: 'You wouldn’t know them.', two: 'Print', comes: ['ink', 'gold'] },
    football: { name: 'Football shirt', note: 'Number seven, both ways.', two: 'Number', comes: ['sky', 'ink'] },
    roll: { name: 'Roll neck', note: 'Has opinions about jazz.', two: 'Cuffs' },
    tux: { name: 'Dress shirt', note: 'Dinner is at the bottom too.', two: 'Cuffs', comes: ['cream', 'ink'] },
    tank: { name: 'Tank top', note: 'Brave, or lost a bet.' },
    thermal: { name: 'Thermals', note: 'Technically underwear.', two: 'Waffle' },
  }),
  trousers: patterned('Trousers', TROUSER_ITEMS),
  head: patterned('Hat', {
    none: { name: 'No hat', note: 'Hair in the wind.' },
    helmet: { name: 'Helmet', note: 'The sensible one.', two: 'Rim' },
    racer: { name: 'Full-face', note: 'Nobody will know it was you.', two: 'Stripe' },
    mohawk: { name: 'Mohawk', note: 'Foam, but it means it.', two: 'Spikes' },
    shark: { name: 'Shark', note: 'Swims in powder.', two: 'Rim' },
    skate: { name: 'Skate lid', note: 'Borrowed from the summer.', two: 'Rim' },
    aero: { name: 'Teardrop', note: 'Saves a tenth. Costs a neck.', two: 'Stripe' },
    pilot: { name: 'Pilot', note: 'Cleared for take-off.', two: 'Visor' },
    ace: { name: 'Flying cap', note: 'Leather, seams and opinions.', two: 'Seams' },
    hardhat: { name: 'Hard hat', note: 'Work in progress, also at night.', two: 'Band', comes: ['gold', 'ink'] },
    viking: { name: 'Viking', note: 'They never had horns. This one does.', two: 'Band' },
    knight: { name: 'Knight', note: 'The visor squeaks.', two: 'Feather' },
    astronaut: { name: 'Astronaut', note: 'A long way down from here.', two: 'Ring', comes: ['cream', 'orange'] },
    unicorn: { name: 'Unicorn', note: 'Rare on this side of the valley.', two: 'Mane', comes: ['cream', 'pink'] },
    egg: { name: 'Egg', note: 'Not quite hatched.', two: 'Inside', comes: ['cream', 'gold'] },
    disco: { name: 'Mirror ball', note: 'Every run is Saturday. It glitters.', two: 'Tiles', comes: ['sky', 'violet'] },
    beanie: { name: 'Beanie', note: 'Just a hat. A good one.', two: 'Edge' },
    bobble: { name: 'Bobble hat', note: 'The bobble is half the weight.', two: 'Bobble' },
    santa: { name: 'Santa hat', note: 'One night of work a year.', two: 'Fur', comes: ['red', 'cream'] },
    trapper: { name: 'Trapper', note: 'Warm ears, bad hearing.', two: 'Fur' },
    nightcap: { name: 'Nightcap', note: 'For the first lift.', two: 'Stripes' },
    bear: { name: 'Bear', note: 'Should be asleep by now.', two: 'Ears' },
    dino: { name: 'Dino', note: 'Extinct, but warm.', two: 'Spikes', comes: ['moss', 'gold'] },
    frog: { name: 'Frog', note: 'Always looks surprised.', two: 'Edge' },
    propeller: { name: 'Propeller cap', note: 'Turns faster when you do.', two: 'Propeller' },
    cowboy: { name: 'Cowboy hat', note: 'How it stays on is a secret.', two: 'Band' },
    cone: { name: 'Traffic cone', note: 'Borrowed. Easy to spot at night.', two: 'Bands' },
    fondue: { name: 'Fondue pot', note: 'Somebody finished it.', two: 'Cheese' },
    crown: { name: 'Crown', note: 'King of the bunny slope.', two: 'Velvet' },
  }),
  eyes: dyed('Eyes', {
    goggles: { name: 'Goggles', note: 'Snow stays outside.', two: 'Lens' },
    wide: { name: 'Big goggles', note: 'You can see behind you. Nearly.', two: 'Lens' },
    glacier: { name: 'Glacier glasses', note: 'Round, like it’s 1950.', two: 'Lens' },
    shield: { name: 'Speed glasses', note: 'Two seconds faster. In theory.', two: 'Lens' },
    pixel: { name: 'Pixel shades', note: 'Eight bits of attitude.', two: 'Shine', comes: ['ink', 'cream'] },
    visor: { name: 'Night visor', note: 'It sees you first.', two: 'Light', comes: ['red', 'sky'] },
    snorkel: { name: 'Mask and snorkel', note: 'For very deep snow.', two: 'Pipe' },
    bubble: { name: 'Fishbowl', note: 'The whole valley, slightly bent.', two: 'Lens' },
    retro: { name: 'Two-lens', note: 'From the bottom of the ski cellar.', two: 'Lens' },
    aviator: { name: 'Aviators', note: 'Your captain speaking.', two: 'Lens' },
    cateye: { name: 'Cat-eye', note: 'For the terrace after.', two: 'Lens' },
    heart: { name: 'Hearts', note: 'You love everyone. For now.', two: 'Lens', comes: ['red', 'pink'] },
    star: { name: 'Stars', note: 'No autographs on the lift.', two: 'Lens', comes: ['gold', 'violet'] },
    brass: { name: 'Inventor', note: 'The third lens does nothing.', two: 'Lens' },
    headset: { name: 'Headset', note: 'The mountain looks better in here.', two: 'Light', comes: ['cream', 'sky'] },
    thick: { name: 'Thick shades', note: 'Cool since 1956. Dark indoors.', two: 'Lens', comes: ['ink', 'denim'] },
    flame: { name: 'Flames', note: 'The lenses are cold, though.', two: 'Lens', comes: ['orange', 'gold'] },
    cinema: { name: 'Cinema glasses', note: 'Everything is already in 3D.', two: 'Right lens', comes: ['red', 'sky'] },
    shutter: { name: 'Shutters', note: 'Closed for the view.', comes: ['pink', 'ink'] },
    patch: { name: 'Eye patch', note: 'Half the mountain, twice the style.', comes: ['ink', 'gold'] },
    cucumber: { name: 'Cucumber', note: 'This is a spa now.', two: 'Inside', comes: ['pine', 'moss'] },
    flower: { name: 'Daisies', note: 'She loves me, she loves me not.', two: 'Middle', comes: ['cream', 'gold'] },
    swim: { name: 'Swim goggles', note: 'For when it melts.', two: 'Lens', comes: ['sky', 'denim'] },
    moto: { name: 'Dirt goggles', note: 'Mud, snow, same thing.', two: 'Lens', comes: ['red', 'gold'] },
    goalie: { name: 'Goalie mask', note: 'Nothing gets past it. Trees, maybe.', two: 'Stripes', comes: ['cream', 'red'] },
    masque: { name: 'Party mask', note: 'Nobody knows. Everybody knows.', two: 'Feathers', comes: ['violet', 'gold'] },
  }),
  gloves: dyed('Gloves', {
    none: { name: 'Bare hands', note: 'Hot chocolate fixes it.' },
    gloves: { name: 'Gloves', note: 'Five fingers, all present.' },
    mittens: { name: 'Mittens', note: 'Warm and useless.', two: 'Cuff' },
    gauntlets: { name: 'Gauntlets', note: 'Snow never gets up the sleeve.', two: 'Cuff' },
    knitted: { name: 'Knitted', note: 'Wet by lunch.', two: 'Cuff' },
    boxing: { name: 'Boxing gloves', note: 'The mountain started it.', two: 'Cuff' },
    claws: { name: 'Lobster claws', note: 'Good for grabs. Only grabs.', two: 'Cuff' },
    talons: { name: 'Dino hands', note: 'Short arms not included.', two: 'Claws', comes: ['moss', 'cream'] },
    foam: { name: 'Foam hands', note: 'Cheers for itself.', two: 'Palm' },
    oven: { name: 'Oven gloves', note: 'Hot hands guaranteed.', two: 'Dots' },
  }),
  boots: dyed('Boots', BOOT_ITEMS),
  pack: patterned('Backpack', {
    none: NOTHING,
    day: { name: 'Day pack', note: 'Sandwich, map, spare gloves.', two: 'Pocket' },
    tall: { name: 'Expedition', note: 'Packed for a week. Out for an hour.', two: 'Bedroll' },
    hip: { name: 'Hip bag', note: 'Chocolate only.', two: 'Belt' },
    barrel: { name: 'Little barrel', note: 'Hot chocolate, for rescues.', two: 'Bands' },
    jetpack: { name: 'Jetpack', note: 'Lifts nothing. Burns beautifully.', two: 'Fins' },
    turtle: { name: 'Turtle shell', note: 'Slow is a choice.', two: 'Spots' },
    wings: { name: 'Dragon wings', note: 'They open when you jump, and glow.', two: 'Bones', comes: ['ink', 'red'] },
    guitar: { name: 'Guitar', note: 'One song, badly.', two: 'Neck' },
    bread: { name: 'Bread basket', note: 'Fresh this morning.', two: 'Basket' },
    boombox: { name: 'Boombox', note: 'Its speakers like a good landing.', two: 'Speakers' },
    duck: { name: 'Rubber duck', note: 'It sees everything behind you.', two: 'Beak' },
    rolltop: { name: 'Roll-top', note: 'Waterproof, if you roll it right.', two: 'Strap' },
    school: { name: 'Satchel', note: 'The homework got wet.', two: 'Flap', comes: ['orange', 'red'] },
    teddy: { name: 'Teddy', note: 'It asked to come.', two: 'Tummy', comes: ['gold', 'cream'] },
    present: { name: 'Present', note: 'Not to be opened until the bottom.', two: 'Ribbon', comes: ['red', 'gold'] },
    cactus: { name: 'Cactus', note: 'Please don’t hug from behind.', two: 'Pot', comes: ['pine', 'orange'] },
    logs: { name: 'Firewood', note: 'The hut is always cold.', two: 'Inside', comes: ['orange', 'cream'] },
    sled: { name: 'Sledge', note: 'Plan B.', two: 'Slats', comes: ['orange', 'red'] },
  }),
  extra: patterned('Extra', {
    none: NOTHING,
    scarf: { name: 'Scarf', note: 'It flies when you do.' },
    bandana: { name: 'Bandana', note: 'Wanted in three valleys.', two: 'Dots' },
    collar: { name: 'Fluffy collar', note: 'No neck, no cold.', two: 'Clasp' },
    flag: { name: 'Flag', note: 'So the others can find you.', two: 'Stripe' },
    cape: { name: 'Cape', note: 'Not that kind of hero.', two: 'Clasp' },
    balloon: { name: 'Balloon', note: 'Won at the village fair.', two: 'String' },
    garland: { name: 'Flower garland', note: 'Picked in July.', two: 'Flowers' },
    bell: { name: 'Cowbell', note: 'More of it, always.', two: 'Strap' },
    warmer: { name: 'Neck warmer', note: 'Up over the nose. Nobody saw anything.' },
    tie: { name: 'Tie', note: 'Straight from the office.', two: 'Collar', comes: ['red', 'cream'] },
    bowtie: { name: 'Bow tie', note: 'It doesn’t spin. We checked.', two: 'Knot' },
    medal: { name: 'Medal', note: 'Third place, out of two.', two: 'Ribbon', comes: ['gold', 'red'] },
    chain: { name: 'Gold chain', note: 'The mountain is real gold paint.', two: 'Snow', comes: ['gold', 'cream'] },
    camera: { name: 'Camera', note: 'Forty photos of the same peak.', two: 'Strap', comes: ['ink', 'red'] },
    sash: { name: 'Sash', note: 'Winner of something.', two: 'Rosette', comes: ['pink', 'gold'] },
    bib: { name: 'Race bib', note: 'Seven is the lucky one.', two: 'Number', comes: ['cream', 'red'], sided: true },
    lights: { name: 'Fairy lights', note: 'Still up from Christmas.', two: 'Every other one', comes: ['gold', 'red'] },
    ring: { name: 'Swim ring', note: 'Floats in powder.', two: 'Beak', comes: ['gold', 'orange'] },
  }),
  hair: { name: 'Hair', main: HAIR, second: SKIN, items: HAIR_ITEMS } as Rail,
  /** Always in the colour of the hair: what is saved here for colours means nothing. */
  beard: { name: 'Beard', main: HAIR, second: SKIN, items: BEARD_ITEMS } as Rail,
  /** Only on skis; a snowboarder keeps the pair in the cupboard. */
  poles: dyed('Poles', POLE_ITEMS),
  ears: dyed('Ears', {
    none: { name: 'Nothing', note: 'Wind, snow, board.' },
    buds: { name: 'Earbuds', note: 'Ready for when the radio comes.' },
    wired: { name: 'Wired earbuds', note: 'The knot is part of it.', two: 'Player', comes: ['cream', 'red'] },
    headphones: { name: 'Headphones', note: 'Warm, and wrong about the lyrics.', two: 'Pads', comes: ['red', 'ink'] },
    studio: { name: 'Studio cans', note: 'You can hear the snow think. They glow.', two: 'Pads', comes: ['ink', 'gold'] },
    muffs: { name: 'Earmuffs', note: 'No music. Very soft silence.', two: 'Band', comes: ['pink', 'ink'] },
    cat: { name: 'Cat ears', note: 'They hear the fridge from here.', two: 'Inside', comes: ['violet', 'pink'] },
    donuts: { name: 'Doughnuts', note: 'Stereo icing.', two: 'Dough', comes: ['pink', 'orange'] },
    headset: { name: 'Two-way radio', note: 'Over. No, you say over.', two: 'Antenna', comes: ['orange', 'ink'] },
  }),
} satisfies Record<string, Rail>
export type RailId = keyof typeof RAILS
export const RAIL_IDS = Object.keys(RAILS) as RailId[]

/** What a rider has on: for every rail an item, its colour, its second colour and maybe a pattern. Last comes how it is worn: a jacket 'open', a race bib only on the 'front' or 'back'. */
export type Pick3 = [item: string, main: string, second: string, pattern?: string, how?: string]
export type Look = Record<RailId, Pick3>

/** What the rider wears until someone opens the wardrobe. */
export const HOUSE: Look = {
  jacket: ['shell', 'red', 'ink'], shirt: ['long', 'cream', 'ink'], trousers: ['straight', 'denim', 'ink'], head: ['helmet', 'cream', 'ink'], eyes: ['goggles', 'red', 'orange'],
  gloves: ['gloves', 'ink', 'gold'], boots: ['classic', 'ink', 'ink'], pack: ['day', 'teal', 'cream'], extra: ['scarf', 'gold', 'cream'], hair: ['short', 'auburn', 'b'], ears: ['none', 'cream', 'cream'], beard: ['none', 'auburn', 'b'],
  poles: ['classic', 'cream', 'ink'],
}

/** What you have on after taking an item: some come in their own colours. Twice the same colour would hide what makes it special, so then the second one changes. */
export function take(id: RailId, item: string, now: Pick3, home = HOME): Pick3 {
  const { comes, two, open, nation } = (RAILS[id].items as Record<string, Garment>)[item]
  const as = (pick: Pick3): Pick3 => (item !== now[0] ? undone(pick, !!open) : pick)
  if (comes) return as([item, ...comes])
  // A country is no pattern for other jackets, and a pattern is no country.
  if (nation && item !== now[0]) return [item, now[1], now[2], home]
  const next: Pick3 = item !== now[0] && Object.hasOwn(NATIONS, now[3] ?? '') ? [item, now[1], now[2]] : [...now]
  if (item !== now[0] && two && now[1] === now[2]) next[2] = now[1] === 'cream' ? 'ink' : 'cream'
  next[0] = item
  return as(next)
}
/** The country already on the other half: a team jacket brings the trousers of the same team, and the other way round. */
export const kin = (look: Look, id: RailId) => (id === 'jacket' ? nationOf(look.trousers) : id === 'trousers' ? nationOf(look.jacket) : null) ?? HOME
/** The same jacket, open or closed. */
export const undone = ([item, main, second, pattern]: Pick3, open: boolean): Pick3 => (open ? [item, main, second, pattern ?? 'own', 'open'] : pattern && pattern !== 'own' ? [item, main, second, pattern] : [item, main, second])

const SPLIT: Record<string, [cut: string, beard: string]> = { beard: ['short', 'full'], moustache: ['short', 'moustache'], viking: ['long', 'braided'], stubble: ['buzz', 'stubble'] }
/** Makes a look out of whatever was saved. Anything unknown becomes the house look. */
export function tidy(saved: unknown): Look {
  const from = { ...(saved && typeof saved === 'object' ? saved : {}) } as Record<string, unknown>
  // Beards used to be part of the haircut.
  const hair = Array.isArray(from.hair) ? String(from.hair[0]) : ''
  if (Object.hasOwn(SPLIT, hair)) {
    const [cut, beard] = SPLIT[hair]
    from.hair = [cut, ...(from.hair as unknown[]).slice(1)]
    from.beard ??= [beard]
  }
  return fit(Object.fromEntries(RAIL_IDS.map((id) => {
    const rail: Rail = RAILS[id]
    const [item, main, second, pattern, open] = Array.isArray(from[id]) ? (from[id] as unknown[]).map(String) : []
    const has = (o: object, k: string | undefined): k is string => !!k && Object.hasOwn(o, k)
    const [a, b, c] = HOUSE[id]
    const pick: Pick3 = [has(rail.items, item) ? item : a, has(rail.main, main) ? main : b, has(rail.second, second) ? second : c]
    if (rail.items[pick[0]].nation) pick[3] = has(NATIONS, pattern) ? pattern : HOME
    else if (rail.patterned && has(PATTERNS, pattern) && pattern !== 'own') pick[3] = pattern
    if (rail.items[pick[0]].sided && (open === 'front' || open === 'back')) return [id, [pick[0], pick[1], pick[2], pick[3] ?? 'own', open]]
    return [id, id === 'jacket' && open === 'open' && opens(pick[0]) ? undone(pick, true) : pick]
  })) as Look).look
}

// Outfits thrown together by hand of chance, but around a few colours that go well: jacket, trousers, one bright extra.
const SETS = [
  ['red', 'denim', 'gold'], ['gold', 'ink', 'teal'], ['sky', 'cream', 'red'], ['pine', 'orange', 'cream'], ['violet', 'gold', 'pink'], ['cream', 'pine', 'red'],
  ['pink', 'ink', 'sky'], ['orange', 'teal', 'cream'], ['denim', 'red', 'cream'], ['teal', 'cream', 'orange'], ['moss', 'ink', 'gold'], ['ink', 'violet', 'pink'],
] as const

/** A whole random outfit. Give it a seeded source for the same outfits every time.
    may: whether something can be used. */
export function surprise(rnd: () => number = Math.random, may: (key: string) => boolean = () => true): Look {
  const one = <T>(list: readonly T[]) => list[Math.floor(rnd() * list.length)]
  const item = (id: RailId, skip = '') => one(Object.keys(RAILS[id].items).filter((k) => k !== skip && may(`${id}:${k}`)))
  const [a, b, c] = one(SETS)
  // One loud pattern at a time.
  const loud = one(['jacket', 'jacket', 'trousers', 'head', 'pack', 'extra', '', ''] as const)
  const quiet = one(['ink', 'cream'] as const)
  const look: Look = {
    jacket: [item('jacket'), a, one([b, c])], shirt: [item('shirt'), one([c, quiet]), one([a, b])], trousers: [item('trousers'), b, one([a, c])], head: [item('head'), one([c, quiet]), one([a, b])],
    eyes: [item('eyes'), one([c, a, quiet]), one(['orange', 'orange', 'sky', 'gold', 'pink', 'teal'])], gloves: [item('gloves'), one([c, 'ink']), one([a, b])],
    boots: [item('boots'), one([c, 'ink']), one([quiet, a])], pack: [item('pack'), c, one([quiet, b])], extra: [item('extra'), c, one([a, quiet === c ? 'gold' : quiet])],
    hair: [item('hair'), one(Object.keys(HAIR)), one(Object.keys(SKIN))], ears: [rnd() < 0.4 ? item('ears') : 'none', one([a, c]), quiet], beard: [rnd() < 0.35 ? item('beard') : 'none', 'auburn', 'b'],
    poles: [item('poles', 'none'), one([a, c]), quiet],
  }
  const home = one(Object.keys(NATIONS))
  for (const r of ['jacket', 'trousers'] as const) if (look[r][0] === 'team') look[r][3] = home
  if (loud && look.jacket[0] !== 'team' && look[loud][0] !== 'team') look[loud][3] = one(Object.keys(PATTERNS).slice(2))
  if (opens(look.jacket[0]) && rnd() < 0.5) look.jacket = undone(look.jacket, true)
  return fit(look).look
}
