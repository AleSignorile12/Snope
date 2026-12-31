import { BOARDS, type BoardId } from '../rider/board'
import { actPose, Preview } from '../rider/preview'
import type { Solo } from '../rider/solo'
import { bare } from '../rider/solo'
import { HOUSE, PATTERNS, RAILS, take, undone, type Look, type RailId } from '../rider/wardrobe'
import { opens } from '../rider/clash'
import { CUTS } from '../rider/tailor/cuts'
import { Stage } from '../world/stage'
import { saveSheet } from './lookSheet'

/** /lab?sheet=face: the new things to wear, large, on a rider. &part=hair, cuts, heads, sides, turns, strap, fades, beards, fringe, hats, eyes, ears, legs, tops, hems, packs, extras, boots, poles or art. */
export function faceSheet(app: HTMLElement, params: URLSearchParams) {
  const part = params.get('part') ?? 'hair'
  const [N, S, COLS] = [88, 2, 13]
  const source = document.createElement('canvas')
  new Stage(document.createElement('canvas')).setTime('day')
  const view = new Preview(source, N, N)
  const base: Look = { ...HOUSE, extra: ['none', 'gold', 'cream'], pack: ['none', 'teal', 'cream'] }
  const bareHead: Look = { ...base, head: ['none', 'cream', 'red'] }
  const ids = (r: RailId) => Object.keys(RAILS[r].items)
  type Shot = { look: Look; around?: number; far?: number; aim?: number; solo?: Solo; art?: string; ride?: 'board'; t?: number }
  const from = (looks: Look[], around: number): Shot[] => looks.map((look) => ({ look, around }))
  const cuts = ids('hair').map((id): Look => ({ ...bareHead, hair: [id, 'auburn', 'b'] }))
  const fringes = cuts.filter((l) => CUTS[l.hair[0]].locks.some((k) => k.over))
  const hats = ids('head').map((id): Look => ({ ...base, head: take('head', id, ['', 'red', 'cream']) }))
  const eyes = ids('eyes').map((id, i): Look => ({ ...bareHead, eyes: take('eyes', id, ['', 'ink', ['orange', 'sky', 'pink', 'teal', 'violet'][i % 5]]) }))
  const ears = ids('ears').flatMap((id): Look[] => ['none', 'helmet', 'bobble'].map((h) => ({ ...base, head: [h, 'cream', 'red'], ears: take('ears', id, ['', 'red', 'ink']) })))
  const body = (s: Shot): Shot => ({ ...s, far: 2.7, aim: 1.05 })
  const tops = (open: boolean) => ids('jacket').filter((id) => !open || opens(id)).map((id): Look => ({ ...base, shirt: ['flannel', 'sky', 'ink'], jacket: undone(take('jacket', id, ['', 'red', 'cream']), open) }))
  const shirts = ids('shirt').map((id): Look => ({ ...base, jacket: ['none', 'red', 'ink'], shirt: take('shirt', id, ['', 'gold', 'ink']) }))
  const packs = ids('pack').map((id): Look => ({ ...base, pack: take('pack', id, ['', 'teal', 'cream']) }))
  const extras = ids('extra').map((id): Look => ({ ...base, extra: take('extra', id, ['', 'gold', 'cream']) }))
  const sets: Record<string, Shot[][]> = {
    hair: [from(cuts, 2.6), from(cuts, 0.6), from(cuts.map((l): Look => ({ ...l, head: ['bobble', 'cream', 'red'] })), 0.6)],
    cuts: [ids('hair').map((id): Shot => ({ look: bare('hair', [id, 'auburn', 'b']), solo: 'hair' })), ids('beard').map((id): Shot => ({ look: bare('beard', [id, 'auburn', 'b']), solo: 'beard' }))],
    // Every fade in every pair of colours, and under a hat.
    fades: [0.6, 2.4].map((around) => cuts.filter((l) => CUTS[l.hair[0]].fade !== undefined).map((l, i): Shot => ({ look: { ...l, head: i % 5 === 4 ? ['beanie', 'red', 'cream'] : l.head, beard: [i % 3 ? 'none' : 'trimmed', 'auburn', 'b'], hair: [l.hair[0], ['black', 'blond', 'silver', 'mint', 'brown'][i % 5], ['a', 'c', 'f', 'b', 'd'][i % 5]] }, around }))),
    // One head all the way round, bare, with a long and with a short cut.
    // From the side, the way the wardrobe turns: for the line of the jaw.
    sides: (['bald', 'spikes', 'short', 'mop'] as const).map((id) => Array.from({ length: COLS }, (_, i): Shot => ({ look: { ...bareHead, jacket: ['none', 'red', 'ink'], shirt: ['tee', 'gold', 'denim'], hair: [id, 'brown', 'b'], eyes: [id === 'short' ? 'swim' : id === 'mop' ? 'aviator' : 'goggles', 'gold', 'cream'] }, around: 1.1 + i * 0.1, far: 2.1, aim: 1.4, ride: i % 2 ? 'board' : undefined }))),
    // The head from right behind to the front, nearly without hair and in the two cuts with a whole fringe.
    turns: (['buzz', 'short', 'mop'] as const).map((id) => Array.from({ length: COLS }, (_, i): Shot => ({ look: { ...bareHead, jacket: ['none', 'red', 'ink'], shirt: ['tee', 'gold', 'denim'], hair: [id, 'brown', 'b'], eyes: ['goggles', 'gold', 'denim'] }, around: i * 3.14 / (COLS - 1), far: 2.1, aim: 1.4 }))),
    // The hair just above the strap of the goggles, in a light colour, where a gap shows most.
    strap: (['short', 'mop', 'crop', 'sidepart'] as const).map((id) => Array.from({ length: COLS }, (_, i): Shot => ({ look: { ...bareHead, hair: [id, 'blond', 'b'], eyes: ['goggles', 'gold', 'ink'] }, around: 0.4 + i * 0.13, far: 1.5, aim: 1.5 }))),
    heads: (['bald', 'short', 'spikes', 'tucked', 'layers'] as const).map((id) => Array.from({ length: COLS }, (_, i): Shot => ({ look: { ...bareHead, jacket: [i % 2 ? 'none' : 'shell', 'red', 'ink'], hair: [id, 'auburn', 'b'], eyes: [i % 2 ? 'aviator' : 'goggles', 'ink', 'denim'] }, around: Math.floor(i / 2) * 0.54, far: 1.4, aim: 1.52 }))),
    beards: [2.7, 1.57].map((around) => from(ids('beard').map((id): Look => ({ ...bareHead, hair: ['curtains', 'auburn', 'b'], eyes: ['thick', 'ink', 'denim'], beard: [id, 'auburn', 'b'] })), around)),
    fringe: [[3.14, 'goggles'], [1.57, 'goggles'], [2.8, 'glacier'], [2.8, 'aviator'], [2.8, 'wide'], [2.8, 'headset']].map(([around, id]) => from(fringes.map((l): Look => ({ ...l, eyes: [String(id), 'ink', 'sky'] })), Number(around))),
    hats: [from(hats, 2.6), from(hats, 0.6)],
    eyes: [from(eyes, 2.7), from(eyes, 1.8)],
    ears: [from(ears, 2.5), from(ears, 0.6), [2.9, 2.2, 1.57, 0.9, 0.4].flatMap((around) => (['shell', 'puffer'] as const).map((id): Shot => ({ look: { ...base, jacket: [id, 'red', 'ink'], ears: take('ears', 'wired', ['', 'cream', 'red']) }, around, far: 2.7, aim: 1.15 })))],
    tops: [from(tops(false), 2.6), from(tops(true), 2.6), from(tops(false), 0.5), from(shirts, 2.6), from(shirts, 0.5)].map((row) => row.map(body)),
    // Short and long, over the widest trousers, all through the rider's little dance.
    hems: ['none', 'shell', 'hoodie', 'coat'].map((id) => Array.from({ length: COLS }, (_, i): Shot => ({ look: { ...HOUSE, extra: base.extra, trousers: ['baggy', 'denim', 'cream'], jacket: take('jacket', id, ['', 'red', 'cream']) }, around: i * 0.48, far: 3, aim: 0.8, ride: i % 2 ? 'board' : undefined, t: 6 + i * 0.7 }))),
    packs: [from(packs, 0.5), from(packs, 1.4), from(packs, 2.7)].map((row) => row.map(body)),
    extras: [from(extras, 2.7), from(extras, 0.6)].map((row) => row.map(body)),
    legs: [[2.6, 1.57, 0.5].flatMap((around) => ids('trousers').map((id): Shot => ({ look: { ...base, jacket: ['none', 'red', 'ink'], trousers: take('trousers', id, ['', 'pine', 'cream']) }, around, far: 2.7, aim: 0.55, ride: 'board' }))),
      Object.keys(PATTERNS).map((id): Shot => ({ look: { ...base, jacket: ['parka', 'red', 'cream', id] }, around: 0.5, far: 2.6, aim: 1.1 }))],
    boots: [2.4, 1.4].map((around) => ids('boots').map((id): Shot => ({ look: { ...base, trousers: ['cycling', 'ink', 'gold'], boots: take('boots', id, ['', 'red', 'cream']) }, around, far: 1.7, aim: 0.25, ride: 'board' }))),
    poles: [ids('poles').map((id): Shot => ({ look: bare('poles', take('poles', id, ['', 'cream', 'ink'])), solo: 'poles' })), ...[0.55, 1.4, 2.6].map((around) => ids('poles').map((id): Shot => ({ look: { ...base, poles: take('poles', id, ['', 'cream', 'ink']) }, around, far: 4.4, aim: 0.9 })))],
    art: [Object.keys(BOARDS).map((art): Shot => ({ look: base, solo: 'gear', art, ride: 'board' })), [...ids('eyes').map((id): Shot => ({ look: bare('eyes', [id, 'ink', 'sky']), solo: 'eyes' })), ...ids('ears').slice(1).map((id): Shot => ({ look: bare('ears', [id, 'red', 'cream']), solo: 'ears' })), { look: bare('extra', ['warmer', 'red', 'cream']), solo: 'extra' }]],
  }
  const rows = sets[part].flatMap((row) => Array.from({ length: Math.ceil(row.length / COLS) }, (_, i) => row.slice(i * COLS, (i + 1) * COLS)))
  const all = document.createElement('canvas')
  all.width = COLS * N * S
  all.height = rows.length * N * S
  all.style.cssText = 'width:100%;image-rendering:pixelated'
  const g = all.getContext('2d')!
  g.imageSmoothingEnabled = false
  // Pictures of one thing leave the rider half hidden, so those get their own.
  const alone = new Preview(document.createElement('canvas'), N, N)
  rows.forEach((row, y) => row.forEach((s, x) => {
    const wear = { look: s.look, ride: s.ride ?? 'skis', board: (s.art ?? 'gates') as BoardId } as const
    const v = s.solo ? alone : view
    if (s.solo) v.alone(s.solo, wear)
    else {
      v.wear(wear)
      v.draw(s.t ?? 6, { ...actPose({}, 3.3), crouch: 0 }, s.around, s.far ?? 1.8, s.aim ?? 1.5)
    }
    g.drawImage(v.canvas, x * N * S, y * N * S, N * S, N * S)
  }))
  app.append(all)
  void saveSheet(all, `face-${part}`).then(() => (document.title = 'done'))
}
