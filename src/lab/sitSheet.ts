import { demoPose } from '../game/demo'
import type { TimeId } from '../look/palettes'
import { PLACES, type PlaceId } from '../look/places'
import type { Look } from '../rider/pose'
import { Stage } from '../world/stage'

/** /lab?sheet=sit&time=day&ride=skis&shape=tall: how far a sitting rider can look, in every place, with cost. */
export function sitSheet(app: HTMLElement, params: URLSearchParams) {
  const tall = params.get('shape') === 'tall'
  const [w, h] = tall ? [200, 433] : [480, 270]
  const source = document.createElement('canvas')
  const stage = new Stage(source)
  stage.rider.wear({ board: 'gates', ride: params.get('ride') === 'skis' ? 'skis' : 'board' })
  stage.setTime((params.get('time') ?? 'day') as TimeId)
  stage.setSize(w, h, 2)
  stage.snowing = params.has('snow')
  const looks: Look[] = [{ x: -1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0.4, y: -1 }, { x: 1, y: 0.3 }]
  const places = Object.keys(PLACES) as PlaceId[]
  const all = document.createElement('canvas')
  ;[all.width, all.height] = [w * looks.length, h * places.length]
  all.style.width = '100%'
  const g = all.getContext('2d')!
  const cost: string[] = []
  places.forEach((place, row) => {
    stage.setPlace(place)
    let [calls, triangles] = [0, 0]
    const base = demoPose(Number(params.get('t') ?? 12.1))
    looks.forEach((look, col) => {
      // A few frames, so the sides have time to arrive.
      for (let i = 0; i < 24; i++) stage.render(10, { ...base, speed: 0, carve: 0, heading: 0, crouch: 0, sit: 1, look })
      calls = Math.max(calls, stage.stats.calls)
      triangles = Math.max(triangles, stage.stats.triangles)
      g.drawImage(source, col * w, row * h, w, h)
    })
    cost.push(`${place}: ${calls} calls, ${triangles} triangles`)
  })
  const note = document.createElement('pre')
  note.textContent = cost.join('\n')
  app.append(note, all)
  document.title = 'done'
}
