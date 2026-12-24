import { demoPose } from '../game/demo'
import type { TimeId } from '../look/palettes'
import type { PlaceId } from '../look/places'
import type { Ride } from '../rider/board'
import { HOUSE } from '../rider/wardrobe'
import { Stage } from '../world/stage'
import { saveSheet } from './lookSheet'

/** /lab?sheet=thumb: candidates for the picture shown with shared links, 1200 x 630, with room for the logo on the left. */
export async function thumbSheet(app: HTMLElement) {
  const canvas = document.createElement('canvas')
  const stage = new Stage(canvas)
  app.append(canvas)
  const shots: [PlaceId, TimeId, Ride, number][] = [
    ['alps', 'golden', 'board', 0.66], ['alps', 'golden', 'board', 0.75], ['japan', 'golden', 'skis', 0.6],
  ]
  stage.setSize(400, 210, 3)
  stage.shift(0.2)
  for (const [i, [place, time, ride, after]] of shots.entries()) {
    stage.setPlace(place)
    stage.setTime(time)
    stage.rider.wear({ board: 'gates', ride, look: HOUSE })
    let from = 1
    while (!demoPose(from).air) from += 0.02
    for (let t = from - 1; t < from + after; t += 1 / 60) stage.rider.update(t, demoPose(t))
    // A few frames, so the ground has time to arrive.
    for (let n = 0; n < 24; n++) stage.render(from + after, demoPose(from + after))
    await saveSheet(canvas, `thumb-${i}`)
  }
  document.title = 'done'
}
