import { trick } from '../game/tricks'
import { Run } from '../game/run'
import { PLACES, type PlaceId } from '../look/places'
import { clear, station } from '../game/station'
import { down, pathX } from '../world/terrain'
import { layout, useMountain } from '../world/layout'
import { covers, roofOf, slopeAt } from '../world/roofs'

/** /lab?sheet=walls: rides, flies and drops into every house on every mountain. Nobody may end up inside, or get stuck. Also what tricks pay. */
export function wallCheck(app: HTMLElement) {
  const lines: string[] = []
  for (const place of Object.keys(PLACES) as PlaceId[]) {
    useMountain(place)
    const [inside, stuck]: [string[], string[]] = [[], []]
    let [deepest, falls, n] = [9, 0, 0]
    // Below the finish the ride is over.
    for (const h of layout.houses.filter((h) => h.z > -down(3440))) for (const [aside, up] of [[0, 0], [1.6, 0], [-h.w * 0.45, 0], [0.4, 4]]) {
      const r = h.w * 0.58
      const run = new Run({ x: h.x + aside, z: h.z + 26 })
      run.speed = 16
      if (up) run.drop(up, 3, 16)
      n++
      let t = 0
      for (; t < 12 && run.z > h.z - r - 6; t += 1 / 60) {
        for (const e of run.step(1 / 60, { steer: 0.001, push: 0, jump: false, grab: false, press: true })) if (e.kind === 'fall') falls++
        const off = Math.hypot(run.x - h.x, run.z - h.z) - r
        // Above the roof is fine.
        const p = run.pose()
        const attic = covers(h, p.x, p.z) ? p.y < slopeAt(h, p.x) - 0.7 : p.y < roofOf(h).eave - 0.7
        if (attic) deepest = Math.min(deepest, off)
        if (attic && off < -0.6) inside.push(`${Math.round(-h.z)}/${aside.toFixed(0)}/${up}`)
      }
      if (t >= 12 && Math.hypot(run.x - h.x, run.z - h.z) < r + 8) stuck.push(`${Math.round(-h.z)}/${aside.toFixed(0)}/${up}`)
    }
    lines.push(`${place}: ${n} tries, ${falls} falls, deepest ${deepest.toFixed(2)} m, inside ${[...new Set(inside)].join(' ') || '-'}, stuck ${stuck.join(' ') || '-'}`)
  }
  // Dropped onto every roof: the peak has to work as a rail, the sides as snow, and everyone has to get down again.
  for (const place of Object.keys(PLACES) as PlaceId[]) {
    useMountain(place)
    for (const [what, aside, steer] of [['peak', 0, 0.001], ['side', 0.55, 0.001], ['other side', -0.8, 0.001], ['side, turning up to the peak', 0.6, -1], ['side, stopping', 0.6, 0]] as const) {
      let [n, up, rail, falls, longest] = [0, 0, 0, 0, 0]
      const bad: string[] = []
      for (const h of layout.houses.filter((h) => h.z > -down(3400))) {
        const { half, front, top, back } = roofOf(h)
        const run = new Run({ x: h.x + aside * half, z: front - 0.6 })
        run.drop(0, 0, what === 'side, stopping' ? 1 : 9)
        run.y = Math.max(run.y, slopeAt(h, run.x) + 0.8)
        n++
        let [on, slid, t] = [0, false, 0]
        let was = run.y
        for (; t < 14 && run.z > back - 14; t += 1 / 60) {
          for (const e of run.step(1 / 60, { steer: on && !slid && !run.air ? steer : 0.001, push: what === 'side, stopping' && on && t < 3 && !run.air ? -1 : 0, jump: false, grab: false, press: true })) if (e.kind === 'fall') falls++
          const p = run.pose()
          if (p.roof) on += 1 / 60
          slid ||= !!p.roof && run.sliding
          if (p.y > top + 2.5 || p.y - was > 0.65 || (covers(h, p.x, p.z) && p.y < slopeAt(h, p.x) - 0.7 && Math.hypot(p.x - h.x, p.z - h.z) < h.w * 0.58 - 0.6)) bad.push(`${Math.round(-h.z)}`)
          was = p.y
        }
        if (on > 0.1) up++
        if (slid) rail++
        if (t >= 14) bad.push(`${Math.round(-h.z)} stays up`)
        longest = Math.max(longest, on)
      }
      lines.push(`${place} roofs, ${what}: ${up}/${n} ridden, ${rail} slid the peak, ${falls} falls, at most ${longest.toFixed(1)} s, wrong ${[...new Set(bad)].join(' ') || '-'}`)
    }
  }
  // Wherever a ride ends, the lift and the cannon need room.
  for (const place of Object.keys(PLACES) as PlaceId[]) {
    useMountain(place)
    let [n, moved, far] = [0, 0, 0]
    const tight: string[] = []
    for (let d = 3488; d <= 3530; d += 3) for (let off = -120; off <= 120; off += 2) {
      const z = -down(d)
      const s = station(pathX(z) + off, z)
      n++
      if (s.moved) { moved++; far = Math.max(far, Math.abs(s.x - pathX(z) - off)) }
      if (!clear(s.x, s.z)) tight.push(`${d}/${off}`)
    }
    lines.push(`${place}: ${n} places to stop, ${moved} need a move, at most ${far.toFixed(0)} m, no room at ${tight.length} ${tight.slice(0, 6).join(' ')}`)
  }
  const turn = Math.PI
  for (const [name, spin, flip, grabs, time] of [['180', 1, 0, [], 0.8], ['360', 2, 0, [], 1.1], ['360 indy 0.5 s', 2, 0, [['indy', 0.5]], 1.2], ['720', 4, 0, [], 1.8], ['1080', 6, 0, [], 2.4], ['backflip', 0, 1, [], 1.4], ['double cork 720', 4, 2, [], 2.6], ['method 2.5 s', 0, 0, [['method', 2.5]], 2.8]] as [string, number, number, [never, number][], number][])
    lines.push(`${name}: ${trick({ ride: 'board', switch: false, spin: spin * turn, flip: flip * turn * 2, grabs, time })?.points} points`)
  const pre = document.createElement('pre')
  pre.textContent = lines.join('\n')
  app.append(pre)
}
