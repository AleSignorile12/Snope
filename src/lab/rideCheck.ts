import { coinsFor, everything, priceOf, strayPrices } from '../game/prices'
import { Run } from '../game/run'
import { PLACES, type PlaceId } from '../look/places'
import { layout, useMountain } from '../world/layout'
import type { Rail } from '../world/park'
import { mountain, pathX, sideX } from '../world/terrain'

/** /lab?sheet=ride: a test driver rides every mountain three ways. Shows whether each can be ridden and every find reached. */
export function rideCheck(app: HTMLElement) {
  const lines: string[] = []
  const ride = (aim: (z: number) => number) => {
    const run = new Run()
    const count: Record<string, number> = {}
    const falls: string[] = []
    const found = new Set<string>()
    let [t, air, longest, off, coins] = [0, 0, 0, 0, 0]
    while (t < 420 && !count.bottom) {
      const ahead = Math.max(8, run.speed * 0.55)
      const want = Math.atan2(run.x - aim(run.z - ahead), ahead)
      const steer = run.air ? 0 : Math.max(-1, Math.min(1, (run.heading - want) * 4))
      for (const e of run.step(1 / 60, { steer: run.air ? 0 : steer || 0.001, push: 0, jump: false, grab: false })) {
        count[e.kind] = (count[e.kind] ?? 0) + 1
        if (e.kind === 'fall') falls.push(`${Math.round(-run.z)}/${Math.round(run.x - aim(run.z))}`)
        if (e.kind === 'trick') coins += coinsFor(e.points)
        if (e.kind === 'find') found.add(e.name)
      }
      t += 1 / 60
      air = run.air ? air + 1 / 60 : 0
      longest = Math.max(longest, air)
      off = Math.max(off, Math.abs(run.x - aim(run.z)))
    }
    return { found, text: `${Math.round(t)} s, ${coins} coins, ${JSON.stringify(count)}, longest jump ${longest.toFixed(1)} s, ended ${Math.round(run.x)} m across, falls at ${falls.join(' ') || '-'}` }
  }
  for (const place of Object.keys(PLACES) as PlaceId[]) {
    useMountain(place)
    const all = new Set<string>()
    const go = (name: string, aim: (z: number) => number) => {
      const r = ride(aim)
      r.found.forEach((f) => all.add(f))
      lines.push(`${place} ${name}: ${r.text}`)
    }
    go('main run', pathX)
    mountain.runs.forEach((run, i) => go(`side run ${i + 1}`, (z) => sideX(run, z) ?? pathX(z)))
    // Out past the edge of the map and on, both ways.
    for (const way of [-1, 1]) go(way < 0 ? 'far left' : 'far right', (z) => pathX(0) + way * Math.max(0, -z - 200) * 2.2)
    layout.finds.forEach((f) => {
      // Down the main run, then straight across the hill.
      // A few starting points, as a jump in the way can carry you past.
      const tries = [170, 120, 230].map((from) => () => ride((z) => (z < f.z + from && z > f.z - 5 ? f.x + (f.solid ? f.solid + 4 : 0) : pathX(z))))
      const got = tries.some((attempt) => {
        const r = attempt()
        r.found.forEach((n) => all.add(n))
        return r.found.has(f.name)
      })
      if (!got) lines.push(`  missed: ${f.name}`)
    })
    // Every rail: aimed at from 20 m above, straight on, not jumping.
    const [names, missed]: [Record<string, number>, string[]] = [{}, []]
    for (const r of layout.rails) {
      const run = new Run({ x: r.x, z: r.z + 20 })
      let name = ''
      for (let i = 0; i < 60 * 9 && !name; i++) {
        const want = Math.atan2(run.x - r.x, Math.max(6, run.z - r.z + 6))
        const steer = run.air || run.sliding ? (i % 40 < 20 ? 1 : 0) : Math.max(-1, Math.min(1, (run.heading - want) * 4)) || 0.001
        for (const e of run.step(1 / 60, { steer, push: 0, jump: false, grab: false })) if (e.kind === 'trick' && / m$/.test(e.name)) name = e.name.split(',')[0]
      }
      if (name) names[name] = (names[name] ?? 0) + 1
      else missed.push(`${r.kind} at ${Math.round(-r.z)}`)
    }
    lines.push(`${place} rails: ${layout.rails.length}, ridden ${JSON.stringify(names)}, missed ${missed.join(', ') || '-'}`)
    // Rails side by side: onto the first, then a jump to the other.
    const pairs = layout.rails.flatMap((a) => layout.rails.filter((b) => a !== b && a.z === b.z && Math.abs(a.x - b.x) < 4).map((b) => [a, b]))
    const along = (r: Rail, z: number) => r.x + (r.dx * (r.z - z)) / r.long
    const over = pairs.map(([a, b]) => {
      const run = new Run({ x: a.x, z: a.z + 8 })
      run.speed = 12
      let [on, both, closest] = [0, false, 9]
      for (let i = 0; i < 300 && !both; i++) {
        on += run.sliding ? 1 : 0
        const steer = on > 14 ? Math.sign(b.x - a.x) : 0
        run.step(1 / 60, { steer, push: 0, jump: on > 4 && on < 20, grab: false })
        if (on > 18 && run.z > b.z - b.long) closest = Math.min(closest, Math.abs(run.x - along(b, run.z)))
        both = on > 18 && run.sliding && Math.abs(run.x - along(b, run.z)) < Math.abs(run.x - along(a, run.z))
      }
      const side = Math.sign(b.x - a.x)
      return both ? 'ok' : `NO at ${Math.round(-a.z)} ${side > 0 ? 'to the right' : 'to the left'}, ${((b.y0 - a.y0)).toFixed(2)} m higher, slid ${on} frames, missed by ${closest.toFixed(1)}`
    })
    const most = Math.max(0, ...layout.rails.map((r) => r.long))
    lines.push(`${place} has: ${['small', 'big', 'huge'].map((s) => `${layout.ramps.filter((r) => r.size === s).length} ${s}`).join(', ')} jumps; ${[...new Set(layout.rails.map((r) => r.kind))].map((k) => `${layout.rails.filter((r) => r.kind === k).length} ${k}`).join(', ') || 'no rails'}, ${Math.min(most, ...layout.rails.map((r) => r.long))} to ${most} m`)
    lines.push(`${place} rail to rail: ${over.join(', ')}`)
    // Every big jump, ridden straight at full speed: how long in the air, and how it ends.
    const flights = layout.ramps.filter((r) => r.size !== 'small').map((r) => {
      const run = new Run({ x: r.x, z: r.z + 30 })
      run.speed = 20
      let [t, end] = [0, '?']
      for (let i = 0; i < 60 * 12 && end === '?'; i++) {
        const want = Math.atan2(run.x - r.x, 14)
        const over = run.z < r.z - 5
        const events = run.step(1 / 60, { steer: over ? 0 : Math.max(-1, Math.min(1, (run.heading - want) * 4)), push: over || run.air ? 0 : 1, jump: false, grab: false })
        if (over && run.air) t += 1 / 60
        if (events.some((e) => e.kind === 'fall')) end = 'FALL'
        else if (over && t > 0.3 && !run.air) end = 'ok'
      }
      return `${r.size} ${Math.round(-r.z)}${r.main ? '' : '*'} ${t.toFixed(1)}s ${end}`
    })
    lines.push(`${place} big jumps (* side run): ${flights.join(', ')}`)
    lines.push(`${place}: ${all.size} of ${layout.finds.length} finds reached`, '')
  }
  lines.push(`prices without an item: ${strayPrices().join(', ') || '-'}; everything together ${everything().reduce((n, k) => n + priceOf(k), 0)} coins`)
  const note = document.createElement('pre')
  note.textContent = lines.join('\n')
  app.append(note)
}
