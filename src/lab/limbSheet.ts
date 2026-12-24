import type { Ride } from '../rider/board'
import type { Pose } from '../rider/pose'
import { actPose, Preview } from '../rider/preview'
import { HOUSE, RAILS, take, type Look } from '../rider/wardrobe'
import { Stage } from '../world/stage'
import { saveSheet } from './lookSheet'

const ASKS: [Partial<Pose>, take?: number][] = [[{}, 0], [{}, 1], [{ carve: 1 }, 0], [{ carve: -1 }, 1], [{ crouch: 1 }, 0], [{ brake: 1 }, 0], [{ grab: 1, lift: 1, air: true, y: 0.4 }, 0], [{ sit: 1 }, 0]]

/** /lab?sheet=limbs: how hands follow arms and feet follow legs, from behind and from in front, then every glove and boot up close, then the wings. */
export function limbSheet(app: HTMLElement) {
  const [N, S, COLS] = [104, 3, 8]
  const source = document.createElement('canvas')
  new Stage(document.createElement('canvas')).setTime('day')
  const view = new Preview(source, N, N)
  // Colours far apart, so every part can be told from the next.
  const look: Look = { ...HOUSE, gloves: ['gloves', 'orange', 'cream'], boots: ['classic', 'gold', 'cream'], extra: ['none', 'gold', 'cream'], pack: ['none', 'teal', 'cream'] }
  type Shot = { look: Look; ride: Ride; ask: Partial<Pose>; take?: number; at: [number, number, number] }
  const rows: Shot[][] = []
  for (const ride of ['board', 'skis'] as Ride[]) for (const around of [0.4, 2.7]) rows.push(ASKS.map(([ask, n]) => ({ look, ride, ask, take: n, at: [around, 3.8, 0.78] })))
  const gloves = Object.keys(RAILS.gloves.items).map((id): Look => ({ ...look, gloves: [id, 'orange', 'cream'] }))
  const boots = Object.keys(RAILS.boots.items).map((id): Look => ({ ...look, boots: [id, 'gold', 'cream'] }))
  rows.push(gloves.map((l) => ({ look: l, ride: 'skis', ask: {}, at: [2.3, 1.9, 1.02] })), gloves.map((l) => ({ look: l, ride: 'board', ask: {}, at: [0.9, 2.3, 1.08] })))
  rows.push(boots.map((l) => ({ look: l, ride: 'skis', ask: {}, at: [2.2, 1.6, 0.3] })), boots.map((l) => ({ look: l, ride: 'board', ask: {}, at: [-0.6, 1.9, 0.3] })))
  // Wings move by themselves, so they get a row for board and for skis.
  const winged: Look = { ...HOUSE, extra: look.extra, pack: take('pack', 'wings', HOUSE.pack) }
  for (const ride of ['board', 'skis'] as Ride[]) rows.push(ASKS.map(([ask, n]) => ({ look: winged, ride, ask, take: n, at: [ride === 'skis' ? 0 : 0.4, 4.6, 1.05] })))
  const all = document.createElement('canvas')
  all.width = COLS * N * S
  all.height = rows.length * N * S
  all.style.cssText = 'width:100%;image-rendering:pixelated'
  const g = all.getContext('2d')!
  g.imageSmoothingEnabled = false
  rows.forEach((row, y) => row.forEach(({ look, ride, ask, take: n = 0, at }, x) => {
    view.wear({ look, ride })
    const pose: Pose = { ...actPose({}, 3.3), crouch: 0, ...ask, take: { ride: n, left: n, right: n } }
    for (let k = 0; k < 60; k++) view.rider.update(5 + k / 60, pose)
    view.draw(6, pose, ...at)
    g.drawImage(source, x * N * S, y * N * S, N * S, N * S)
  }))
  app.append(all)
  void saveSheet(all, 'limbs').then(() => (document.title = 'done'))
}
