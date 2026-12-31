import { PATCH } from '../kits'
import { BIG, LEGS, type LegCloth } from '../legs'
import type { Build } from '../builds'
import { ball, box, hollow, padded, tube, type P3, type Piece, type Slot, type Weave } from '../cloth'

/** knit: what the shin is made of when the cloth stops above it. short: how far down the thigh the cloth goes (0.5 is the hip, -0.5 the knee) and how wide it is there. */
interface Leg { ankle: number; knee: number; thigh: number; weave?: Weave; knit?: Slot; short?: [low: number, wide: number]; puffs?: number }
const BARE = { ankle: 0.62, knee: 0.7, thigh: 0.84, knit: 'skin' } as const
export const TROUSERS: Record<string, Leg> = {
  straight: { ankle: 1, knee: 1, thigh: 1 },
  baggy: { ankle: 1.62, knee: 1.5, thigh: 1.24, weave: 'seam' },
  slim: { ankle: 0.68, knee: 0.7, thigh: 0.8 },
  bib: { ankle: 1.06, knee: 1.04, thigh: 1.02 },
  flares: { ankle: 1.6, knee: 0.92, thigh: 0.96 },
  pyjamas: { ankle: 1.12, knee: 1.1, thigh: 1.08, weave: 'stripes' },
  tutu: { ankle: 0.74, knee: 0.8, thigh: 0.9 },
  jeans: { ankle: 1.12, knee: 1, thigh: 1 },
  ripped: { ankle: 0.8, knee: 0.86, thigh: 0.9 },
  cargo: { ankle: 1.3, knee: 1.26, thigh: 1.14 },
  joggers: { ankle: 0.9, knee: 1.14, thigh: 1.1, weave: 'seam' },
  quilted: { ankle: 1.4, knee: 1.36, thigh: 1.2, puffs: 3 },
  warmers: { ankle: 0.7, knee: 0.74, thigh: 0.84 },
  cowboy: { ankle: 1.3, knee: 1.06, thigh: 1.02 },
  smart: { ankle: 0.96, knee: 0.92, thigh: 0.96 },
  shorts: { ankle: 0.7, knee: 0.76, thigh: 0.84, knit: 'trousers2', short: [-0.48, 1.03] },
  board: { ...BARE, short: [-0.4, 1.03], weave: 'flowers' },
  cutoffs: { ...BARE, short: [-0.12, 0.98] },
  cargoshorts: { ...BARE, short: [-0.5, 1.06] },
  hoops: { ...BARE, short: [-0.55, 1.1] },
  cycling: { ...BARE, short: [-0.3, 0.86] },
  leder: { ...BARE, short: [-0.3, 0.99] },
  jorts: { ...BARE, short: [-0.55, 1.05] },
  running: { ...BARE, short: [0.02, 1.02] },
  bermuda: { ...BARE, short: [-0.48, 1], weave: 'tartan' },
  sweat: { ...BARE, short: [-0.34, 1.02] },
  boxers: { ...BARE, short: [-0.2, 1.03], weave: 'hearts' },
  kit: { ...BARE, short: [-0.26, 1.03] },
  golf: { ankle: 0.7, knee: 0.8, thigh: 0.86, knit: 'trousers2', short: [-0.5, 1.08] },
}

/** The five ways team trousers are cut. */
const TEAM: Record<LegCloth, Leg> = {
  ski: { ankle: 1.18, knee: 1.12, thigh: 1.06 },
  wide: { ankle: 1.55, knee: 1.42, thigh: 1.2 },
  track: { ankle: 0.9, knee: 1.1, thigh: 1.08 },
  smart: { ankle: 1, knee: 0.96, thigh: 0.98 },
  down: { ankle: 1.4, knee: 1.36, thigh: 1.2, puffs: 3 },
}
/** team:it is cut the way that country wears them. */
export const legOf = (item: string): Leg => (item.startsWith('team:') ? TEAM[LEGS[item.slice(5)].cut] : TROUSERS[item])

export function trousers(shin: Piece, thigh: Piece, { leg }: Build, item: string, side: number) {
  const t = legOf(item)
  const team = item.startsWith('team:')
  const [ankle, knee, top] = [leg[0] * t.ankle, leg[1] * t.knee, leg[2] * t.thigh]
  const slot = t.knit ?? 'trousers'
  // They end above the ankle, so the boot shows and the foot can bend.
  shin.add(padded([[-0.32, ankle * 1.1], [-0.2, ankle * 1.02], [0.5, knee]], t.puffs, 0.13, 9), team ? 'trousers3' : slot)
  thigh.add(padded([[-0.6, knee * 0.8], [-0.48, knee], t.knit ? [0.1, top * 0.8] : [0.5, top]], t.puffs, 0.13, 9), slot)
  if (team) {
    // One small flag, on the left thigh.
    if (side < 0) thigh.add(box, 'legFlag', [side * (top + knee) * 0.5, 0, 0], [0.036, PATCH.h * BIG, PATCH.w * BIG], [0, 0, side * 0.06], 6)
    shin.add(box, 'dark', [side * ankle * 1.06, -0.03, 0], [0.02, 0.17, 0.014])
  }
  if (t.short) {
    // Loose cloth with nothing in it but a leg: you can see up into it. Most have a turned-up hem.
    const r = leg[2]
    const [low, wide] = t.short
    const at = (y: number) => r * (0.9 + (wide - 0.9) * ((0.52 - y) / (0.52 - low)))
    const [out, inner] = hollow([low, low + (0.52 - low) * 0.45, low + (0.52 - low) * 0.75, 0.52].map((y) => [y, at(y)]))
    const [hem, under] = hollow([[low - 0.01, at(low) * 1.03], [low + 0.11, at(low + 0.11) * 1.04]])
    const lean: P3 = [0, 0, side * 0.015]
    const round: P3 = [0.96, 1, 1.04]
    const edge: Slot = ['cutoffs', 'cycling', 'leder', 'jorts', 'sweat'].includes(item) ? 'trousers2' : 'trousers'
    thigh.add(out, 'trousers', [0, 0, 0], round, lean).add(inner, 'dark', [0, 0, 0], round, lean).add(hem, edge, [0, 0, 0], round, lean, 6).add(under, 'dark', [0, 0, 0], round, lean)
    // Round at the hip, so nothing opens there when the leg bends.
    thigh.add(ball, 'trousers', [0, 0.46, 0], [r * 0.93, 0.2, r * 0.97])
    if (item === 'shorts') thigh.add(box, 'trousers', [side * r * 0.96, 0.06, 0.02], [0.035, 0.24, 0.12], lean, 6)
    if (item === 'cargoshorts') pocket(thigh, side * r * 1.0, -0.12)
    if (item === 'hoops') thigh.add(box, 'trousers2', [side * r * 1.01, -0.02, 0], [0.03, 1, 0.07], [0, 0, side * 0.03])
    if (item === 'running') thigh.add(box, 'trousers2', [side * r * 0.98, 0.24, 0], [0.03, 0.46, 0.05])
    // Loose threads all the way round.
    if (item === 'cutoffs') for (let i = 0; i < 9; i++) thigh.add(box, 'trousers2', [Math.sin(i * 0.7) * at(low) * 0.98, low - 0.035, Math.cos(i * 0.7) * at(low) * 1.03], [0.018, 0.09 + (i % 3) * 0.025, 0.018])
    if (item === 'leder') thigh.add(ball, 'trousers2', [side * r * 0.95, 0.02, -0.01], [0.022, 0.08, 0.04])
  }
  // Socks up to the knee, with two rings at the top.
  if (item === 'kit') { shin.add(tube(knee * 1.1, ankle * 1.14, 0.62, 10), 'trousers2', [0, -0.01, 0]); for (const y of [0.24, 0.14]) shin.add(tube(knee * 1.16, knee * 1.16, 0.04, 10), 'trousers', [0, y, 0]) }
  // Gathered under the knee, so the cloth hangs over.
  if (item === 'golf') shin.add(ball, 'trousers', [0, 0.47, 0], [leg[2] * 1.08, 0.24, leg[2] * 1.12]).add(tube(knee * 1.12, knee * 1.12, 0.06, 10), 'trousers', [0, 0.24, 0])
  // A seam round the knee and a zip at the ankle; slanted pockets at the hip.
  if (['straight', 'bib', 'baggy'].includes(item)) shin.add(tube(knee * 1.09, knee * 1.07, 0.02, 8), 'trousers', [0, 0.3, 0], [1, 1, 1], [0, 0, 0], 6).add(box, 'dark', [side * ankle * 1.06, -0.03, 0], [0.02, 0.17, 0.014])
  if (!['tutu', 'slim', 'warmers', 'cycling', 'running'].includes(item)) thigh.add(box, 'dark', [side * leg[2] * 0.72, 0.24, leg[2] * -0.74 * Math.min(1.1, t.short?.[1] ?? t.thigh)], [0.014, 0.17, 0.03], [0, 0, side * -0.3])
  if (item === 'flares') shin.add(tube(ankle * 1.06, ankle * 1.18, 0.12, 10), 'trousers2', [0, -0.28, 0])
  if (item === 'slim' || item === 'quilted') shin.add(tube(knee * 1.12, knee * 1.12, item === 'slim' ? 0.4 : 0.24, 9), 'trousers2', [0, 0.34, 0])
  if (item === 'jeans') shin.add(tube(ankle * 1.12, ankle * 1.16, 0.15, 10), 'trousers2', [0, -0.26, 0])
  if (item === 'joggers') shin.add(tube(ankle * 1.02, ankle * 0.9, 0.16, 10), 'trousers2', [0, -0.27, 0], [1, 1, 1], [0, 0, 0], 6)
  if (item === 'cargo') { pocket(thigh, side * top * 0.98, -0.12); shin.add(box, 'trousers2', [side * knee * 0.92, 0.16, 0], [0.035, 0.2, 0.1]) }
  if (item === 'ripped') {
    // Skin in the holes, and threads that hold on.
    for (const [q, y, r, h] of [[shin, 0.4, knee, 0.13], [thigh, 0.02, top * 0.93, 0.07]] as const) if (q === shin || side > 0) {
      q.add(ball, 'skin', [0, y, -r * 0.72], [r * 0.62, h, r * 0.42])
      for (const k of [-0.4, 0.4]) q.add(box, 'trousers2', [0, y + k * h, -r * 1.08], [r * 0.95, 0.022, 0.02])
    }
  }
  if (item === 'warmers') for (const [y, k] of [[-0.24, 1.3], [-0.08, 1.24], [0.08, 1.2], [0.22, 1.12]]) shin.add(ball, 'trousers2', [0, y, 0], [leg[0] * k, 0.12, leg[0] * k])
  if (item === 'cowboy') for (const [q, n, r] of [[thigh, 5, (top + knee) / 2], [shin, 4, (ankle + knee) / 2]] as const) for (let i = 0; i < n; i++) q.add(box, 'trousers2', [side * (r + 0.02), 0.36 - i * 0.19, 0], [0.075, 0.055, 0.03], [0, 0, side * -0.55])
  if (item === 'smart') thigh.add(box, 'trousers2', [side * (top + knee) * 0.5, 0, 0], [0.024, 1, 0.045], [0, 0, side * 0.06]), shin.add(box, 'trousers2', [side * (ankle + knee) * 0.5, 0.08, 0], [0.024, 0.8, 0.045])
}
/** A big one on the side of the thigh, with a flap. */
const pocket = (p: Piece, x: number, y: number) => p.add(box, 'trousers2', [x, y, 0], [0.05, 0.32, 0.13], [0, 0, 0], 6).add(box, 'trousers', [x * 1.06, y + 0.13, 0], [0.05, 0.09, 0.145], [0, 0, 0], 6)

export function seat(p: Piece, { hem }: Build, item: string) {
  const k = item === 'baggy' ? 1.16 : item === 'slim' ? 0.92 : item === 'cargo' ? 1.1 : item.startsWith('team:') ? 0.94 + legOf(item).thigh * 0.12 : TROUSERS[item].short ? 1.02 : 1
  // Three layers of net, each a little shorter.
  if (item === 'tutu') for (const [i, r] of [0.44, 0.38, 0.31].entries()) p.add(tube(r * 0.7, r, 0.07, 14), i % 2 ? 'trousers' : 'trousers2', [0, -0.1 + i * 0.05, 0], [1, 1, 0.86])
  // Back pockets: what you see most of on the way down.
  if (!['tutu', 'slim', 'pyjamas', 'warmers', 'cycling', 'running', 'boxers', 'kit'].includes(item)) for (const s of [-1, 1]) {
    p.add(box, 'trousers', [s * hem[0] * 0.36, -0.07, hem[1] * 0.8 * k], [0.085, 0.075, 0.035], [0.45, s * 0.3, 0], 6)
    if (['jeans', 'ripped', 'cutoffs', 'jorts'].includes(item)) p.add(box, 'trousers2', [s * hem[0] * 0.36, -0.06, hem[1] * 0.83 * k], [0.06, 0.014, 0.035], [0.45, s * 0.3, s * 0.2])
  }
  if (item === 'boxers') p.add(tube(hem[1] * 0.98, hem[1] * 0.98, 0.05, 14), 'trousers2', [0, 0.1, 0], [hem[0] / hem[1], 1, 1])
  if (item === 'sweat') for (const s of [-1, 1]) p.add(box, 'white', [s * 0.03, -0.03, hem[1] * -0.98], [0.016, 0.13, 0.02], [0.1, 0, s * 0.12])
  p.add(ball, 'trousers', [0, 0, 0], [hem[0] * 0.84 * k, 0.16 * k, hem[1] * 0.92 * k])
}

/** The part of a bib that goes over the jacket: a high back and two braces. bare: only the braces, and a bar across the chest. */
export function braces(p: Piece, { rise, chest, hem }: Build, back: number, bare = false) {
  const k = back / chest[1]
  if (!bare) p.add(padded([[-0.1, hem[1] * 1.06 * k], [rise * 0.36, hem[1] * 1.1 * k]]), 'trousers', [0, 0, 0], [chest[0] / chest[1], 1, 1])
  for (const s of [-1, 1]) {
    p.add(box, 'trousers2', [s * 0.135, rise * 0.66, back * 0.98], [0.06, rise * 0.72, 0.04], [0, 0, s * 0.12])
      .add(box, 'trousers2', [s * 0.135, rise * 0.66, -back * 0.98], [0.06, rise * 0.72, 0.04], [0, 0, s * 0.12])
  }
  if (bare) p.add(box, 'trousers2', [0, rise * 0.6, -back * 1.02], [0.27, 0.06, 0.035])
}

/** How thick a leg is for whatever hangs over it: at the hip and at the knee. */
export const legRoom = ({ leg }: Build, item: string): [hip: number, knee: number] => {
  const t = legOf(item)
  return t.short ? [leg[2] * 1.02, leg[2] * Math.max(1, t.short[1])] : [leg[2] * t.thigh, leg[1] * t.knee]
}
