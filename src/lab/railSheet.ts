import { BOARDS, type BoardId, type Ride } from '../rider/board'
import { actPose, Preview } from '../rider/preview'
import type { Outfit } from '../rider/rider'
import { PLAIN, SHAPES } from '../rider/shapes'
import { alone, GEAR, VIEWS, type View } from '../rider/views'
import { HOUSE, RAIL_IDS, RAILS, take } from '../rider/wardrobe'
import { Stage } from '../world/stage'
import { saveSheet } from './lookSheet'


/** /lab?sheet=rails: every item up close, then every shape and graphic, board and skis. */
export function railSheet(app: HTMLElement) {
  const [W, H, S, COLS, BAR] = [104, 104, 3, 12, 44]
  const source = document.createElement('canvas')
  // Sets the daylight everything the rider wears is lit by.
  new Stage(document.createElement('canvas')).setTime('day')
  const view = new Preview(source, W, H)
  interface Shot { title: string; name: string; wear: Outfit; view: View }
  const rows: Shot[][] = []
  const titled = (title: string, list: Omit<Shot, 'title'>[]) => list.map((s, i): Shot => ({ title: i ? '' : title, ...s }))
  const rails = RAIL_IDS.map((id) => titled(RAILS[id].name, Object.entries(RAILS[id].items).filter(([item]) => item !== 'none').map(([item, g]) => {
    const second = id === 'hair' ? 'b' : HOUSE[id][1] === 'cream' ? 'red' : 'cream'
    const look = alone(HOUSE, id, take(id, item, [item, id === 'boots' ? 'gold' : id === 'gloves' ? 'orange' : HOUSE[id][1], id === 'eyes' ? 'orange' : second]))
    return { name: g.name, wear: { look, ride: id === 'boots' ? 'board' : 'skis' } as Outfit, view: VIEWS[id] }
  })))
  const fold = (list: Shot[]) => { for (let i = 0; i < list.length; i += COLS) rows.push(list.slice(i, i + COLS)) }
  rails.slice(0, -1).forEach(fold)
  rows[rows.length - 1].push(...rails[rails.length - 1])
  const both: Ride[] = ['board', 'skis']
  for (const ride of both) fold(titled(`${ride === 'skis' ? 'Ski' : 'Board'} shape`, Object.entries(SHAPES[ride]).map(([id, g]) => ({ name: g.name, wear: { ride, shapes: { ...PLAIN, [ride]: id } }, view: GEAR[ride] }))))
  for (const ride of both) fold(titled(`Graphic, ${ride}`, (Object.keys(BOARDS) as BoardId[]).map((board) => ({ name: BOARDS[board].name, wear: { ride, board }, view: GEAR[ride] }))))

  const all = document.createElement('canvas')
  const [w, h] = [W * S + 8, H * S + BAR + 8]
  all.width = w * COLS
  all.height = (h + BAR) * rows.length
  all.style.cssText = 'width:100%;image-rendering:pixelated'
  const g = all.getContext('2d')!
  g.imageSmoothingEnabled = false
  g.fillStyle = '#1c1533'
  g.fillRect(0, 0, all.width, all.height)
  rows.forEach((row, r) => row.forEach((shot, i) => {
    view.wear({ look: HOUSE, board: 'gates', shapes: PLAIN, ...shot.wear })
    const base = actPose({}, 3.3)
    // The rider on a board stands sideways: turned, so its length faces you.
    const pose = { ...base, crouch: 0, spin: shot.wear.ride === 'board' ? 1.2 : 0 }
    for (let k = 0; k < 60; k++) view.rider.update(5 + k / 60, pose)
    view.draw(6, pose, ...shot.view)
    const [x, y] = [i * w, r * (h + BAR) + BAR]
    g.drawImage(source, x + 4, y, W * S, H * S)
    g.fillStyle = '#f0b23c'
    g.font = '700 28px Tektur, sans-serif'
    g.fillText(shot.title, x + 8, y - 12)
    g.fillStyle = '#fff3dd'
    g.font = '600 24px Tektur, sans-serif'
    g.fillText(shot.name, x + 8, y + H * S + 30)
  }))
  app.append(all)
  void saveSheet(all, 'rails').then(() => (document.title = 'done'))
}
