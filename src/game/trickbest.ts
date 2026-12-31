import type { PlaceId } from '../look/places'

const KEY = 'snope-tricks'
export interface BestTrick { name: string; points: number }
let kept: Partial<Record<PlaceId, BestTrick>> = {}
try {
  const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}')
  if (saved && typeof saved === 'object') for (const [place, t] of Object.entries(saved as Record<string, Partial<BestTrick>>))
    if (t && typeof t.name === 'string' && Number.isFinite(t.points)) kept[place as PlaceId] = { name: t.name.slice(0, 60), points: Number(t.points) }
} catch { /* private window: it lasts as long as the page */ }

/** The best single trick on each mountain, by what it is worth on its own: no rows, no gates. */
export const bestTrick = {
  get: (place: PlaceId): BestTrick | null => kept[place] ?? null,
  keep(place: PlaceId, trick: BestTrick) {
    if (trick.points <= (kept[place]?.points ?? 0)) return
    kept = { ...kept, [place]: trick }
    try { localStorage.setItem(KEY, JSON.stringify(kept)) } catch { /* see above */ }
  },
}
