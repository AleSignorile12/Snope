import * as THREE from 'three'
import { DESIGNS, NATIONS, type Design } from './nations'

/** What only happens on trousers: a stripe down the side, a coloured shin, three steps, knees, the outer half, pockets, or letters nobody can read. The all-over designs of the jackets work too. */
const LEG_DESIGNS = ['plain', 'stripe', 'cuffs', 'steps', 'knees', 'outer', 'pockets', 'letters'] as const
type LegDesign = (typeof LEG_DESIGNS)[number] | Extract<Design, 'maze' | 'jungle' | 'collage'>
/** ski: straight. wide: baggy. track: gathered at the ankle. smart: narrow, with a crease. down: padded. */
export type LegCloth = 'ski' | 'wide' | 'track' | 'smart' | 'down'
export interface Legs { cut: LegCloth; design: LegDesign; a: string; b: string; c: string; /** Nothing to go by: our own idea. */ guess: boolean }

/** The flag on the thigh next to the one on the sleeve. */
export const BIG = 1.5
const [BLACK, NAVY, WHITE, RED, GREEN, BLUE, YELLOW, SKY] = ['#2c2b36', '#28335f', '#f4f3ee', '#d8343a', '#2a8a4e', '#2c5fb8', '#f7c62f', '#86bfe6']
/** Cut, design, up to three colours. After the trousers under the jackets in nations.ts, from the same parade; Italy's follow the owner's photo.
    Plain black is what most teams wore. The guesses come after: no photo, or robes, or legs out of the picture. */
const LIST: Record<string, [cut: LegCloth, design: LegDesign, a: string, b?: string, c?: string]> = {
  al: ['ski', 'plain', BLACK], ad: ['ski', 'plain', BLACK], ar: ['ski', 'plain', NAVY], am: ['smart', 'plain', BLACK],
  au: ['wide', 'plain', '#1f6b5c'], at: ['ski', 'plain', BLACK], az: ['smart', 'plain', '#26305a'], be: ['wide', 'letters', '#f8cf2e', BLACK],
  bj: ['ski', 'plain', BLACK], bo: ['ski', 'plain', '#d9d3c0'], ba: ['ski', 'stripe', '#2a4fae', '#f8cd3a', '#2a4fae'], br: ['down', 'plain', '#22303d'],
  bg: ['ski', 'plain', BLACK], ca: ['wide', 'plain', '#3a2a2e'], cl: ['wide', 'plain', WHITE], cn: ['wide', 'plain', WHITE],
  co: ['ski', 'plain', BLACK], hr: ['ski', 'plain', '#dc2f36'], cy: ['track', 'plain', BLACK], cz: ['ski', 'collage', WHITE, BLACK, '#d5303a'],
  dk: ['smart', 'plain', '#2e2d35'], ec: ['wide', 'plain', '#cfc7b0'], er: ['ski', 'plain', BLACK], ee: ['ski', 'plain', BLACK],
  fi: ['down', 'plain', '#1f2746'], fr: ['wide', 'plain', '#f1f0ee'], ge: ['ski', 'plain', '#4a3aa6'], de: ['wide', 'maze', '#2b2a33', '#d8343a', '#dca53a'],
  gb: ['smart', 'plain', '#262d52'], gr: ['ski', 'plain', '#2f7fd0'], gw: ['ski', 'plain', BLACK], ht: ['wide', 'jungle', '#2f8a4a', '#1d5c38', '#57b4e2'],
  hk: ['ski', 'plain', BLACK], hu: ['smart', 'plain', '#2a3250'], is: ['ski', 'plain', '#f7f7f5'], in: ['smart', 'plain', BLACK],
  ir: ['ski', 'steps', '#3fae4e', WHITE, RED], ie: ['ski', 'plain', BLACK], il: ['ski', 'plain', BLACK], it: ['wide', 'plain', WHITE],
  jm: ['track', 'plain', BLACK], jp: ['ski', 'plain', BLACK], kz: ['ski', 'plain', '#1f2f5c'], ke: ['ski', 'plain', BLACK],
  xk: ['ski', 'plain', '#2f3350'], kg: ['ski', 'plain', BLACK], lv: ['wide', 'plain', '#8f2438'], lb: ['ski', 'plain', BLACK],
  li: ['ski', 'plain', BLACK], lt: ['track', 'plain', '#2f9a50'], lu: ['ski', 'plain', BLACK], mg: ['ski', 'plain', '#242c52'],
  my: ['ski', 'plain', '#f2ecdc'], mt: ['ski', 'plain', '#28335f'], mx: ['smart', 'plain', BLACK], md: ['ski', 'plain', BLACK],
  mc: ['down', 'plain', '#c9ccd4'], me: ['track', 'letters', BLACK, WHITE], ma: ['wide', 'plain', '#d42f36'],
  nl: ['ski', 'outer', '#28335f', '#f47c2c'], nz: ['ski', 'plain', '#26262d'], ng: ['wide', 'pockets', '#23864c', WHITE], mk: ['ski', 'plain', '#2b3358'],
  no: ['wide', 'plain', '#3f5b90'], pk: ['wide', 'letters', '#175a42', WHITE], ph: ['ski', 'plain', '#2a52be'], pl: ['ski', 'plain', '#a9b0cc'],
  pt: ['ski', 'plain', '#26283a'], pr: ['ski', 'plain', RED], ro: ['ski', 'plain', '#2b3358'], sm: ['ski', 'plain', '#2a3a68'],
  rs: ['ski', 'plain', '#2a3056'], sg: ['ski', 'plain', BLACK], sk: ['ski', 'plain', BLACK],
  si: ['ski', 'plain', '#27396e'], za: ['ski', 'plain', WHITE], es: ['ski', 'plain', '#d42f34'], se: ['ski', 'stripe', '#28376b', '#f9cf35', '#28376b'],
  ch: ['ski', 'knees', WHITE, '#7d828c'], tw: ['ski', 'plain', BLACK], th: ['ski', 'stripe', '#2b48b0', WHITE, '#2b48b0'], tt: ['ski', 'plain', RED],
  tr: ['track', 'plain', BLACK], ua: ['ski', 'plain', '#2f72cc'], ae: ['smart', 'plain', '#cfc3a8'], us: ['smart', 'plain', '#f0e8d6'],
  uy: ['ski', 'plain', '#eeece6'], uz: ['track', 'plain', '#a9b8ea'], ve: ['track', 'letters', '#2456b8', WHITE],
}
const GUESSES: typeof LIST = {
  mn: ['wide', 'plain', '#27306a'], sa: ['smart', 'plain', '#4a4038'],
  dz: ['track', 'stripe', GREEN, WHITE, GREEN], as: ['ski', 'stripe', NAVY, RED, WHITE], by: ['ski', 'cuffs', WHITE, GREEN], bm: ['ski', 'stripe', NAVY, RED, NAVY],
  vg: ['ski', 'stripe', NAVY, GREEN, YELLOW], cm: ['track', 'stripe', GREEN, YELLOW, RED], ky: ['track', 'stripe', NAVY, RED, WHITE], cr: ['ski', 'stripe', NAVY, WHITE, RED],
  dm: ['ski', 'stripe', BLACK, GREEN, YELLOW], eg: ['track', 'stripe', BLACK, RED, WHITE], sz: ['track', 'stripe', BLUE, YELLOW, RED], et: ['track', 'stripe', GREEN, YELLOW, RED],
  fj: ['ski', 'cuffs', WHITE, SKY], gh: ['track', 'stripe', BLACK, YELLOW, GREEN], gu: ['ski', 'stripe', NAVY, RED, NAVY], gt: ['ski', 'cuffs', WHITE, '#5fb0dc'],
  hn: ['ski', 'stripe', '#2f6fb0', WHITE, '#2f6fb0'], kp: ['ski', 'stripe', NAVY, RED, WHITE], kr: ['ski', 'cuffs', '#f3ead9', '#2f55b0'], np: ['ski', 'stripe', '#2c4aa5', '#c7283f', WHITE],
  py: ['track', 'stripe', BLUE, RED, WHITE], pe: ['ski', 'stripe', WHITE, RED, WHITE], ru: ['ski', 'steps', NAVY, WHITE, RED], sn: ['track', 'stripe', GREEN, YELLOW, RED],
  tj: ['track', 'stripe', GREEN, WHITE, RED], tl: ['ski', 'stripe', BLACK, YELLOW, RED], tg: ['track', 'stripe', GREEN, YELLOW, RED], to: ['ski', 'stripe', WHITE, RED, WHITE],
  vi: ['track', 'stripe', BLUE, YELLOW, BLUE], zw: ['track', 'stripe', BLACK, YELLOW, GREEN],
}
const read = (list: typeof LIST, guess: boolean) => Object.entries(list).map(([code, [cut, design, a, b = a, c = a]]): [string, Legs] => [code, { cut, design, a, b, c, guess }])
export const LEGS: Record<string, Legs> = Object.fromEntries([...read(LIST, false), ...read(GUESSES, true)])
/** Countries with a jacket and no trousers, or the other way round, for checking. */
export const legless = () => [...Object.keys(NATIONS).filter((c) => !LEGS[c]), ...Object.keys(LEGS).filter((c) => !NATIONS[c])]

export const legUniforms = (blank: THREE.Texture) => ({ uLegs: { value: 0 }, uLegC: { value: new THREE.Color() }, uLegFlag: { value: blank } })
/** Designs of the trousers come after a hundred: below it they are those of the jackets. */
export function trouserKit(m: THREE.ShaderMaterial, code: string | null, flag: THREE.Texture) {
  const legs = code ? LEGS[code] : null
  const own = LEG_DESIGNS.indexOf(legs?.design as never)
  m.uniforms.uLegs.value = legs ? (own >= 0 ? 100 + own : DESIGNS.indexOf(legs.design as Design) + 1) : 0
  if (legs) m.uniforms.uLegC.value.set(legs.c)
  m.uniforms.uLegFlag.value = flag
}
const id = (d: (typeof LEG_DESIGNS)[number]) => 100 + LEG_DESIGNS.indexOf(d)
/** h: from the ankle (0) to the hip (1). outside: 1 on the outside of the leg, -1 between the legs. */
export const LEG_GLSL = /* glsl */ `
uniform int uLegs;
uniform vec3 uLegC;
uniform sampler2D uLegFlag;
vec3 trouser(vec3 p, float h, float outside, vec3 a, vec3 b, vec3 c) {
  if (uLegs < 100) return kit(uLegs, p, true, a, b, c);
  if (uLegs == ${id('stripe')}) return outside > 0.93 ? b : outside > 0.8 ? c : a;
  if (uLegs == ${id('cuffs')}) return h < 0.32 ? b : a;
  if (uLegs == ${id('steps')}) return h < 0.3 ? c : h < 0.58 ? b : a;
  if (uLegs == ${id('knees')}) return h > 0.36 && h < 0.6 && normalize(p.xz).y < 0.2 ? b : a;
  if (uLegs == ${id('outer')}) return h < 0.78 && outside > 0.1 ? b : a;
  if (uLegs == ${id('pockets')}) return h > 0.56 && h < 0.74 && outside > 0.72 ? b : a;
  if (uLegs == ${id('letters')}) return h > 0.24 && h < 0.5 && outside > 0.8 && fract(h / 0.065) < 0.62 ? b : a;
  return a;
}
`
