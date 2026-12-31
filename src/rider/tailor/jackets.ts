import type { Build } from '../builds'
import { arc, ball, bead, box, padded, tube, type Piece, type Slot, type Weave } from '../cloth'
import type { Layer } from '../drape'
import type { Nation } from '../nations'
import { shirtDepth, SHIRTS, shirtSleeve } from './shirts'
import { teamCut, trimSleeve, trimTeam } from './teams'

/** How a jacket is cut. Numbers are shares of the body, so it fits every build. */
export interface Cut {
  grow: number
  /** How far it hangs below the waist, in metres, and how much it flares. */
  hem: number
  flare: number
  puffs: number
  swell: number
  sleeve: number
  /** Puffs on each half of the sleeve, and whether it ends in a knitted cuff. */
  arm: number
  cuff?: boolean
  /** Sleeves of another colour, or the ones of the shirt. */
  arms?: 'jacket2' | 'shirt'
  weave?: Weave
  /** Another colour along the bottom. */
  band?: boolean
  /** Can be worn open. Wide lapels, or a plain edge. */
  opens?: 'lapels' | 'edge'
  collar?: [top: number, bottom: number, high: number, slot: Slot]
  /** The jacket of a national team, and which of its colours goes where. */
  team?: Nation
  slots?: Record<'zip' | 'upper' | 'lower' | 'cuff' | 'hem', Slot>
}
const plain = { puffs: 0, swell: 0, sleeve: 1.02, arm: 0 }
const JACKETS: Record<string, Cut> = {
  shell: { grow: 1, hem: 0.07, flare: 1.0, puffs: 3, swell: 0.05, sleeve: 1, arm: 1, band: true, opens: 'edge', collar: [0.13, 0.15, 0.1, 'jacket'] },
  puffer: { grow: 1.15, hem: 0.05, flare: 0.98, puffs: 3, swell: 0.14, sleeve: 1.22, arm: 2, weave: 'yoke', opens: 'edge', collar: [0.15, 0.17, 0.13, 'jacket'] },
  parka: { grow: 1.06, hem: 0.19, flare: 1.06, puffs: 0, swell: 0, sleeve: 1.1, arm: 0, band: true, opens: 'edge' },
  jumper: { grow: 0.97, hem: 0.06, flare: 0.98, puffs: 0, swell: 0, sleeve: 0.94, arm: 0, cuff: true, weave: 'stripes', band: true, collar: [0.125, 0.14, 0.12, 'jacket2'] },
  vest: { grow: 1.1, hem: 0.04, flare: 0.98, puffs: 3, swell: 0.12, sleeve: 1, arm: 0, arms: 'shirt', opens: 'edge', collar: [0.14, 0.16, 0.12, 'jacket2'] },
  tails: { ...plain, grow: 1, hem: 0.02, flare: 1, sleeve: 0.95, cuff: true, opens: 'lapels', collar: [0.13, 0.15, 0.09, 'jacket2'] },
  holiday: { ...plain, grow: 1.02, hem: 0.07, flare: 1.03, sleeve: 1.12, weave: 'flowers', opens: 'edge', collar: [0.17, 0.14, 0.07, 'jacket'] },
  moo: { ...plain, grow: 1.14, hem: 0.06, flare: 1, sleeve: 1.18, weave: 'patches' },
  dino: { ...plain, grow: 1.14, hem: 0.06, flare: 1, sleeve: 1.18 },
  bomber: { grow: 1.09, hem: 0.03, flare: 0.94, puffs: 0, swell: 0, sleeve: 1.14, arm: 1, cuff: true, band: true, opens: 'edge', collar: [0.13, 0.15, 0.07, 'jacket2'] },
  denim: { ...plain, grow: 1, hem: 0.03, flare: 0.98, opens: 'edge', collar: [0.18, 0.14, 0.07, 'jacket'] },
  biker: { ...plain, grow: 1.01, hem: 0.03, flare: 0.98, band: true, opens: 'lapels', collar: [0.16, 0.14, 0.08, 'jacket'] },
  varsity: { ...plain, grow: 1.05, hem: 0.04, flare: 0.96, sleeve: 1.1, arms: 'jacket2', band: true, opens: 'edge', collar: [0.13, 0.15, 0.06, 'jacket2'] },
  hoodie: { ...plain, grow: 1.03, hem: 0.06, flare: 0.98, sleeve: 1.08, cuff: true, band: true, opens: 'edge' },
  track: { ...plain, grow: 0.99, hem: 0.05, flare: 0.98, cuff: true, band: true, opens: 'edge', collar: [0.13, 0.145, 0.1, 'jacket2'] },
  cardigan: { ...plain, grow: 1, hem: 0.08, flare: 1, cuff: true, weave: 'argyle', band: true, opens: 'edge' },
  raincoat: { ...plain, grow: 1.06, hem: 0.27, flare: 1.16, sleeve: 1.16, opens: 'edge', collar: [0.15, 0.15, 0.08, 'jacket'] },
  coat: { ...plain, grow: 1.04, hem: 0.35, flare: 1.14, sleeve: 1.08, opens: 'lapels', collar: [0.18, 0.15, 0.09, 'jacket2'] },
  poncho: { ...plain, grow: 1.2, hem: 0.17, flare: 1.25, arms: 'shirt', weave: 'zigzag', band: true, collar: [0.12, 0.15, 0.08, 'jacket2'] },
}
/** How something is cut, or nothing for no jacket. The team jackets are called team:it and so on. */
export const cutOf = (item: string): Cut | undefined => (item.startsWith('team:') ? teamCut(item) : JACKETS[item])
/** What the hands find at the sides. */
const POCKETS: Record<string, 'zip' | 'flap' | 'welt' | 'patch'> = { shell: 'zip', puffer: 'zip', vest: 'zip', track: 'zip', biker: 'zip', parka: 'flap', raincoat: 'flap', coat: 'flap', bomber: 'welt', varsity: 'welt', denim: 'welt', tails: 'welt', cardigan: 'patch', moo: 'patch' }
/** Half the opening of an open jacket, as an angle from the front. */
const GAP = 0.5
/** What is worn on top: which jacket, whether it is open, and the shirt under it. */
export interface Top { jacket: string; open: boolean; shirt: string }

/** How far the clothes stick out at the back, for what hangs on them. */
export const depth = (b: Build, { jacket }: Top) => b.chest[1] * (cutOf(jacket)?.grow ?? 0) || shirtDepth(b)
/** The same in front, where an open jacket shows the shirt. */
export const front = (b: Build, top: Top) => (top.jacket === 'none' || top.open ? shirtDepth(b) : depth(b, top))
export const hasShirt = ({ jacket, open }: Top) => jacket === 'none' || open

/** What hangs loose over the trousers. tucked: they go over it, or stick out under it. */
export function hems(b: Build, top: Top, tucked: boolean): Layer[] {
  const list: Layer[] = []
  const c = cutOf(top.jacket)
  if (c && !(tucked && c.hem < 0.15 && !top.open)) list.push({
    slot: 'jacket', r: b.hem[1] * 1.045 * c.grow, long: c.hem, flare: c.flare, gap: top.open ? GAP : 0, swell: c.puffs && c.swell > 0.1 ? c.swell : 0,
    band: c.slots ? (c.team!.design === 'ribs' ? undefined : c.slots.hem) : c.band ? 'jacket2' : undefined, trim: top.open ? c.slots?.zip ?? 'jacket2' : c.opens !== 'edge' ? undefined : top.jacket === 'bomber' ? 'metal' : c.slots?.zip ?? 'jacket2',
  })
  if (hasShirt(top) && !tucked && !SHIRTS[top.shirt].tucked) list.push({ slot: 'shirt', r: b.hem[1] * 0.95, long: 0.05, flare: 0.98, gap: 0 })
  return list
}

/** The outline of what is worn on top, from the hips to the neck: [height, half its depth]. */
const outline = ({ rise, chest, hem }: Build, { jacket: item }: Top): [number, number][] => {
  const k = cutOf(item)?.grow
  const [top, low] = k ? [chest[1] * k, hem[1] * 1.02 * k] : [chest[1] * 0.92, hem[1] * 0.93]
  return [[0, low], [rise * 0.3, low], [rise * 0.75, top], ...(k ? [[rise + 0.02, top * 0.86], [rise + 0.1, 0.09]] : [[rise + 0.01, top * 0.84], [rise + 0.07, 0.1]]) as [number, number][]]
}
/** Half the depth of the body at any height, padding included, for things that lie flat on it. */
export function girth(b: Build, top: Top) {
  const rings = outline(b, top)
  const puff = 1 + (cutOf(top.jacket)?.swell ?? 0) * 0.4
  return (y: number) => {
    const i = Math.max(1, Math.min(rings.length - 1, rings.findIndex(([h]) => h >= y)))
    const [[y0, r0], [y1, r1]] = [rings[i - 1], rings[i]]
    return (r0 + (r1 - r0) * Math.max(0, Math.min(1, (y - y0) / (y1 - y0)))) * puff
  }
}

export function jacket(p: Piece, b: Build, { jacket: item, open }: Top, loaded: boolean) {
  const c = cutOf(item)!
  const { rise, chest, hem } = b
  const wide = chest[0] / chest[1]
  const [top, low] = [chest[1] * c.grow, hem[1] * 1.02 * c.grow]
  const gap = open ? GAP : 0
  p.add(padded([[0, low], [rise * 0.3, low], [rise * 0.75, top], [rise + 0.02, top * 0.86], [rise + 0.1, 0.09]], c.puffs, c.swell, 12, gap), 'jacket', [0, 0, 0], [wide, 1, 1])
  /** Lies on the jacket from one height to another, a part of the way round. */
  const strip = (from: number, to: number, a: number, w: number, slot: Slot, out = 1.03) => p.add(arc([from, ...[0.3, 0.5, 0.75].map((k) => k * rise).filter((y) => y > from && y < to), to].map((y) => [y, wideAt(y) * out * (1 + c.swell * 0.4)]), a, w), slot, [0, 0, 0], [wide, 1, 1])
  const wideAt = (y: number) => (y < rise * 0.3 ? low : y < rise * 0.75 ? low + ((top - low) * (y - rise * 0.3)) / (rise * 0.45) : top * (1 - (0.14 * (y - rise * 0.75)) / (rise * 0.25)))
  /** A place on it: how far round from the front, how high. */
  const on = (a: number, y: number, out = 1.02): [number, number, number] => [-Math.sin(a) * wideAt(y) * wide * out, y, -Math.cos(a) * wideAt(y) * out]
  if (open) for (const s of [-1, 1]) {
    strip(0.01, rise * 0.98, s * (gap + 0.07), 0.17, c.slots?.zip ?? 'jacket2')
    if (c.opens === 'lapels') strip(rise * 0.5, rise * 0.98, s * (gap + 0.16), 0.36, 'jacket2', 1.05)
  } else if (c.opens === 'lapels') for (const s of [-1, 1]) strip(rise * 0.62, rise * 0.98, s * 0.24, 0.34, 'jacket2')
  else if (c.opens) strip(0.01, rise * 0.96, 0.12, 0.24, item === 'biker' || item === 'bomber' ? 'metal' : c.slots?.zip ?? 'jacket2')
  if (c.collar) p.add(tube(c.collar[0], c.collar[1], c.collar[2], 12, gap * 1.3), c.collar[3], [0, rise + 0.1, -0.02])
  const hood = (inner: Slot) => p.add(ball, inner, [0, rise + 0.06, top * 0.72], [0.215, 0.09, 0.15], [0.25, 0, 0])
  // With a pack on, the hood lies on top of it.
  // A team jacket has its letters under the hood, so that one is smaller.
  const hang = (slot: Slot = 'jacket') => { if (!loaded) p.add(ball, slot, [0, rise - (c.team ? -0.02 : 0.02), top * 0.88], [0.17, c.team ? 0.09 : 0.12, 0.1], [0.25, 0, 0]) }
  const buttons = (slot: Slot, a = gap ? gap + 0.06 : 0, rows = [0.1, 0.35, 0.6]) => { for (const y of rows) p.add(ball, slot, on(a, rise * y, 1.05), [0.02, 0.02, 0.016]) }
  if (c.team) trimTeam(c.team, { p, b, gap, top, strip, on, hood, hang })
  // Small things, all the way round: pockets in front, something at the neck or the waist behind.
  const kind = POCKETS[item]
  if (kind) for (const s of [-1, 1]) {
    const a = s * (open ? 1.02 : 0.68)
    const put = (y: number, size: [number, number, number], slot: Slot, tilt = 0, part = 0, out = 1.02) => p.add(box, slot, on(a, rise * y, out), size, [0, -a, tilt], part)
    if (kind === 'zip') put(0.2, [0.018, 0.12, 0.07], 'dark', s * 0.4, 0, 1.03)
    if (kind === 'welt') put(0.22, [0.085, 0.02, 0.022], 'jacket2', s * -0.35)
    if (kind === 'flap') { put(0.2, [0.115, 0.045, 0.03], 'jacket', 0, 6); put(0.17, [0.02, 0.02, 0.05], 'jacket2') }
    if (kind === 'patch') { put(0.17, [0.11, 0.1, 0.024], 'jacket', 0, 6); put(0.28, [0.11, 0.018, 0.034], 'jacket2') }
  }
  if (['shell', 'puffer', 'vest', 'track', 'bomber', 'varsity', 'holiday'].includes(item)) p.add(box, 'jacket2', on(Math.PI, rise * 0.9, 1.03), [0.05, 0.022, 0.02])
  if (item === 'holiday') p.add(box, 'jacket', on(open ? 0.95 : 0.6, rise * 0.62, 1.03), [0.085, 0.085, 0.022], [0, open ? -0.95 : -0.6, 0], 6)
  if (item === 'shell' || item === 'puffer') p.add(box, 'jacket2', on(-0.72, rise * 0.66, 1.04), [0.05, 0.03, 0.02], [0, 0.72, 0])
  // Half a belt at the back, on two buttons.
  if (item === 'coat' || item === 'raincoat' || item === 'parka') { p.add(box, 'jacket', on(Math.PI, rise * 0.14, 1.02), [0.24, 0.045, 0.03], [0, 0, 0], 6); for (const s of [-1, 1]) p.add(box, 'metal', [s * 0.09, rise * 0.14, low * 1.1], [0.026, 0.026, 0.026]) }
  if (item === 'parka') { strip(0.06, 0.1, Math.PI, Math.PI * 2 - gap * 2, 'jacket2'); hood('jacket2'); hang() }
  if (item === 'raincoat') { hood('jacket2'); hang(); buttons('jacket2') }
  if (item === 'hoodie') {
    hood('jacket')
    hang()
    for (const s of [-1, 1]) p.add(box, 'white', on(s * (gap + 0.24), rise * 0.72, 1.04), [0.018, 0.13, 0.018])
    if (!open) p.add(box, 'jacket2', on(0, rise * 0.2, 1.02), [0.24, 0.1, 0.03])
  }
  if (item === 'moo') {
    // A hood with small horns, and a tail.
    p.add(ball, 'jacket', [0, rise + 0.02, top * 0.8], [0.19, 0.13, 0.12], [0.25, 0, 0]).add(tube(0.018, 0.018, 0.34, 5), 'jacket', [0, -0.12, low * 1.3], [1, 1, 1], [-0.45, 0, 0]).add(ball, 'jacket2', [0, -0.28, low * 1.3 + 0.08], [0.05, 0.075, 0.05])
    for (const s of [-1, 1]) p.add(tube(0, 0.035, 0.11, 6), 'white', [s * 0.13, rise + 0.13, top * 0.9], [1, 1, 1], [0, 0, s * -0.5])
  }
  if (item === 'dino') {
    // A ribbed belly, plates down the back (a backpack takes their place), and a tail as thick as a leg that turns up at the end.
    strip(0.02, rise * 0.9, 0, 1.25, 'jacket2')
    for (const y of [0.2, 0.42, 0.64]) strip(rise * y, rise * y + 0.018, 0, 1.25, 'jacket', 1.05)
    const plate = (y: number, z: number, high: number, turn: number, x = 0) => p.add(tube(0, 0.11, high, 4), 'jacket2', [x, y, z], [0.75, 1, 1], [turn, 0, 0])
    if (!loaded) for (const [y, high] of [[0.9, 0.17], [0.58, 0.22], [0.26, 0.19]]) plate(rise * y, wideAt(rise * y) + 0.04, high, 1.35)
    for (let i = 0; i < 17; i++) {
      const k = i / 16
      const [x, y, z, r] = [k * k * 0.12, 0.05 - Math.sin(k * 2.5) * 0.24 + k * k * 0.14, low * 0.72 + k * 0.62, 0.13 * (1 - k * 0.7)]
      p.add(bead, 'jacket', [x, y, z], [r, r, r * 1.15])
      if (i % 4 === 2) plate(y + r + 0.02, z, 0.18 - k * 0.07, 0.5 - k * 0.5, x)
    }
  }
  // Two tails that hang behind the knees.
  if (item === 'tails') for (const s of [-1, 1]) p.add(box, 'jacket', [s * 0.09, -0.24, low * 1.25], [0.16, 0.5, 0.035], [-0.14, 0, s * 0.05])
  if (item === 'denim') {
    for (const s of [-1, 1]) p.add(box, 'jacket2', on(s * 0.86, rise * 0.62, 1.01), [0.09, 0.018, 0.03], [0, s * 0.7, 0]).add(box, 'jacket2', on(s * 0.86, rise * 0.5, 1), [0.012, 0.1, 0.03], [0, s * 0.7, s * 0.1])
    strip(rise * 0.7, rise * 0.735, Math.PI, 2.2, 'jacket2')
    buttons('metal')
  }
  if (item === 'biker') {
    if (!open) p.add(box, 'metal', on(-0.3, rise * 0.4, 1.03), [0.018, 0.3, 0.02], [0, 0, 0.28])
    for (const s of [-1, 1]) p.add(box, 'jacket2', [s * 0.17, rise + 0.045, -0.02], [0.14, 0.03, 0.05], [0, 0, s * -0.4]).add(ball, 'metal', on(s * 0.9, rise * 0.3), [0.018, 0.018, 0.018])
  }
  if (item === 'varsity') {
    // An S for whatever it stands for, and a big one on the back.
    for (const [a, k] of [[-0.95, 0.6], [Math.PI, 1.5]]) for (const [dx, dy, w, h] of [[0, 0.07, 0.11, 0.03], [-0.04, 0.035, 0.03, 0.05], [0, 0, 0.11, 0.03], [0.04, -0.035, 0.03, 0.05], [0, -0.07, 0.11, 0.03]]) {
      const [x, y, z] = on(a, rise * 0.55, 1.02)
      p.add(box, 'jacket2', [x + dx * k * (a > 3 ? 1 : 0.8), y + dy * k, z + (a > 3 ? 0 : -dx * k * 0.6)], [w * k, h * k, 0.025], [0, a > 3 ? 0 : 0.8, 0])
    }
    buttons('metal')
  }
  if (item === 'track') strip(rise * 0.5, rise * 0.62, Math.PI, Math.PI * 2 - gap * 2, 'jacket2')
  if (item === 'cardigan') buttons('dark', undefined, [0.05, 0.25, 0.45, 0.65])
  if (item === 'coat') {
    for (const s of [-1, 1]) for (const y of [0.12, 0.4]) p.add(ball, 'metal', on(s * (gap + 0.22), rise * y, 1.03), [0.022, 0.022, 0.018])
    strip(0.05, 0.09, Math.PI, Math.PI * 2 - gap * 2, 'jacket2')
  }
}

/** Both halves of a sleeve, as pieces one unit long that are stretched between two joints. */
export function sleeve(upper: Piece, lower: Piece, b: Build, { jacket: item, shirt }: Top, side: number) {
  const c = cutOf(item)
  if (!c || c.arms === 'shirt') return shirtSleeve(upper, lower, b, shirt)
  const [u, l] = [b.sleeve[0] * c.sleeve, b.sleeve[1] * c.sleeve]
  const slot = c.arms ?? 'jacket'
  upper.add(padded([[-0.6, u * 0.5], [-0.45, u], [0.45, u], [0.62, l * 0.7]], c.arm, c.swell, 9), c.slots?.upper ?? slot)
  lower.add(padded([[-0.62, l * 0.7], [-0.45, l * 1.05], [0.42, l * 0.95]], c.arm, c.swell, 9), c.slots?.lower ?? slot)
  if (c.team) trimSleeve(c.team, upper, lower, side, u, l, c.slots!.cuff)
  if (c.cuff) lower.add(tube(l * 0.98, l * 1.02, 0.26, 9), 'jacket2', [0, 0.33, 0])
  if (item === 'varsity') lower.add(tube(l * 1, l * 1.04, 0.16, 9), 'jacket', [0, 0.36, 0])
  // A tab at the wrist, and patches on the elbows.
  if (['shell', 'parka', 'raincoat', 'coat', 'denim'].includes(item)) lower.add(box, item === 'coat' ? 'metal' : 'jacket2', [side * l * 0.94, 0.33, 0], [0.026, 0.07, item === 'coat' ? 0.025 : 0.06])
  if (item === 'jumper' || item === 'cardigan') lower.add(ball, 'jacket2', [0, -0.36, l * 0.62], [l * 0.5, 0.15, l * 0.5])
  if (item === 'bomber') upper.add(box, 'metal', [side * u * 1.02, 0, 0], [0.022, 0.24, 0.016], [0, 0, 0])
  // Three stripes were taken. Two it is.
  if (item === 'track') for (const [q, r] of [[upper, u], [lower, l]] as const) for (const z of [-0.028, 0.028]) q.add(box, 'jacket2', [side * r * 0.96, 0, z], [0.03, 0.98, 0.024])
}
