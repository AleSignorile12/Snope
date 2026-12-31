import type { Entry, Key } from './guide'
import { hand } from './hand'

/** Where both thumbs are: how far the steering one (left) pushes, and which part of the other half (right) is held.
    Left-handed players have the two halves swapped. */
export interface Thumbs { left: { x: number; y: number } | null; right: 'jump' | 'grab' | 'style' | null }
interface Step { say: string; from: number; to: number }
interface Hold { from: number; to: number; x?: number; y?: number; right?: Thumbs['right'] }
export interface Lesson { steps: Step[]; at(t: number): Thumbs & { step: number } }

/** actPose leaves the snow and lands at these seconds. */
const [UP, DOWN] = [0.7, 2.5]
const air = (k: number) => UP + k * (DOWN - UP)
/** Early enough for the hands to come back up. */
const LAST = 0.76
const PUSH: Partial<Record<Key, [x: number, y: number]>> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }
const SIDE = { grab: 'low', style: 'high' } as const

type Plan = [Step[], Hold[]]
const say = (list: [string, number][]): Step[] => list.map(([text, to], i) => ({ say: text, from: i ? list[i - 1][1] : 0, to }))
const HOP = { from: 0.1, to: 0.5, right: 'jump' } as const
/** Rails, butters and lines: in time with LEGS in setpiece.ts. on, mid and off: what the steering thumb does. */
const rail = (on: string, mid: string, off: string, holds: Hold[]) => (steers: string, acts: string): Plan => {
  const words = (s: string) => s.replaceAll('STEER', `${steers} thumb`).replaceAll('ACT', acts)
  return [say([[words(on), 0.95], [words(mid), 2.2], [words(off), Infinity]]), [HOP, ...holds]]
}
const ONTO = 'Ride up to the rail, or jump onto it.'
const OFF = 'You straighten out by yourself before the end.'
const GROUND: Record<string, (steers: string, acts: string) => Plan> = {
  fifty: rail(ONTO, 'Keep your thumbs still.', 'Or hold the ACT side and let go to jump off early.', []),
  slide: rail(ONTO, 'On the rail, push left once with your STEER.', OFF, [{ from: 1.4, to: 1.75, x: -1, y: 0 }]),
  nosepress: rail(ONTO, 'On the rail, push up with your STEER and keep it there.', 'Let go at the end.', [{ from: 1.1, to: 2.1, x: 0, y: -1 }]),
  tailpress: rail(ONTO, 'On the rail, push down with your STEER and keep it there.', 'Let go at the end.', [{ from: 1.1, to: 2.1, x: 0, y: 1 }]),
  noseslide: rail(ONTO, 'On the rail, push left once with your STEER, then up and keep it there.', OFF, [{ from: 1.0, to: 1.3, x: -1, y: 0 }, { from: 1.4, to: 2.1, x: 0, y: -1 }]),
  tailslide: rail(ONTO, 'On the rail, push left once with your STEER, then down and keep it there.', OFF, [{ from: 1.0, to: 1.3, x: -1, y: 0 }, { from: 1.4, to: 2.1, x: 0, y: 1 }]),
  switchup: rail(ONTO, 'On the rail, push left once with your STEER, then right twice.', OFF, [{ from: 0.98, to: 1.15, x: -1, y: 0 }, { from: 1.4, to: 1.55, x: 1, y: 0 }, { from: 1.65, to: 1.8, x: 1, y: 0 }]),
  on270: rail('Jump at the rail and push left with your STEER.', 'Land on it sideways and slide.', OFF, [{ from: 0.52, to: 0.9, x: -1, y: 0 }]),
  off270: rail(ONTO, 'Push left once with your STEER, then hold the ACT side and let go to jump.', 'Push left again and keep turning.', [{ from: 1.0, to: 1.2, x: -1, y: 0 }, { from: 1.6, to: 2.15, right: 'jump' }, { from: 2.2, to: 2.5, x: -1, y: 0 }]),
  pretzel: rail('Jump at the rail and push left with your STEER.', 'On the rail, hold the ACT side and let go to jump.', 'Now push right, back the other way.', [{ from: 0.52, to: 0.9, x: -1, y: 0 }, { from: 1.6, to: 2.15, right: 'jump' }, { from: 2.2, to: 2.5, x: 1, y: 0 }]),
  butter: (steers, acts) => [
    say([[`Hold the ${acts} side to crouch.`, 0.15], [`Push down and to the left with your ${steers} thumb. You spin on the snow.`, 0.68], [`Let go on the ${acts} to jump out of it, still turning.`, Infinity]]),
    [{ from: 0, to: UP, right: 'jump' }, { from: 0.12, to: UP, x: -0.7, y: 0.7 }, { from: UP, to: air(0.7), x: -1, y: 0 }],
  ],
  ramprail: () => [say([['Ride over the jump and aim a little to the side.', 1.2], ['Land on the rail behind it.', Infinity]]), []],
  railrail: (_, acts) => [say([['Slide along the first rail.', 1.35], [`Hold the ${acts} side and let go at the end, to hop onto the next.`, Infinity]]), [{ from: 0.8, to: 1.35, right: 'jump' }]],
  railramp: (_, acts) => [say([['Slide to the end of the rail.', 1.62], ['Go straight up the jump.', 2.05], [`Do a trick, or just hold on. The ${acts} side is for grabs.`, Infinity]]), []],
  line: () => [say([['Over the jump, onto the rail.', 1.5], ['Off the rail, up the next jump.', 2.08], ['Keep going.', Infinity]]), []],
}

/** How to do a trick with two thumbs, in time with the rider acting it out. Follows Input and Air. */
export function lesson({ id, keys }: Entry): Lesson {
  const steps: Step[] = []
  const [steers, acts] = hand.lefty ? ['right', 'left'] : ['left', 'right']
  if (GROUND[id]) return play(GROUND[id](steers, acts))
  const holds: Hold[] = [{ from: 0.1, to: UP, right: 'jump' }]
  const add = (say: string, from: number, to: number) => steps.push({ say, from, to })
  add(id === 'switch' ? `Land a 180 first. Then hold the ${acts} side again, and let go to jump.` : `Hold the ${acts} side to crouch. Let go to jump.`, 0, UP)

  let groups = keys.join(' ').split(' then ').map((g) => g.split(' ') as Key[])
  // The first half of a switch trick is the jump before this one.
  if (id === 'switch') groups = groups.slice(1)
  let holding = false
  groups.forEach((group, i) => {
    const ways = group.filter((k) => PUSH[k])
    const button = group.find((k): k is 'grab' | 'style' => k === 'grab' || k === 'style')
    const more = i < groups.length - 1
    const push = (from: number, to: number) => {
      const [x, y] = ways.reduce(([a, b], k) => [a + PUSH[k]![0], b + PUSH[k]![1]], [0, 0])
      if (ways.length) holds.push({ from: air(from), to: air(to), x, y })
    }
    const way = ways.join(' and ')
    if (button) {
      const from = i ? 0.18 : 0.06
      const end = more ? 0.48 : LAST
      holds.push({ from: air(from), to: air(LAST), right: button })
      push(from + 0.03, LAST)
      add(`${i ? 'Let go, then quickly hold' : 'In the air, hold'} ${SIDE[button]} on the ${acts}${way ? `, and push ${way} with your ${steers} thumb` : ''}.${group.includes('hold') ? ' Keep both there until it turns into the bigger one.' : ''}`, UP, air(end))
      if (i) steps[steps.length - 1].from = air(from - 0.02)
      holding = true
    } else if (holding) {
      push(0.48, LAST)
      add(`Keep holding, and push ${way} with your ${steers} thumb to change grab.`, air(0.48), air(LAST))
    } else {
      push(0.01, more ? 0.16 : LAST)
      add(`In the air, push ${way} with your ${steers} thumb.`, UP, air(more ? 0.16 : LAST))
    }
  })
  add('Let go before you land.', air(LAST), Infinity)

  return play([steps, holds])
}

function play([steps, holds]: Plan): Lesson {
  return {
    steps,
    at(t) {
      const now = holds.filter((h) => t >= h.from && t < h.to)
      const left = now.find((h) => h.x !== undefined)
      return { left: left ? { x: left.x!, y: left.y! } : null, right: now.find((h) => h.right)?.right ?? null, step: steps.findIndex((s) => t < s.to) }
    },
  }
}
