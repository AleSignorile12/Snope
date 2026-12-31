import { dice, part, type Around } from '../mascot/acts'
import { mix, type Stand } from '../mascot/joints'
import { stand } from '../mascot/pets'

/** Pictures a second while somebody is busy. The app plays them at the same pace. */
export const FPS = 24
/** Heads: this many ways to the side, from left to right, and up, level, down. */
export const [WAYS, TILTS] = [17, 3]
export const wayOf = (i: number) => (i / (WAYS - 1)) * 2 - 1

type Pet = 'chicco' | 'aki'
/** Seconds into a film, to a stand. */
interface Film { seconds: number; at: (k: number, you: number) => Stand }

const around = (you: number, t: number): Around => ({ t, speed: 0, carve: 0, you, look: { x: 0, y: 0 }, stride: 0, board: 0 })
/** Sitting still, looking ahead. No ear, no eye and no breath in the middle of something. */
const still = (who: Pet, you: number, k = 20, t = 1.5) => ({ ...stand('sit', k, around(you, t), who), turn: 0, tilt: 0 })
/** Lying down for good. */
const lying = (who: Pet, you: number) => stand('sleep', who === 'aki' ? 2.5 : 3, around(you, 0.4), who)
/** On her back, all four in the air. */
const over = (you: number, t: number) => stand('sleep', 8, around(you, t), 'aki')

/** The head turned one of the ways. */
export function gazing(who: Pet, you: number, i: number, tilt: number): Stand {
  return { ...still(who, you), turn: -wayOf(i) * 1.2, nod: [0.26, 0, -0.24][tilt] }
}

/** Your hand on somebody: it comes, stays for as many rounds as you like, and goes. Seconds of each. */
export const PETTING = { chicco: { hello: 0.5, stroke: 1.5, bye: 0.75 }, aki: { hello: 0.5, stroke: 2.25, bye: 0.75 } } as const
export type Petting = keyof (typeof PETTING)['aki']
export const isPetting = (v: string): v is Petting => v in PETTING.aki
/** How far the hand is there; how far it is down the back of the head, or under the chin; how far off the fur; and how it rubs, sideways and along. */
export function hand(who: Pet, film: Petting, k: number) {
  const on = film === 'hello' ? part(0, 0.48, k) : film === 'bye' ? 1 - part(0.05, 0.6, k) : 1
  const rest = { on, nape: 0, chin: 0, off: 0, rub: [0, 0] }
  if (film !== 'stroke') return rest
  const turn = Math.PI * 2 * k
  // Chicco: it stays on his head and ruffles it.
  if (who === 'chicco') return { ...rest, rub: [Math.sin((turn * 4) / 1.5) * 0.035, Math.sin((turn * 2) / 1.5) * 0.02] }
  // Aki: once over the head, then round to the chin for a good scratch, and back up.
  const chin = part(0.72, 1.02, k) * (1 - part(1.92, 2.22, k))
  return { on, nape: part(0, 0.4, k) * (1 - part(0.42, 0.72, k)), chin, off: Math.sin(Math.PI * part(0.42, 0.72, k)), rub: [0, chin > 0.95 ? Math.sin(turn * 5) * 0.028 : 0] }
}
/** Both sit and enjoy it, ears flat, tail going. Chicco leans his head into the hand, a bit more and a bit less, and says thank you once.
    Aki shuts her eyes, then holds up her chin, and a back leg starts kicking by itself. */
function petted(who: Pet): Record<Petting, Film> {
  const [to, beats, wide] = who === 'chicco' ? [-1, 3, 0.7] : [1, 2, 0.4]
  const film = (name: Petting): Film => ({ seconds: PETTING[who][name], at: (k, you) => {
    const { on, nape, chin } = hand(who, name, k)
    const s = still(who, you)
    const swing = name === 'stroke' ? 1 : on
    const all: Stand = {
      ...s, lean: s.lean - to * 0.1 * on, up: s.up + (0.85 - s.up) * on, fold: s.fold + (0.85 - s.fold) * on, shut: on > 0.7 ? 1 : 0, mouth: 0.5 + 0.3 * on,
      wag: s.wag + Math.sin((k * Math.PI * 2 * beats) / (name === 'stroke' ? PETTING[who].stroke / Math.round(PETTING[who].stroke) : 1)) * wide * swing,
    }
    if (who === 'chicco') {
      const more = name === 'stroke' ? (1 - Math.cos((k * Math.PI * 2) / 1.5)) / 2 : 0
      // His ears stay up: they are what shows the tilt.
      return { ...all, up: s.up, fold: s.fold, turn: to * 0.12 * on, tilt: to * (0.1 + 0.62 * more) * on, nod: 0.1 * on, voice: name === 'bye' && k > 0.45 && k < 0.65 ? 1 : 0 }
    }
    // Four kicks a second, close to her side: up and forward, down and back. Just above the tail, which lies still for it.
    const [tickled, kick] = [part(0.85, 1.05, k) * (1 - part(1.8, 2, k)) * (name === 'stroke' ? 1 : 0), Math.sin(k * Math.PI * 2 * 4)]
    const round = Math.cos(k * Math.PI * 2 * 4)
    return {
      ...all, turn: to * (0.3 + 1.05 * chin) * on, tilt: -to * 0.24 * (1 - chin) * on, nod: (0.28 - 0.2 * nape + 0.3 * chin) * on, high: all.high + tickled * kick * 0.006,
      hrx: all.hrx + tickled * (0.065 + round * 0.012), hry: all.hry + tickled * (0.2 + kick * 0.055), hrz: all.hrz + tickled * (-0.02 + round * 0.06), wag: s.wag + (all.wag - s.wag) * (1 - tickled),
    }
  } })
  return { hello: film('hello'), stroke: film('stroke'), bye: film('bye') }
}

export const FILMS: Record<Pet, Record<string, Film>> = {
  chicco: {
    ...petted('chicco'),
    itch: { seconds: 2, at: (k, you) => {
      const [t, tilt] = [1 + k, dice(0) > 0.8 ? 0.22 : 0]
      const s = stand('sit', 4.95 + k, around(you, t), 'chicco')
      return { ...s, turn: 0, tilt: s.tilt - tilt, up: k < 0.2 ? 0 : s.up }
    } },
    lie: { seconds: 2.6, at: (k, you) => stand('sleep', k, around(you, 0.4), 'chicco') },
    // Slow, deep breaths.
    nap: { seconds: 16 / FPS, at: (k, you) => { const s = lying('chicco', you); return { ...s, high: s.high + Math.sin((k * FPS * Math.PI) / 8) * 0.011 } } },
    // An ear that is still on duty.
    ear: { seconds: 8 / FPS, at: (k, you) => { const s = lying('chicco', you); return { ...s, up: s.up - [0.25, 0.5, 0.7, 0.6, 0.4, 0.55, 0.25, 0][Math.round(k * FPS)] } } },
    wake: { seconds: 0.75, at: (k, you) => mix(lying('chicco', you), still('chicco', you), part(0, 0.7, k)) },
  },
  aki: {
    ...petted('aki'),
    yawn: { seconds: 2.1, at: (k, you) => { const s = stand('sit', 9.3 + k, around(you, 1.5), 'aki'); return { ...s, turn: 0, tilt: 0 } } },
    lie: { seconds: 1.25, at: (k, you) => stand('sleep', k, around(you, 0.4), 'aki') },
    nap: { seconds: 16 / FPS, at: (k, you) => { const s = lying('aki', you); return { ...s, high: s.high + Math.sin((k * FPS * Math.PI) / 8) * 0.011 } } },
    roll: { seconds: 1.5, at: (k, you) => stand('sleep', 4.95 + k, around(you, 0.4), 'aki') },
    // Paws that dream of running.
    dream: { seconds: 12 / FPS, at: (k, you) => { const s = over(you, 0.4); const w = Math.sin((k * FPS * Math.PI) / 6) * 0.035; return { ...s, fly: s.fly + w, hry: s.hry - w } } },
    wake: { seconds: 0.75, at: (k, you) => mix(lying('aki', you), still('aki', you), part(0, 0.7, k)) },
  },
}
export const framesOf = ({ seconds }: { seconds: number }) => Math.round(seconds * FPS)
