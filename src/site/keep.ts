import type { TimeId } from '../look/palettes'
import type { PlaceId } from '../look/places'

/** Where a ride was, so nothing the browser does can throw it away. */
export interface Spot { x: number; z: number; score: number; place: PlaceId; time: TimeId; /** The mascots who were along. */ pets?: string[] }
const KEY = 'snope-ride-now'
/** Only while developing: /?lost starts far off the map, where mountain rescue comes. /?lost=norway&at=night for another place and time. */
const lost = (): Spot | null => {
  const asked = new URLSearchParams(location.search)
  return asked.has('lost') ? { x: 750, z: -1500, score: 100, place: (asked.get('lost') || 'alps') as PlaceId, time: (asked.get('at') || 'day') as TimeId, pets: ['chicco'] } : null
}

/** Holds on to the ride while playing: a swipe back only pauses, and a reload carries on from the same spot. */
export const keep = {
  read(): Spot | null {
    if (import.meta.env.DEV && lost()) return lost()
    try {
      const s = JSON.parse(sessionStorage.getItem(KEY) ?? 'null')
      return s && [s.x, s.z, s.score].every(Number.isFinite) ? s : null
    } catch { return null }
  },
  write(spot: Spot) { try { sessionStorage.setItem(KEY, JSON.stringify(spot)) } catch { /* private window */ } },

  /** Returns what to call when the ride is over. */
  hold(pause: () => void) {
    const enter = () => history.pushState({ ride: true }, '')
    if (!history.state?.ride) enter()
    const back = () => {
      enter()
      pause()
    }
    // Two fingers sideways on a trackpad means "previous page" to a browser. Not up here.
    const wheel = (e: WheelEvent) => { if (!(e.target as Element).closest?.('dialog, [data-card]')) e.preventDefault() }
    addEventListener('popstate', back)
    addEventListener('wheel', wheel, { passive: false })
    return () => {
      removeEventListener('popstate', back)
      removeEventListener('wheel', wheel)
      try { sessionStorage.removeItem(KEY) } catch { /* private window */ }
      if (history.state?.ride) history.back()
    }
  },
}
