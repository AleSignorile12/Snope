import { demoPose } from '../game/demo'
import { drawMap } from '../game/map'
import type { TimeId } from '../look/palettes'
import { PLACES, type PlaceId } from '../look/places'
import type { Pose } from '../rider/pose'
import { layout } from '../world/layout'
import { groundAt } from '../world/props'
import { pathX } from '../world/terrain'
import { Stage } from '../world/stage'
import { saveSheet } from './lookSheet'

/** /lab?sheet=mountain&place=japan&time=day: one mountain from top to bottom, everything there is to find, and its map. */
export function mountainSheet(app: HTMLElement, params: URLSearchParams) {
  const place = (params.get('place') ?? 'alps') as PlaceId
  const time = (params.get('time') ?? 'day') as TimeId
  const [w, h, cols] = [480, 270, 4]
  const source = document.createElement('canvas')
  const stage = new Stage(source)
  stage.rider.wear({ board: 'gates', ride: params.get('ride') === 'skis' ? 'skis' : 'board' })
  if (place in PLACES) stage.setPlace(place)
  stage.setTime(time)
  stage.setSize(w, h, 2)
  const at = (x: number, z: number): Pose => ({ ...demoPose(0), x, z, y: groundAt(x, z), heading: 0, pitch: 0, carve: 0, crouch: 0, air: false, spin: 0, grab: 0, trailX: () => x })
  const depths = [20, 420, 800, 1180, 1400, 1950, 2360, 2480, 2800, 3120, 3260, 3420]
  const shots = [...depths.map((d) => at(pathX(-d), -d)), ...layout.finds.map((f) => at(f.x - (f.solid ? 3 : 0), f.z + 17))]
  const all = document.createElement('canvas')
  all.width = w * 2 * cols
  all.height = h * 2 * Math.ceil(shots.length / cols)
  all.style.width = '100%'
  const g = all.getContext('2d')!
  let [calls, triangles] = [0, 0]
  shots.forEach((pose, i) => {
    stage.render(i, pose)
    calls = Math.max(calls, stage.stats.calls)
    triangles = Math.max(triangles, stage.stats.triangles)
    g.drawImage(source, (i % cols) * w * 2, Math.floor(i / cols) * h * 2)
  })
  const map = document.createElement('canvas')
  drawMap(map, place, time, [], { x: 0, z: 0 })
  map.style.cssText = 'width:100%;image-rendering:pixelated'
  const note = document.createElement('pre')
  note.textContent = `${calls} calls, ${triangles} triangles, ${layout.trees.map((t) => t.length)} trees, ${layout.houses.length} houses`
  app.append(note, map, all)
  if (import.meta.env.DEV) void saveSheet(all, `mountain-${place}`)
}
