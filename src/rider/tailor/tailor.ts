import type { BufferGeometry } from 'three'
import type { Build } from '../builds'
import { box, Piece, type Dyes, type Slot, type Weave } from '../cloth'
import { RAILS, type Look, type RailId, type Swatches } from '../wardrobe'
import { braces, depth, JACKETS, jacket, seat, sleeve, TROUSERS, trousers } from './body'
import { blades, HATS } from './hats'
import { head } from './head'
import { pack } from './packs'
import { foot, shaft } from './feet'
import { glove } from './hands'
import { wing } from './wings'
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
  boardBoots: BufferGeometry
  skiBoots: BufferGeometry
  /** What turns on top of the head. */
  spinner: BufferGeometry | null
  /** The end of a scarf or cape that flies behind: its width at both ends. */
  tail: [from: number, to: number] | null
  /** How far the jacket sticks out at the back. */
  back: number
}

/** Where the ankles are above the snow, inside the boots, and how long a shin and a thigh are. */
export const ANKLE = 0.27
export const boneOf = (b: Build) => ((b.hip - ANKLE) / 2) * 1.32

export function cut(b: Build, look: Look): Suit {
  const item = (id: RailId) => look[id][0]
  const pair = (make: (i: number) => Piece): Pair => [make(0).cut(), make(1).cut()]
  const back = depth(b, item('jacket'))

  const torso = new Piece(0)
  jacket(torso, b, item('jacket'))
  if (item('trousers') === 'bib') braces(torso, b, back)
  neck(torso, b, item('extra'), back)
  const hips = new Piece(1)
  seat(hips, b, item('trousers'))
  const top = new Piece(6)
  head(top, b.head, item('head'), item('hair'), item('eyes'), item('ears') === 'buds')
  const load = new Piece(1)
  pack(load, item('pack'))
  flag(load, item('extra'))
  const spinner = new Piece(6)
  if (item('head') === 'propeller') blades(spinner, b.head)

  const legs = [0, 1].map((i) => {
    const [shin, thigh] = [new Piece(2 + i), new Piece(2 + i)]
    trousers(shin, thigh, b, item('trousers'))
    shaft(shin, b.boot, item('boots'), boneOf(b))
    return [shin.cut(), thigh.cut()]
  })
  const arms = [0, 1].map((i) => {
    const [upper, lower] = [new Piece(4 + i), new Piece(4 + i)]
    sleeve(upper, lower, b, item('jacket'))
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
    torso: torso.cut(), seat: hips.cut(), head: top.cut(), pack: load.empty ? null : load.cut(),
    shins: [legs[0][0], legs[1][0]], thighs: [legs[0][1], legs[1][1]], uppers: [arms[0][0], arms[1][0]], lowers: [arms[0][1], arms[1][1]],
    wings: item('pack') === 'wings' ? pair((i) => { const p = new Piece(1); wing(p, i ? 1 : -1); return p }) : null,
    gloves: pair((i) => { const p = new Piece(4 + i); glove(p, b, item('gloves'), i ? 1 : -1); return p }),
    boardBoots: board.cut(), skiBoots: ski.cut(), spinner: spinner.empty ? null : spinner.cut(), tail: TAILS[item('extra')] ?? null, back,
  }
}

/** The colours of an outfit, and the pattern each one is laid on in. */
export function paints(look: Look): [Dyes, Partial<Record<Slot, Weave>>] {
  const dyes = { metal: '#f6e7c8', white: '#fff6e6', dark: '#2b2440' } as Dyes
  for (const id of Object.keys(RAILS) as RailId[]) {
    const [, main, second] = look[id]
    const rail: { main: Swatches; second: Swatches } = RAILS[id]
    if (id !== 'ears') {
      dyes[id] = rail.main[main].hex
      dyes[`${id}2`] = rail.second[second].hex
    }
  }
  dyes.skin = dyes.hair2
  const item = (id: RailId) => look[id][0]
  // The pattern somebody chose, or the one the item was made with.
  const weave = (id: RailId, own?: Weave): Weave => { const w = look[id][3]; return w && w !== 'own' ? (w as Weave) : own ?? 'plain' }
  return [dyes, {
    jacket: weave('jacket', JACKETS[item('jacket')].weave), trousers: weave('trousers', TROUSERS[item('trousers')].weave), head: weave('head', HATS[item('head')]),
    pack: weave('pack'), extra: weave('extra', EXTRAS[item('extra')]?.weave), gloves: item('gloves') === 'oven' ? 'dots' : 'plain', eyes2: 'lens',
  }]
}
