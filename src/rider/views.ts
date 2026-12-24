import type { Ride } from './board'
import type { Look, Pick3, RailId } from './wardrobe'

/** Where to stand to see an item best: how far round, how far off, how high to look. */
export type View = [around: number, far: number, aim: number]
export const VIEWS: Record<RailId, View> = {
  jacket: [0.45, 3, 1.2], trousers: [0.45, 2.8, 0.68], head: [0.6, 2.3, 1.68], eyes: [2.8, 1.9, 1.52], gloves: [0.7, 2.6, 0.95],
  boots: [1.3, 2.3, 0.35], pack: [0.5, 2.9, 1.26], extra: [0.2, 3.4, 1.46], hair: [0.5, 2.3, 1.43], ears: [1.75, 2.4, 1.52],
}

export const GEAR: Record<Ride, View> = { board: [0, 3.9, 0.7], skis: [0.8, 4.9, 0.6] }

/** The same outfit with one thing changed, and without whatever would hide it. */
export function alone(look: Look, id: RailId, pick: Pick3): Look {
  const next: Look = { ...look, [id]: pick }
  if (id === 'hair') next.head = ['bobble', 'cream', 'red']
  if (id !== 'extra') next.extra = ['none', 'gold', 'cream']
  if (id !== 'pack') next.pack = ['none', 'teal', 'cream']
  return next
}
