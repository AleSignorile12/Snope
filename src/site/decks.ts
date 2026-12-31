import { paintIn } from '../rider/blank'
import { DYES } from '../rider/dyes'
import { PATTERNS } from '../rider/wardrobe'
import { dyes, tiles } from './shelves'

/** Customize for a plain board or plain skis: the same colours and patterns as the clothes. */
export function deck(id: string) {
  const [main, second, pattern] = paintIn(id)
  const { own: _, ...all } = PATTERNS
  return {
    main: DYES[main], second: DYES[second],
    page: () => dyes('Main', 1, DYES, main) + dyes(pattern === 'plain' ? 'Underside' : 'Pattern and underside', 2, DYES, second)
      + `<fieldset><legend>Pattern<em>${PATTERNS[pattern]}</em></legend>${tiles('pattern', '', pattern, Object.fromEntries(Object.entries(all).map(([k, name]) => [k, { name }])))}</fieldset>`,
  }
}
