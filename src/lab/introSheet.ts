import { Opening } from '../game/opening'
import type { PlaceId } from '../look/places'
import { Stage } from '../world/stage'

/** /lab?sheet=intro&place=alps&ride=skis&shape=tall: the website's opening shot, a picture every half second. */
export function introSheet(app: HTMLElement, params: URLSearchParams) {
  const source = document.createElement('canvas')
  const stage = new Stage(source)
  stage.setPlace((params.get('place') ?? 'alps') as PlaceId)
  stage.rider.wear({ board: 'gates', ride: params.get('ride') === 'skis' ? 'skis' : 'board' })
  const tall = params.get('shape') === 'tall'
  const [w, h, cols] = tall ? [200, 433, 9] : [480, 270, 5]
  stage.setTime('day')
  stage.setSize(w, h, 2)
  const opening = new Opening()
  const all = document.createElement('canvas')
  const [W, H] = [w, h]
  ;[all.width, all.height] = [W * cols, H * Math.ceil(18 / cols)]
  all.style.width = '100%'
  const g = all.getContext('2d')!
  g.font = '700 14px sans-serif'
  let [n, landed] = [0, 0]
  for (let i = 0; i < 60 * 9; i++) {
    const pose = opening.step(1 / 60)
    if (opening.landed && !landed) landed = opening.t
    if (i % 30) continue
    stage.flight = opening.landed ? null : opening.flight
    stage.render(opening.t, pose)
    const [x, y] = [(n % cols) * W, Math.floor(n++ / cols) * H]
    g.drawImage(source, x, y, W, H)
    g.fillStyle = '#e0483e'
    g.fillText(opening.t.toFixed(1), x + 8, y + 18)
  }
  const note = document.createElement('pre')
  note.textContent = `lands at ${landed.toFixed(2)} s`
  app.append(note, all)
}
