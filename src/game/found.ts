import type { PlaceId } from '../look/places'

const KEY = 'snope-finds'
const read = (): Partial<Record<PlaceId, string[]>> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {} } catch { return {} } }
/** Kept here too, so finds count even where nothing can be saved. */
const all = read()

/** What the player has found on each mountain. */
export const found = {
  on: (place: PlaceId): string[] => all[place] ?? [],
  /** Returns false if it was known already. */
  add(place: PlaceId, name: string) {
    if (found.on(place).includes(name)) return false
    all[place] = [...found.on(place), name]
    try { localStorage.setItem(KEY, JSON.stringify(all)) } catch { /* private window */ }
    return true
  },
}
