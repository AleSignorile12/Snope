import type { PlaceId } from '../look/places'
import { makeRail, type Jump, type Rail, type RailKind } from './park'

/** A rail that leads up to a jump: metres of snow in between, how long it is, and how far beside the middle it starts and ends. */
const UP = { gap: 12, long: 20, from: 3.4, to: { small: 1.8, big: 2 } } as const
/** A second rail in line with the first: metres of snow in between, enough for its own little ramp. */
const NEXT = { gap: 9, long: 18 } as const

/** Left out, by where they would start: the ride behind the website goes over the snow in front of these. /lab?sheet=lines finds them. */
export const IN_THE_WAY: Partial<Record<PlaceId, number[]>> = { patagonia: [1192, 1251, 3750, 3836], norway: [959, 1257, 2047, 4556] }

interface Ground {
  /** The middle of whichever run this is on. Null past its end. */
  line: (at: { x: number; z: number }) => ((z: number) => number | null) | null
  /** Taken by a jump or a landing, or on ice. */
  taken: (x: number, z: number, but: Jump | null) => boolean
}

/** Rails to go from one thing to the next: from a rail onto a jump, and from a rail onto a rail. They come out marked as links. */
export function linkRails(ramps: Jump[], rails: Rail[], kinds: RailKind[], { line, taken }: Ground) {
  const made: Rail[] = []
  const lay = (kind: RailKind, x: number, z: number, dx: number, long: number, but: Jump | null, after: Rail | null) => {
    for (let k = -4; k <= long + 2; k += 2) if (taken(x + (dx * k) / long, z - k, but)) return false
    // Room on both sides, and in front of whatever is next.
    const near = (o: Rail) => [0, 0.25, 0.5, 0.75, 1].some((a) => {
      const k = (z - (o.z - o.long * a)) / long
      return k > -0.45 && k < 1.5 && Math.abs(x + dx * k - o.x - o.dx * a) < 2.8
    })
    if ([...rails, ...made].some((o) => o !== after && near(o))) return false
    made.push({ ...makeRail(kind, x, z, dx, long), link: true })
    return true
  }
  ramps.forEach((r, i) => {
    // The biggest ones need a clear run up.
    if (i % 5 === 4 || r.size === 'huge') return
    const mid = line(r)
    const [end, start] = [r.z + UP.gap, r.z + UP.gap + UP.long]
    const [a, b] = [mid?.(start), mid?.(end)]
    if (a == null || b == null ) return
    for (const s of i % 2 ? [1, -1] : [-1, 1]) {
      // Clear of the middle of the run, and of the straight line to the jump.
      const x = s * Math.max(s * a, s * r.x) + s * UP.from
      if (Math.abs(x - r.x) < 9 && lay(kinds[i % kinds.length], x, start, r.x + s * UP.to[r.size] - x, UP.long, r, null)) return
    }
  })
  rails.forEach((r, i) => {
    if (i % 3) return
    const mid = line(r)
    const z = r.z - r.long - NEXT.gap
    const [a, b] = [mid?.(z), mid?.(z - NEXT.long)]
    if (a == null || b == null) return
    // Straight ahead as you come off the first one, then halfway back to the way the run goes.
    const lean = r.dx / r.long
    lay(kinds[(i + 1) % kinds.length], r.x + r.dx + lean * NEXT.gap, z, (lean * NEXT.long + b - a) / 2, NEXT.long, null, r)
  })
  return made
}
