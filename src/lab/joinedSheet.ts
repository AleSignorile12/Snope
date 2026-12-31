import type { PlaceId } from '../look/places'
import { Arrival, LOCALS } from '../mascot/arrival'
import { actPose, Preview } from '../rider/preview'
import { FROM, SIZE } from '../site/joined'
import { saveSheet } from './lookSheet'

/** /lab?sheet=joined: the pet of every mountain climbing out of the snow and onto its board, moment by moment.
    &live=1: all four together, moving, over and over. */
export async function joinedSheet(app: HTMLElement, params: URLSearchParams) {
  if (params.has('live')) {
    const box = document.createElement('div')
    box.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:4px;max-width:1120px'
    const views = Object.values(LOCALS).map((id) => {
      const canvas = document.createElement('canvas')
      canvas.style.cssText = 'width:100%;image-rendering:pixelated'
      box.append(canvas)
      return new Preview(canvas, ...SIZE, new Arrival(id))
    })
    app.append(box)
    const at = (t: number) => views.forEach((v) => v.draw(t % 6.5, actPose({}, 3.3), ...FROM))
    Object.assign(window, { at })
    const loop = (now: number) => { if (!params.has('hold')) { at(now / 1000); requestAnimationFrame(loop) } }
    loop(0)
    return
  }
  const times = (params.get('t') ?? '0.3,0.7,0.95,1.1,1.3,1.5,1.8,2.05,2.25,2.5,2.85,3.05,3.25,3.5,4.4').split(',').map(Number)
  const [W, H] = SIZE
  const all = document.createElement('canvas')
  ;[all.width, all.height] = [W * times.length, (H + 2) * 4]
  all.style.width = '100%'
  const g = all.getContext('2d')!
  ;(Object.keys(LOCALS) as PlaceId[]).forEach((place, row) => {
    const canvas = document.createElement('canvas')
    const view = new Preview(canvas, W, H, new Arrival(LOCALS[place]))
    times.forEach((t, i) => { view.draw(t, actPose({}, 3.3), ...FROM); g.drawImage(canvas, i * W, row * (H + 2), W - 2, H) })
  })
  app.append(all)
  await saveSheet(all, 'joined')
  document.title = 'done'
}
