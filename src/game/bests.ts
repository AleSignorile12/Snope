import type { PlaceId } from '../look/places'

const KEY = 'snope-bests'
const read = (): Partial<Record<PlaceId, number>> => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return s && typeof s === 'object' ? s : {}
  } catch { return {} }
}
const bests = read()

/** The best score of one ride on each mountain. They differ in length, so each has its own. */
export const best = {
  get: (place: PlaceId) => Number(bests[place]) || 0,
  /** Keeps the score if it is higher. */
  keep(place: PlaceId, score: number) {
    if (score <= best.get(place)) return
    bests[place] = score
    try { localStorage.setItem(KEY, JSON.stringify(bests)) } catch { /* private window: lasts until you close it */ }
  },
}
