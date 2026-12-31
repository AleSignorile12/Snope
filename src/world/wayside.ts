import type { PlaceId } from '../look/places'
import { ALWAYS, DETAILS, WAYSIDE, type DetailKind, type Standing } from './details'
import { seeded } from './random'
import { down, mountain, pathX, sideX, STRETCH } from './terrain'

/** Metres between two things beside a run, at least, and how much more there can be. */
const [MAIN, SIDE] = [[30, 28], [66, 52]]
/** From the middle of the run: as near as anything may stand, and as far as you still notice it. */
const [NEAR, FAR] = [9.8, 26]
/** No two of the same kind this close together. */
const AGAIN = 130

/** Small things beside every run, in what the trees and houses leave free: nothing that was there before moves.
    free: whether nothing else needs this spot. hit: whether something hard stands within so many metres. */
export function wayside(place: PlaceId, free: (x: number, z: number) => boolean, hit: (x: number, z: number, r: number) => boolean): Standing[] {
  const rand = seeded(place.charCodeAt(1) * 211 + 5)
  const all: Standing[] = []
  const fits = (x: number, z: number, room: number) =>
    free(x, z) && [-1, 1].every((s) => free(x + s * room, z) && free(x, z + s * room)) && !hit(x, z, room + 0.7) &&
    all.every((o) => Math.hypot(o.x - x, o.z - z) > room + DETAILS[o.kind].room + 3)
  /** Looks for room beside the run: near it first, then further out, a little up or down. */
  const stand = (kind: DetailKind, line: (z: number) => number | null, z0: number, way: number, tries = 26) => {
    const { room } = DETAILS[kind]
    for (let i = 0; i < tries; i++) {
      const z = z0 + (i % 2 ? 1 : -1) * (i % 5) * 2
      const mid = line(z)
      if (mid === null) return false
      const x = mid + way * (NEAR + room * 0.8 + (i / tries) * (FAR - NEAR) + rand() * 2)
      // Turned a little towards whoever comes down the run.
      if (fits(x, z, room)) return !!all.push({ kind, x, z, turn: -way * (0.15 + rand() * 0.5) })
    }
    return false
  }
  const pick = (depth: number, x: number, z: number) => {
    const list = WAYSIDE[place].filter(([kind, , from, to]) => depth >= from && depth < to && !all.some((o) => o.kind === kind && Math.hypot(o.x - x, o.z - z) < (kind === 'fence' || kind === 'crooked' || kind === 'rocks' ? AGAIN / 2 : AGAIN)))
    let left = rand() * list.reduce((sum, [, often]) => sum + often, 0)
    return list.find(([, often]) => (left -= often) < 0)?.[0]
  }
  /** As if every mountain were as short as the Alps. */
  const alike = (d: number) => (d < STRETCH ? d : Math.max(STRETCH, d - mountain.extra))

  for (const [kind, at] of ALWAYS[place] ?? []) for (let i = 0; i < 12; i++) if (stand(kind, pathX, -down(at) - i * 7, i % 2 ? 1 : -1, 60)) break
  const line = (from: number, to: number, [least, more]: number[], at: (z: number) => number | null) => {
    let way = 1
    for (let d = from; d < to; d += least + rand() * more) {
      const x = at(-d)
      if (x === null) continue
      way = rand() < 0.8 ? -way : way
      const kind = pick(alike(d), x, -d)
      if (kind) stand(kind, at, -d, way)
    }
  }
  line(45, mountain.length - 60, MAIN, pathX)
  for (const run of mountain.runs) line(run[0] + 60, run[1] - 60, SIDE, (z) => sideX(run, z))
  return all
}
