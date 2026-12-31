import type { Build } from '../builds'
import { ball, box, tube, type P3, type Piece, type Slot } from '../cloth'
import { PATCH } from '../kits'
import { NATIONS, type Cloth, type Nation } from '../nations'
import type { Cut } from './jackets'

const smooth = { puffs: 0, swell: 0, arm: 0, band: true, opens: 'edge' } as const
/** The eight ways a team jacket is cut. All of them end at the hips, even the ones that are coats in real life. */
const CUTS: Record<Cloth, Cut> = {
  shell: { ...smooth, grow: 1.02, hem: 0.07, flare: 1, sleeve: 1.05 },
  down: { grow: 1.14, hem: 0.06, flare: 0.98, puffs: 3, swell: 0.13, sleeve: 1.22, arm: 2, band: true, opens: 'edge' },
  long: { grow: 1.12, hem: 0.13, flare: 1.03, puffs: 4, swell: 0.09, sleeve: 1.18, arm: 2, band: true, opens: 'edge' },
  wool: { ...smooth, grow: 1.06, hem: 0.13, flare: 1.08, sleeve: 1.12 },
  knit: { ...smooth, grow: 1.05, hem: 0.045, flare: 0.96, sleeve: 1.1 },
  track: { ...smooth, grow: 0.99, hem: 0.05, flare: 0.98, sleeve: 1.02 },
  robe: { ...smooth, grow: 1.07, hem: 0.14, flare: 1.14, sleeve: 1.2, opens: undefined },
  cape: { ...smooth, grow: 1.2, hem: 0.14, flare: 1.2, sleeve: 1.34 },
}
const SLOT: Record<string, Slot> = { a: 'jacket', b: 'jacket2', c: 'jacket3', w: 'white', k: 'dark' }
const COLLARS: Record<Cloth, [top: number, bottom: number, high: number]> = { shell: [0.13, 0.15, 0.11], down: [0.15, 0.17, 0.13], long: [0.15, 0.17, 0.13], wool: [0.17, 0.15, 0.09], knit: [0.13, 0.15, 0.08], track: [0.125, 0.14, 0.1], robe: [0.12, 0.14, 0.12], cape: [0.14, 0.16, 0.11] }

/** A belt goes under the flag on the back. */
const FLAG_GAP = 1.1
const made = new Map<string, Cut>()
/** The cut of one country: team:it. */
export function teamCut(item: string): Cut {
  let cut = made.get(item)
  if (!cut) {
    const nation = NATIONS[item.slice(5)]
    const [collar, zip, upper, lower, cuff, hem] = [...nation.parts].map((k) => SLOT[k])
    cut = { ...CUTS[nation.cut], team: nation, collar: [...COLLARS[nation.cut], collar], slots: { zip, upper, lower, cuff, hem } }
    made.set(item, cut)
  }
  return cut
}

/** What the tailor hands over to finish the front and the back. */
export interface Bench {
  p: Piece
  b: Build
  /** Half the opening in front, 0 when closed. */
  gap: number
  /** How deep the jacket is at the chest. */
  top: number
  strip: (from: number, to: number, a: number, w: number, slot: Slot, out?: number) => void
  on: (a: number, y: number, out?: number) => P3
  hood: (inner: Slot) => void
  /** The back of a hood, lying on the shoulders. */
  hang: (slot: Slot) => void
}
/** Pockets, hoods, toggles, sashes. */
export function trimTeam({ cut, bits }: Nation, { p, b: { rise }, gap, top, strip, on, hood, hang }: Bench) {
  const has = (k: string) => bits.includes(k)
  if (has('h') || has('H')) { hood(has('H') ? 'jacket2' : 'jacket'); hang(has('H') ? 'jacket2' : 'jacket') }
  if (has('u')) p.add(ball, 'white', [0, rise + 0.06, 0], [top * 1.25, 0.07, top * 1.05])
  if (has('b')) { for (const s of [-1, 1]) strip(rise * 0.36, rise * 0.45, (s * (Math.PI - FLAG_GAP / 2 + gap)) / 2, Math.PI - FLAG_GAP / 2 - gap, 'jacket2'); if (!gap) p.add(box, 'dark', on(0, rise * 0.4, 1.06), [0.05, 0.05, 0.02]) }
  if (cut !== 'robe') for (const s of [-1, 1]) {
    const a = s * (gap ? 1.02 : 0.7)
    if (cut === 'wool' || cut === 'cape') p.add(box, 'jacket', on(a, rise * 0.2, 1.02), [0.115, 0.045, 0.03], [0, -a, 0], 6)
    else p.add(box, 'dark', on(a, rise * 0.2, 1.03), [0.018, 0.12, 0.05], [0, -a, s * 0.4])
  }
  // Wooden toggles on loops of cord.
  if (cut === 'wool' && !gap) for (const y of [0.08, 0.34, 0.6]) p.add(box, 'metal', on(0, rise * y, 1.07), [0.1, 0.014, 0.014]).add(box, 'dark', on(0.16, rise * y, 1.08), [0.045, 0.024, 0.024])
  if (cut === 'robe') {
    // The right side goes over the left, all the way down to the sash.
    for (let i = 0; i < 6; i++) strip(rise * (0.92 - i * 0.1), rise * (1.03 - i * 0.1), 0.16 - i * 0.16, 0.34, 'jacket2', 1.075)
    strip(rise * 0.31, rise * 0.43, 0, Math.PI * 2 - FLAG_GAP, 'jacket3', 1.06)
    p.add(box, 'metal', on(0, rise * 0.37, 1.1), [0.07, 0.05, 0.02])
  }
}

/** Cuffs and the flag on the arm. upper and lower are one long and stretched between the joints. */
export function trimSleeve({ cut, design }: Nation, upper: Piece, lower: Piece, side: number, u: number, l: number, cuff: Slot) {
  if (design === 'ribs') [['jacket2', 0.26], ['white', 0.335], ['jacket3', 0.41]].forEach(([slot, y]) => lower.add(tube(l * 1, l * 1.03, 0.078, 9), slot as Slot, [0, y as number, 0]))
  else if (cuff !== 'jacket') lower.add(tube(l * (cut === 'robe' ? 1.14 : 1), l * (cut === 'robe' ? 1.16 : 1.04), cut === 'robe' ? 0.24 : 0.16, 9), cuff, [0, 0.35, 0])
  upper.add(box, 'badge', [side * u, 0, 0], [0.034, PATCH.h, PATCH.w], [0, 0, 0], 6)
}
