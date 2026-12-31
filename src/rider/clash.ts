import { HOME } from './nations'
import { cutOf } from './tailor/jackets'
import { RAILS, type Look, type RailId } from './wardrobe'

/** Things that would go through each other. Each side is a list of rail:item, or rail:* for anything but nothing. */
const CLASHES: [string, string][] = [
  ['pack:*', 'extra:cape'],
  ['pack:wings jetpack guitar sled', 'extra:flag balloon'],
  ['pack:wings guitar sled logs', 'extra:scarf'],
  ['pack:hip', 'extra:ring'],
  ['trousers:tutu', 'extra:ring'],
  ['jacket:coat parka raincoat poncho dino', 'extra:ring'],
  ['jacket:coat parka raincoat', 'trousers:tutu'],
  ['jacket:parka raincoat hoodie moo dino', 'extra:cape'],
  ['head:astronaut', 'ears:headphones studio muffs cat donuts headset'],
  ['head:astronaut racer', 'eyes:headset moto snorkel goalie'],
  ['jacket:poncho', 'extra:tie bowtie'],
]
const wears = (look: Look, side: string): RailId | null => {
  const [rail, items] = side.split(':') as [RailId, string]
  const now = look[rail][0]
  return (items === '*' ? now !== 'none' : items.split(' ').includes(now)) ? rail : null
}
/** What a rail goes back to: nothing, or the plain one. */
const plain = (rail: RailId) => (Object.hasOwn(RAILS[rail].items, 'none') ? 'none' : Object.keys(RAILS[rail].items)[0])

/** The look without what gets in the way of keep, the thing just put on; and what came off. */
export function fit(look: Look, keep?: RailId): { look: Look; off: string[] } {
  const next = { ...look }
  const off: string[] = []
  for (const [a, b] of CLASHES) {
    const [first, second] = [wears(next, a), wears(next, b)]
    if (!first || !second) continue
    const rail = second === keep ? first : second
    off.push((RAILS[rail].items as Record<string, { name: string }>)[next[rail][0]].name)
    next[rail] = [plain(rail), ...next[rail].slice(1)] as Look[RailId]
  }
  return { look: next, off }
}
/** Whether this jacket can be worn open. */
export const opens = (item: string) => !!cutOf(item === 'team' ? `team:${HOME}` : item)?.opens
