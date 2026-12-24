import { Run } from '../game/run'
import { PLACES, type PlaceId } from '../look/places'
import { layout, useMountain } from '../world/layout'
import { mountain, pathX, sideX } from '../world/terrain'

/** /lab?sheet=ride: a test driver rides every mountain three ways. Shows whether each can be ridden and every find reached. */
export function rideCheck(app: HTMLElement) {
  const lines: string[] = []
  const ride = (aim: (z: number) => number) => {
    const run = new Run()
    const count: Record<string, number> = {}
    const falls: string[] = []
    const found = new Set<string>()
    let [t, air, longest, off] = [0, 0, 0, 0]
    while (t < 420 && !count.bottom) {
      const ahead = Math.max(8, run.speed * 0.55)
      const want = Math.atan2(run.x - aim(run.z - ahead), ahead)
      const steer = run.air ? 0 : Math.max(-1, Math.min(1, (run.heading - want) * 4))
      for (const e of run.step(1 / 60, { steer: run.air ? 0 : steer || 0.001, push: 0, jump: false, grab: false })) {
        count[e.kind] = (count[e.kind] ?? 0) + 1
        if (e.kind === 'fall') falls.push(`${Math.round(-run.z)}/${Math.round(run.x - aim(run.z))}`)
        if (e.kind === 'find') found.add(e.name)
      }
      t += 1 / 60
      air = run.air ? air + 1 / 60 : 0
      longest = Math.max(longest, air)
      off = Math.max(off, Math.abs(run.x - aim(run.z)))
    }
    return { found, text: `${Math.round(t)} s, ${JSON.stringify(count)}, longest jump ${longest.toFixed(1)} s, ended ${Math.round(run.x)} m across, falls at ${falls.join(' ') || '-'}` }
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
      const r = ride((z) => (z < f.z + 170 && z > f.z - 5 ? f.x + (f.solid ? f.solid + 4 : 0) : pathX(z)))
      r.found.forEach((n) => all.add(n))
      if (!r.found.has(f.name)) lines.push(`  missed: ${f.name}, ${r.text}`)
    })
    lines.push(`${place}: ${all.size} of ${layout.finds.length} finds reached`, '')
  }
  const note = document.createElement('pre')
  note.textContent = lines.join('\n')
  app.append(note)
}
