import { demoPose } from '../game/demo'
import { PALETTES, type TimeId } from '../look/palettes'
import { PLACES, type PlaceId } from '../look/places'
import { Stage } from '../world/stage'
import { saveSheet } from './lookSheet'

/** /lab?sheet=places: every landscape in every light, in one picture. &snow=1: while it snows. */
export function placeSheet(app: HTMLElement, params: URLSearchParams) {
  const [w, h] = [480, 270]
  const source = document.createElement('canvas')
  const stage = new Stage(source, Number(params.get('seed') ?? 1))
  stage.setSize(w, h, 2)
  stage.snowing = params.has('snow')
  const all = document.createElement('canvas')
  const places = Object.keys(PLACES) as PlaceId[]
  const times = Object.keys(PALETTES) as TimeId[]
  all.width = w * 2 * times.length
  all.height = h * 2 * places.length
  all.style.width = '100%'
  const g = all.getContext('2d')!
  const cost: string[] = []
  const t = Number(params.get('t') ?? 11.4)
  places.forEach((place, y) => {
    stage.setPlace(place)
    let [calls, triangles] = [0, 0]
    for (let k = 0; k < 32; k += 2) {
      stage.render(k, demoPose(k))
      calls = Math.max(calls, stage.stats.calls)
      triangles = Math.max(triangles, stage.stats.triangles)
    }
    cost.push(`${place}: ${calls} calls, ${triangles} triangles`)
    times.forEach((time, x) => {
      stage.setTime(time)
      stage.render(t, demoPose(t))
      g.drawImage(source, x * w * 2, y * h * 2)
    })
  })
  const note = document.createElement('pre')
  note.textContent = cost.join('\n')
  app.append(all, note)
  if (import.meta.env.DEV) void saveSheet(all, params.has('snow') ? 'places-snow' : 'places')
}
