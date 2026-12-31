import { DYES, type DyeId } from './dyes'
import { PATTERNS, type PatternId } from './wardrobe'

/** A plain board or pair of skis in somebody's own paint, all in one word: plain:main:second:pattern. */
export type Painted = `plain:${string}`
export type Paint = [main: DyeId, second: DyeId, pattern: Exclude<PatternId, 'own'>]
const FIRST: Paint = ['teal', 'cream', 'plain']

/** What this word says. Anything unknown in it becomes the first paint. */
export function paintIn(id: string): Paint {
  const [, main, second, pattern] = id.split(':')
  const has = <T extends object>(o: T, k: string | undefined): k is string & keyof T => !!k && Object.hasOwn(o, k)
  return [has(DYES, main) ? main : FIRST[0], has(DYES, second) ? second : FIRST[1], has(PATTERNS, pattern) && pattern !== 'own' ? pattern : FIRST[2]]
}
export const painted = (paint: Paint): Painted => `plain:${paint.join(':')}` as Painted
/** The same board with one thing changed: 1 the main colour, 2 the second, 3 the pattern. */
export const repaint = (id: string, at: number, to: string): Painted => {
  const paint = paintIn(id) as string[]
  paint[at - 1] = to
  return painted(paintIn(`plain:${paint.join(':')}`))
}
/** Colours nobody chose, but never twice the same. */
export function dealt(rnd = Math.random): Painted {
  const one = <T>(list: T[]) => list[Math.floor(rnd() * list.length)]
  const main = one(Object.keys(DYES) as DyeId[])
  return painted([main, one((Object.keys(DYES) as DyeId[]).filter((d) => d !== main)), one((Object.keys(PATTERNS) as PatternId[]).slice(1) as Paint[2][])])
}

/** Small pictures, repeated every so many pixels, every second one half a step up. */
const stamp = (rows: string, every: number) => {
  const art = rows.split('/')
  return (x: number, y: number) => { const col = Math.floor(x / every); return art[(y + (col % 2 ? 3 : 14)) % 16]?.[x - col * every] === '#' ? 1 : 0 }
}
/** How the second colour runs through the first, like the weaves of the clothes but on 64 by 16 pixels: 0 the main one, 1 the second, 0.5 halfway. */
const LAID: Record<Paint[2], (x: number, y: number) => number> = {
  plain: () => 0,
  stripes: (x) => +(x % 8 < 4),
  zigzag: (x, y) => +((y + Math.abs((x % 10) - 5)) % 8 < 3),
  dots: (x, y) => +(Math.hypot(((x + (y > 7 ? 4 : 0)) % 8) - 3.5, (y % 8) - 3.5) < 2.4),
  patches: (x, y) => +(Math.sin(x * 0.4 + Math.sin(y * 0.5) * 1.3) + Math.sin(y * 0.6 + x * 0.14) > 0.55),
  halves: (x) => +(x > 31),
  stars: stamp('...#.../..###../#######/.#####./.##.##./.#...#.', 10),
  flowers: stamp('..##../.####./##..##/##..##/.####./..##..', 9),
  checks: (x, y) => (Math.floor(x / 4) + Math.floor(y / 4)) % 2,
  tartan: (x, y) => (+(x % 10 < 5) + +(y % 8 < 4)) / 2,
  argyle: (x, y) => { const k = Math.abs((x % 16) - 8) + Math.abs(y - 7.5); return k < 6 ? 1 : k > 8 && k < 9.6 ? 0.5 : 0 },
  hearts: stamp('.##.##./#######/#######/.#####./..###../...#...', 9),
  camo: (x, y) => { const k = Math.sin(x * 0.33 + Math.sin(y * 0.45) * 1.5) + Math.sin(y * 0.7 - x * 0.17); return k > 0.7 ? 1 : k < -0.6 ? 0.5 : 0 },
  leopard: stamp('.##.#./#...../#....#/#....#/.##.#.', 8),
  waves: (x, y) => +((y + Math.sin(x / 2.6) * 1.6 + 5) % 5 < 2.2),
  bolts: stamp('...##./..##../.#####/...##./..##../.##.../.#....', 9),
  peaks: (x, y) => { const k = Math.abs((x % 16) - 8) * 1.5; return y < 2 + k ? 0 : y < 6 + k * 0.5 ? 1 : 0.5 },
}
const mix = (a: string, b: string, k: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')

/** The top in its pattern, and the underside in the second colour. */
export function blank(id: string): [(x: number, y: number) => string, (x: number, y: number) => string] {
  const [main, second, pattern] = paintIn(id)
  const tones = [0, 0.5, 1].map((k) => mix(DYES[main].hex, DYES[second].hex, k))
  return [(x, y) => tones[LAID[pattern](x, y) * 2], () => tones[2]]
}
