import { demoPose } from '../game/demo'
import type { TimeId } from '../look/palettes'
import { PLACES, type PlaceId } from '../look/places'
import type { Pose } from '../rider/pose'
import { DETAILS } from '../world/details'
import { layout, useMountain } from '../world/layout'
import { groundAt } from '../world/props'
import { Stage } from '../world/stage'
import { mountain, pathX } from '../world/terrain'
import { saveSheet } from './lookSheet'

/** /lab?sheet=wayside&time=day&place=alps,japan: the small things beside the runs, one of each kind up close, then the ride past them, with cost against a mountain without them. */
export function waysideSheet(app: HTMLElement, params: URLSearchParams) {
  const [w, h, cols] = [400, 225, 6]
  const time = (params.get('time') ?? 'day') as TimeId
  const places = (params.get('place')?.split(',') ?? Object.keys(PLACES)) as PlaceId[]
  const source = document.createElement('canvas')
  const stage = new Stage(source)
  stage.setTime(time)
  stage.setSize(w, h, 2)
  const at = (x: number, z: number): Pose => ({ ...demoPose(0), x, z, y: groundAt(x, z), heading: 0, pitch: 0, carve: 0, crouch: 0, air: false, spin: 0, grab: 0, trailX: () => x })
  const note = document.createElement('pre')
  app.append(note)
  const cost = (place: PlaceId) => {
    stage.setPlace(place)
    let [calls, most, sum] = [0, 0, 0]
    for (let i = 0; i < 24; i++) {
      const z = -80 - (i / 24) * (mountain.length - 200)
      stage.render(i, at(pathX(z), z))
      ;[calls, most, sum] = [Math.max(calls, stage.stats.calls), Math.max(most, stage.stats.triangles), sum + stage.stats.triangles / 24]
    }
    return `${calls} calls, ${Math.round(sum / 1000)}k triangles on average, ${Math.round(most / 1000)}k at most`
  }
  for (const place of places) {
    useMountain(place)
    const { details } = layout
    const kinds = Object.keys(DETAILS).filter((k) => details.some((d) => d.kind === k))
    const depths = [120, 700, 1100, 1500, 2100, 2700].map((d) => -d - 40)
    const all = document.createElement('canvas')
    ;[all.width, all.height] = [w * 2 * cols, h * 2 * (Math.ceil(kinds.length / cols) + 1)]
    all.style.width = '100%'
    const g = all.getContext('2d')!
    g.font = '26px sans-serif'
    const line = [`${place}: ${details.length} things: ${kinds.map((k) => `${k} ${details.filter((d) => d.kind === k).length}`).join(', ')}`, `  with: ${cost(place)}`]
    const shoot = (i: number, name: string, x: number, z: number) => {
      stage.render(i * 9, at(x, z))
      const [px, py] = [(i % cols) * w * 2, Math.floor(i / cols) * h * 2]
      g.drawImage(source, px, py)
      g.fillStyle = '#c00'
      g.fillText(name, px + 12, py + 32)
    }
    kinds.forEach((k, i) => {
      const d = details.find((o) => o.kind === k)!
      shoot(i, k, d.x + Math.sign(pathX(d.z) - d.x) * 4, d.z + 5)
    })
    const huts = details.filter((d) => d.kind === 'ramen').map((d) => d.z + 17)
    ;[...huts, ...depths].slice(0, cols).forEach((z, i) => shoot(Math.ceil(kinds.length / cols) * cols + i, `${-z} m`, pathX(z), z))
    layout.details = []
    line.push(`  without: ${cost(place)}`)
    layout.details = details
    note.textContent += `${line.join('\n')}\n`
    app.append(all)
    if (import.meta.env.DEV) void saveSheet(all, `wayside-${place}${time === 'day' ? '' : `-${time}`}`)
  }
  document.title = 'done'
}
