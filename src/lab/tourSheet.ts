import { Tour } from '../game/tour'
import { PLACES, type PlaceId } from '../look/places'
import { Stage } from '../world/stage'

/** /lab?sheet=tour&place=japan&shape=tall: the film over a mountain that was just opened, a picture every second. */
export function tourSheet(app: HTMLElement, params: URLSearchParams) {
  const source = document.createElement('canvas')
  const stage = new Stage(source)
  const place = (params.get('place') ?? 'japan') as PlaceId
  stage.setPlace(place)
  stage.setTime('day')
  const [w, h, cols] = params.get('shape') === 'tall' ? [200, 433, 9] : [480, 270, 5]
  stage.setSize(w, h, 2)
  const tour = new Tour(PLACES[place].news)
  const all = document.createElement('canvas')
  ;[all.width, all.height] = [w * cols, h * Math.ceil(17 / cols)]
  all.style.width = '100%'
  const g = all.getContext('2d')!
  g.font = '700 12px sans-serif'
  let [n, calls, triangles, t] = [0, 0, 0, 0]
  for (let i = 0; !tour.done; i++, t += 1 / 60, tour.step(1 / 60)) {
    if (i % 60 && i % 60 !== 1) continue
    stage.tour = tour.view
    stage.setTime(tour.light.k > 0.5 ? tour.light.to : tour.light.from)
    stage.render(t, tour.pose)
    calls = Math.max(calls, stage.stats.calls)
    triangles = Math.max(triangles, stage.stats.triangles)
    if (i % 60) continue
    const [x, y] = [(n % cols) * w, Math.floor(n++ / cols) * h]
    g.drawImage(source, x, y, w, h)
    g.fillStyle = '#e0483e'
    g.fillText(`${t.toFixed(1)} ${tour.words}`, x + 8, y + 16)
  }
  const note = document.createElement('pre')
  note.textContent = `${t.toFixed(1)} s, most: ${calls} draw calls, ${triangles} triangles`
  app.append(note, all)
}
