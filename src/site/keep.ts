import type { TimeId } from '../look/palettes'
import type { PlaceId } from '../look/places'

/** Where a ride was, so nothing the browser does can throw it away. */
export interface Spot { x: number; z: number; score: number; place: PlaceId; time: TimeId }
const KEY = 'snope-ride-now'

/** Holds on to the ride while playing: a swipe back only pauses, and a reload carries on from the same spot. */
export const keep = {
  read(): Spot | null {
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
    const wheel = (e: WheelEvent) => { if (!(e.target as Element).closest?.('dialog')) e.preventDefault() }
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
