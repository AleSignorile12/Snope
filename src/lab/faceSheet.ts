import { actPose, Preview } from '../rider/preview'
import { HOUSE, RAILS, take, type Look } from '../rider/wardrobe'
import { Stage } from '../world/stage'
import { saveSheet } from './lookSheet'

/** /lab?sheet=face: how little of the face shows, with every haircut from three sides, then under hats, goggles and in every skin. */
export function faceSheet(app: HTMLElement) {
  const [N, S, COLS] = [80, 4, 10]
  const source = document.createElement('canvas')
  new Stage(document.createElement('canvas')).setTime('day')
  const view = new Preview(source, N, N)
  const bare: Look = { ...HOUSE, head: ['none', 'cream', 'ink'], extra: ['none', 'gold', 'cream'] }
  const cuts = Object.keys(RAILS.hair.items).map((id): Look => ({ ...bare, hair: [id, 'auburn', 'b'] }))
  const rows: [around: number, looks: Look[]][] = [
    [Math.PI, cuts], [2.6, cuts], [-2.1, cuts],
    [2.8, ['helmet', 'santa', 'bobble', 'bear', 'cowboy', 'crown', 'propeller', 'trapper', 'nightcap', 'fondue'].map((id): Look => ({ ...bare, head: take('head', id, ['', 'cream', 'red']) }))],
    [2.8, [...['goggles', 'wide', 'glacier', 'pixel', 'visor', 'shield'].map((id): Look => ({ ...HOUSE, extra: bare.extra, eyes: take('eyes', id, ['', 'red', 'orange']) })), ...[['black', 'a'], ['blond', 'c'], ['mint', 'e'], ['black', 'f']].map(([h, s]): Look => ({ ...bare, hair: ['short', h, s] }))]],
    [0.5, cuts.map((l): Look => ({ ...l, pack: ['none', 'teal', 'cream'] }))],
    [0.5, cuts.map((l): Look => ({ ...l, head: ['bobble', 'cream', 'red'], pack: ['none', 'teal', 'cream'] }))],
  ]
  const all = document.createElement('canvas')
  all.width = COLS * N * S
  all.height = rows.length * N * S
  all.style.cssText = 'width:100%;image-rendering:pixelated'
  const g = all.getContext('2d')!
  g.imageSmoothingEnabled = false
  rows.forEach(([around, looks], y) => looks.forEach((look, x) => {
    view.wear({ look, ride: 'skis' })
    view.draw(6, { ...actPose({}, 3.3), crouch: 0 }, around, 1.7, 1.52)
    g.drawImage(source, x * N * S, y * N * S, N * S, N * S)
  }))
  app.append(all)
  void saveSheet(all, 'face').then(() => (document.title = 'done'))
}
