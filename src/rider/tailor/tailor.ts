import { Color, type BufferGeometry } from 'three'
import type { Build } from '../builds'
import { box, Piece, tube, type Dyes, type P3, type Slot, type Weave } from '../cloth'
import { LEGS } from '../legs'
import { cutName, NATIONS, nationOf } from '../nations'
import { RAILS, type Look, type RailId, type Swatches } from '../wardrobe'
import type { Layer } from '../drape'
import { braces, legRoom, seat, TROUSERS, trousers } from './body'
import { bulbs, trinket } from './extras'
import { blades, HATS } from './hats'
import { head } from './head'
import { depth, front, girth, hasShirt, hems, cutOf, jacket, sleeve, type Top } from './jackets'
import { rollNeck, SHIRTS, shirt } from './shirts'
import { pole } from './poles'
import { pack, straps } from './packs'
import { foot, shaft } from './feet'
import { glove } from './hands'
import { wing } from './wings'
import { collar, knot, player } from './wires'
import { EXTRAS, flag, neck, TAILS } from './small'

type Pair = [left: BufferGeometry, right: BufferGeometry]
/** A whole outfit cut to size: one shape for every rigid piece of the rider. */
export interface Suit {
  torso: BufferGeometry
  seat: BufferGeometry
  head: BufferGeometry
  /** Null when there is nothing on the back. */
  pack: BufferGeometry | null
  /** Wings turn at the shoulder, so they aren't part of the pack. */
  wings: Pair | null
  shins: Pair
  thighs: Pair
  uppers: Pair
  lowers: Pair
  gloves: Pair
  /** Null for empty hands. */
  poles: Pair | null
  boardBoots: BufferGeometry
  skiBoots: BufferGeometry
  /** What turns on top of the head. */
  spinner: BufferGeometry | null
  /** The end of a scarf or cape that flies behind: its width at both ends. */
  tail: [from: number, to: number] | null
  /** How far the jacket sticks out at the back. */
  back: number
  /** What hangs over the trousers, how much room the legs need under it, and how wide the body is for its depth. */
  hems: Layer[]
  legs: [hip: number, knee: number]
  wide: number
  /** Little lamps on the chest and back. */
  bulbs: P3[]
  /** Where the cords of earbuds meet, and where they cross the collar: left, right. */
  cords: { meet: P3; collar: [P3, P3] } | null
}

/** Where the ankles are above the snow, inside the boots, and how long a shin and a thigh are. */
export const ANKLE = 0.27
export const boneOf = (b: Build) => ((b.hip - ANKLE) / 2) * 1.32

export function cut(b: Build, look: Look): Suit {
  const item = (id: RailId) => (id === 'trousers' ? cutName(look.trousers) : look[id][0])
  const pair = (make: (i: number) => Piece): Pair => [make(0).cut(), make(1).cut()]
  const top: Top = { jacket: cutName(look.jacket), open: look.jacket[4] === 'open' && !!cutOf(cutName(look.jacket))?.opens, shirt: item('shirt') }
  const [back, chest] = [depth(b, top), front(b, top)]

  const torso = new Piece(0)
  if (hasShirt(top)) shirt(torso, b, top.shirt)
  if (cutOf(top.jacket)) jacket(torso, b, top, !['none', 'hip'].includes(item('pack')))
  torso.add(tube(0.064, 0.076, 0.25, 12), 'skin', [0, b.rise + 0.112, -0.046], [1, 1, 1], [-0.16, 0, 0], 6)
  rollNeck(torso, b, top.shirt)
  const bib = item('trousers') === 'bib'
  if (bib) braces(torso, b, hasShirt(top) ? chest : back)
  if (item('trousers') === 'leder') braces(torso, b, hasShirt(top) ? chest : back, true)
  trinket(torso, b, item('extra'), chest, back, look.extra[4])
  straps(torso, b, item('pack'), girth(b, top))
  neck(torso, b, item('extra'), back)
  if (item('ears') === 'wired') player(torso, b, chest, back)
  const hips = new Piece(1)
  seat(hips, b, item('trousers'))
  const skull = new Piece(6)
  head(skull, b.head, { hat: item('head'), hair: item('hair'), beard: item('beard'), eyes: item('eyes'), ears: item('ears'), warmer: item('extra') === 'warmer' })
  const load = new Piece(1)
  pack(load, item('pack'))
  flag(load, item('extra'))
  const spinner = new Piece(6)
  if (item('head') === 'propeller') blades(spinner, b.head)

  const legs = [0, 1].map((i) => {
    const [shin, thigh] = [new Piece(2 + i), new Piece(2 + i)]
    trousers(shin, thigh, b, item('trousers'), i ? 1 : -1)
    shaft(shin, b.boot, item('boots'), boneOf(b))
    return [shin.cut(), thigh.cut()]
  })
  const arms = [0, 1].map((i) => {
    const [upper, lower] = [new Piece(4 + i), new Piece(4 + i)]
    sleeve(upper, lower, b, top, i ? 1 : -1)
    return [upper.cut(), lower.cut()]
  })

  const board = new Piece(0)
  for (const s of [-1, 1]) {
    const x = s * b.stance
    // Toes a little outwards, the way people stand on a snowboard.
    const yaw = s * -0.24
    foot(board, b.boot, item('boots'), [x, 0, 0.02], yaw)
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)]
    const put = (z: number): [x: number, z: number] => [x + sin * z, 0.02 + cos * z]
    // The binding: a back plate you lean on, a base, and a strap over the toes.
    const [back, toe] = [put(0.165), put(-0.15)]
    board.add(box, 'dark', [back[0], 0.24, back[1]], [0.15, 0.24, 0.03], [0.14, yaw, 0], 1).add(box, 'dark', [toe[0], 0.215, toe[1]], [0.2, 0.05, 0.05], [-0.4, yaw, 0], 1)
  }
  const ski = new Piece(0)
  foot(ski, b.boot, item('boots'), [0, -0.02, 0])
  ski.add(box, 'dark', [0, 0.11, -0.235], [0.13, 0.05, 0.06], [0, 0, 0], 1).add(box, 'dark', [0, 0.13, 0.17], [0.13, 0.09, 0.05], [0, 0, 0], 1)
  return {
    torso: torso.cut(), seat: hips.cut(), head: skull.cut(), pack: load.empty ? null : load.cut(),
    shins: [legs[0][0], legs[1][0]], thighs: [legs[0][1], legs[1][1]], uppers: [arms[0][0], arms[1][0]], lowers: [arms[0][1], arms[1][1]],
    wings: item('pack') === 'wings' ? pair((i) => { const p = new Piece(1); wing(p, i ? 1 : -1); return p }) : null,
    gloves: pair((i) => { const p = new Piece(4 + i); glove(p, b, item('gloves'), i ? 1 : -1); return p }),
    poles: item('poles') === 'none' ? null : pair((i) => { const p = new Piece(6); pole(p, item('poles'), i ? 1 : -1); return p }),
    boardBoots: board.cut(), skiBoots: ski.cut(), spinner: spinner.empty ? null : spinner.cut(), tail: TAILS[item('extra')] ?? null, back, bulbs: item('extra') === 'lights' ? bulbs(b, chest, back) : [],
    hems: hems(b, top, bib), legs: legRoom(b, item('trousers')), wide: b.chest[0] / b.chest[1],
    cords: item('ears') === 'wired' ? { meet: knot(b, chest), collar: [collar(b, hasShirt(top) ? chest : back, -1), collar(b, hasShirt(top) ? chest : back, 1)] } : null,
  }
}

/** The colours of an outfit, and the pattern each one is laid on in. */
export function paints(look: Look): [Dyes, Partial<Record<Slot, Weave>>] {
  const dyes = { metal: '#f6e7c8', white: '#fff6e6', dark: '#2b2440' } as Dyes
  for (const id of Object.keys(RAILS) as RailId[]) {
    // A beard has the colour of the hair.
    if (id === 'beard') continue
    const [, main, second] = look[id]
    const rail: { main: Swatches; second: Swatches } = RAILS[id]
    dyes[id] = rail.main[main].hex
    dyes[`${id}2`] = rail.second[second].hex
  }
  // A country brings its own colours.
  const nation = nationOf(look.jacket)
  if (nation) ({ a: dyes.jacket, b: dyes.jacket2, c: dyes.jacket3 } = NATIONS[nation])
  const legs = nationOf(look.trousers)
  if (legs) ({ a: dyes.trousers, b: dyes.trousers2 } = LEGS[legs])
  dyes.trousers3 = dyes.trousers
  dyes.badge = dyes.legFlag = dyes.white
  dyes.jacket3 ??= dyes.jacket2
  dyes.skin = dyes.hair2
  dyes.wire = dyes.dark
  ;[dyes.bulb, dyes.bulb2, dyes.bulb3] = [dyes.extra, dyes.extra2, dyes.white]
  // Hair cut shorter and shorter, until it is skin.
  for (const [slot, k] of [['fade', 0.12], ['fadeMid', 0.32], ['fadeLow', 0.55], ['fadeEnd', 0.78]] as const) dyes[slot] = `#${new Color(dyes.hair).lerp(new Color(dyes.skin), k).getHexString()}`
  const item = (id: RailId) => look[id][0]
  // The pattern somebody chose, or the one the item was made with.
  const weave = (id: RailId, own?: Weave): Weave => { const w = look[id][3]; return w && w !== 'own' ? (w as Weave) : own ?? 'plain' }
  return [dyes, {
    jacket: nation ? 'plain' : weave('jacket', cutOf(item('jacket'))?.weave), shirt: weave('shirt', SHIRTS[item('shirt')].weave), trousers: legs ? 'plain' : weave('trousers', TROUSERS[item('trousers')].weave), head: weave('head', HATS[item('head')]),
    pack: weave('pack'), poles: item('poles') === 'candy' ? 'stripes' : 'plain', extra: weave('extra', EXTRAS[item('extra')]?.weave), gloves: item('gloves') === 'oven' ? 'dots' : item('gloves') === 'knitted' ? 'stripes' : 'plain', eyes2: 'lens',
  }]
}
