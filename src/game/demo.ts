import { NO_TRACK, type Pose } from '../rider/pose'
import { layout, solidsNear } from '../world/layout'
import { LEAD, railAt, SIZES, type Rail } from '../world/park'
import { GATE_HALF, groundAt, rampAt } from '../world/props'
import { down, height, pathX } from '../world/terrain'

export const SPEED = 16
/** How a flight bends down over the metres flown: the game's own gravity at this speed. */
const FALL = 13 / (2 * SPEED * SPEED)
/** Metres to line up before a jump or rail, and to find the run again after it. */
const [BEFORE, AFTER] = [28, 40]
/** Rails this far beside the run are worth a detour, if it can bend there gently: the most the line turns, in radians a metre. */
const [ASIDE, BEND] = [7.5, 0.1]
/** A bend this long is always there around a hop, however close its neighbours are. */
const LEAST = 10
/** Metres to keep from the pole of a gate. */
const ROOM = 0.9
/** The ride behind the website starts among the trees and goes round again before the lift. */
const FROM = 640
const LAST = 3380

/** The moment the self-riding run passes z. */
export const clockAt = (z: number) => (-z - FROM) / SPEED

/** Something on the way that is ridden to its end and left through the air. */
interface Hop {
  /** Where it starts and ends, and how far it runs to the side in between. */
  x: number; z: number; dx: number; lip: number
  /** Where it lands. Until then the line stays straight. */
  end: number
  rail?: Rail
  /** Where the snow leading up to it begins. */
  start: number
  /** Height and steepness when leaving, both for height, and metres until the snow. */
  y: number; rise: number; flight: number
  tilt: number
  /** Metres of lining up before it and drifting back after it. Shared with a neighbour that is close. */
  before: number; after: number
  /** The most it may take to drift back: less where something stands in the way. */
  out: number
}
let known: { of: typeof layout; hops: Hop[] } | null = null
/** Small steps aside where a gate's pole would be in the way. */
let pushes: { z: number; by: number }[] = []

const smooth = (k: number) => {
  const c = Math.max(0, Math.min(1, k))
  return c * c * c * (c * (c * 6 - 15) + 10)
}
/** How much a hop holds the line at z: all of it from its start to its end. */
const hold = (h: Hop, z: number) => (z > h.end ? smooth((h.start + h.before - z) / h.before) : 1 - smooth((h.end - z) / h.after))

/** The rider's line: down the middle of the run, but straight up every jump and along every rail that stands on it. */
function lineOf(hops: Hop[], z: number) {
  const x = pathX(z)
  let [sum, off, free] = [0, 0, 1]
  for (const h of hops) {
    if (z > h.start + h.before || z < h.end - h.after) continue
    const w = hold(h, z)
    // In line with it on both sides too, so nothing bends sharply at its ends.
    const k = (h.z - z) / (h.z - h.lip)
    sum += w
    // On a jump or a rail there is no stepping aside.
    free = Math.min(free, smooth(Math.max(z - h.start, h.end - z, 0) / 10))
    off += w * (h.x + h.dx * k - x)
  }
  let aside = 0
  for (const p of pushes) if (Math.abs(p.z - z) < 15) aside += p.by * (1 - smooth(Math.abs(p.z - z) / 15))
  return x + off / Math.max(1, sum) + aside * free
}

/** Where a hop's own line is at z, also before and after it. */
const along = (h: Hop, z: number) => h.x + (h.dx * (h.z - z)) / (h.z - h.lip)

/** How it is left, and where that lands you: straight on, by gravity. */
function fly(h: Hop, line = (z: number) => along(h, z)): Hop {
  const top = (z: number) => (h.rail ? railAt(h.rail, (h.z - z) / h.rail.long) : groundAt(line(z), z))
  const y = top(h.lip + 1e-4)
  const rise = (y - top(h.lip + 0.5)) / 0.5
  let s = 0.5
  while (s < 80 && y + rise * s - FALL * s * s > groundAt(line(h.lip - s), h.lip - s)) s += 0.05
  return { ...h, y, rise, flight: s, end: h.end || h.lip - s, tilt: -Math.atan(rise) }
}

/** There is room to get from one to the next without a sharp bend. A bend's hardest moment is 5.8 times its width over its length squared. */
const room = (a: Hop, b: Hop) => a.end - b.start >= Math.max(LEAST - 2, Math.sqrt((5.8 * Math.abs(along(a, a.end) - b.x)) / BEND))

/** Shares out the room between them, and steps aside for the gates. */
function join(list: Hop[], middle: Set<number>): Hop[] {
  const hops = list.map((h) => ({ ...h, before: BEFORE, after: h.out }))
  hops.forEach((h, i) => {
    const next = hops[i + 1]
    // From one jump to the next down the middle, the flight bends along with the run.
    if (!h.rail && (!next || middle.has(next.z) || h.end - next.start > BEFORE + h.out)) h.end = h.lip
    if (!next) return
    if (h.end - next.start < LEAST) h.end = Math.min(h.lip, next.start + LEAST)
    const gap = h.end - next.start
    // Straight from one to the other, without a detour by the middle of the run.
    if (gap < BEFORE + h.out) h.after = next.before = gap
  })
  pushes = []
  pushes = layout.gates.flatMap(({ x, z }) => {
    const at = lineOf(hops, z)
    const off = [at - x - GATE_HALF, at - x + GATE_HALF].reduce((a, b) => (Math.abs(a) < Math.abs(b) ? a : b))
    return Math.abs(off) < ROOM ? [{ z, by: Math.sign(off) * (ROOM - Math.abs(off)) }] : []
  })
  return hops
}

/** The way to this hop, along it or away from it runs into something. */
function blocked(hops: Hop[], { rail, start, lip, flight }: Hop): boolean {
  const [from, to] = [start + BEFORE, lip - flight - AFTER]
  const near = (z: number) => z < from && z > to
  const above = (z: number) => hops.some((h) => z < h.lip - 1 && z > h.lip - h.flight * 0.8)
  if (layout.gates.some((g) => near(g.z) && [-1, 1].some((s) => Math.abs(lineOf(hops, g.z) - g.x - s * GATE_HALF) < 0.6))) return true
  const ridden = new Set(hops.map((h) => h.rail))
  for (let z = from; z > to; z--) {
    const x = lineOf(hops, z)
    for (const t of solidsNear(x, z)) if (Math.hypot(t.x - x, t.z - z) < t.r + 0.7) return true
    if (above(z)) continue
    for (const r of layout.rails) if (r !== rail && !ridden.has(r) && z < r.z + LEAD && z > r.z - r.long && Math.abs(r.x + (r.dx * (r.z - z)) / r.long - x) < (z > r.z - 1 ? 2.4 : 0.9)) return true
  }
  return false
}

/** Works out the jumps and rails of the mountain in use, once: every jump on the main run, and all rails there is room for. */
function course(): Hop[] {
  if (known?.of === layout) return known.hops
  const blank = { y: 0, rise: 0, flight: 0, end: 0, tilt: 0, before: BEFORE, after: AFTER, out: AFTER }
  const beside = (r: Rail) => Math.abs(r.x - pathX(r.z))
  const all = [
    ...layout.ramps.filter((r) => r.main).map((r) => ({ ...blank, x: r.x, z: r.z, start: r.z, dx: 0, lip: r.z - SIZES[r.size].long })),
    ...layout.rails.filter((r) => !r.link && beside(r) < ASIDE && r.z - r.long > 14 - down(LAST)).map((r) => ({ ...blank, x: r.x, z: r.z, start: r.z + LEAD, dx: r.dx, lip: r.z - r.long, rail: r })),
  ].map((h) => fly(h)).sort((a, b) => b.z - a.z)
  // Jumps and rails in the middle always count. The others fit in between, the first ones first.
  const fixed = all.filter((h) => !h.rail || beside(h.rail) < 1.5)
  const middle = new Set(fixed.map((h) => h.z))
  let hops = join(fixed, middle)
  // The others are tried one by one, and stay where there is room and nothing in the way.
  for (const h of all) {
    if (middle.has(h.z)) continue
    const at = hops.findIndex((o) => o.z < h.z)
    const [last, next] = [at < 0 ? hops[hops.length - 1] : hops[at - 1], hops[at]]
    if ((last && !room(last, h)) || (next && !room(h, next))) continue
    const more = join([...hops, h].sort((a, b) => b.z - a.z), middle)
    if (!blocked(more, h)) hops = more
  }
  // Whoever rides off a rail towards another one turns back sooner.
  for (const { z } of hops) for (let out = AFTER - 8; out >= 16 && blocked(hops, hops.find((h) => h.z === z)!); out -= 8) {
    const less = join(hops.map((h) => (h.z === z ? { ...h, out } : h)), middle)
    if (out === 16 || !blocked(less, less.find((h) => h.z === z)!)) hops = less
  }
  // The gates of the line that was kept, not of the last one tried.
  hops = join(hops, middle)
  // The line is final now, so this is where each flight really ends.
  hops = hops.map((h) => fly(h, (z) => lineOf(hops, z)))
  known = { of: layout, hops }
  return hops
}

const part = (v: number) => Math.max(0, Math.min(1, v))

/** The self-riding run behind the website. A pure function of time, so sheets repeat exactly. */
export function demoPose(t: number): Pose {
  const z = -((((t * SPEED + FROM) % down(LAST)) + down(LAST)) % down(LAST))
  const hops = course()
  const line = (at: number) => lineOf(hops, at)
  const slope = (at: number) => (line(at + 0.5) - line(at - 0.5))
  const x = line(z)
  const turn = (slope(z - 3) - slope(z + 3)) * 3.4
  // The last thing left behind, and metres since.
  const last = hops.filter((h) => h.lip >= z).pop()
  const flown = last ? last.lip - z : 1e9
  const FLIGHT = last?.flight ?? 1
  const jump = !!last && !last.rail
  const air = flown < FLIGHT
  const sliding = hops.find((h) => h.rail && z <= h.z && z > h.lip)
  // Another way of doing things after every jump. Turns are flat out at that moment, so nothing jumps.
  const n = hops.filter((h) => !h.rail && h.lip >= z).length
  const k = Math.min(1, flown / FLIGHT)
  const landed = Math.max(0, flown - FLIGHT)
  const ease = k * k * (3 - 2 * k)
  /** Tilt of what is under the board, never looking past the end of it. */
  const tilt = (at: number) => {
    const [a, b] = [at + 0.8, Math.max(at - 0.8, hops.find((h) => h.lip < at)?.lip ?? -1e9)]
    const top = (p: number) => {
      const on = hops.find((h) => h.rail && p <= h.z && p > h.lip)
      return on ? railAt(on.rail!, (on.z - p) / on.rail!.long) : height(line(p), p) + rampAt(line(p), p)
    }
    return Math.atan((top(a) - top(b + 1e-4)) / (a - b))
  }
  return {
    x, z, speed: SPEED,
    y: air ? last!.y + last!.rise * flown - FALL * flown * flown : sliding ? railAt(sliding.rail!, (sliding.z - z) / sliding.rail!.long) : groundAt(x, z),
    heading: Math.atan(slope(z)),
    pitch: air ? last!.tilt + (tilt(last!.lip - FLIGHT) - last!.tilt) * smooth(k) : tilt(z),
    carve: air || sliding ? 0 : Math.max(-1, Math.min(1, turn)) * part(landed / 8),
    brake: 0, crouch: sliding ? 0.3 : Math.abs(turn) * 0.3 * (air ? 1 - smooth(flown / 4) : part(landed / 8)),
    rail: !!sliding,
    lift: sliding ? 0.4 : air && jump ? smooth(flown / 4) * smooth((FLIGHT - flown) / 4) : 0,
    land: landed > 0 ? part(landed / 1.6) * part((14 - landed) / 12) * (jump ? 1 : 0.4) : 0,
    grab: air && jump ? part(k * 5 - 0.4) * part((1 - k) * 5 - 0.6) : 0, take: { left: n, right: n + 1, tuck: n, air: n, spin: n, flip: n, land: n + 1 }, spin: air && jump ? ease * Math.PI * 2 : 0, flip: 0, sit: 0, air, ground: groundAt,
    trailX: (behind) => {
      const at = z + behind
      return hops.some((h) => at <= (h.rail ? h.z + 0.5 : h.lip) && at > h.lip - h.flight) ? NO_TRACK : line(at)
    },
  }
}
