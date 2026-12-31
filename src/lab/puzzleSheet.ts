import { demoPose } from '../game/demo'
import { PUZZLED, puzzled } from '../game/puzzle'
import { OUTFITS } from '../rider/outfits'
import { Stage } from '../world/stage'

/** /lab?sheet=puzzle: lost, looking around and scratching their head: on a board, on skis, and with a hat in the way. */
export function puzzleSheet(app: HTMLElement) {
  const source = document.createElement('canvas')
  const stage = new Stage(source)
  stage.setPlace('alps')
  stage.setTime('day')
  const [w, h, n] = [240, 200, 9]
  stage.setSize(480, 270, 2)
  const all = document.createElement('canvas')
  ;[all.width, all.height] = [w * n, h * 4]
  all.style.width = '100%'
  const g = all.getContext('2d')!
  const base = { ...demoPose(12.1), speed: 0, carve: 0, brake: 0, crouch: 0, heading: 0 }
  const casts = [{ ride: 'board' }, { ride: 'skis' }, { ride: 'board', look: OUTFITS.dino.look }, { ride: 'board', heading: -0.8 }] as const
  casts.forEach((cast, row) => {
    stage.rider.wear({ board: 'gates', ride: cast.ride, ...('look' in cast ? { look: cast.look } : {}) } as Parameters<typeof stage.rider.wear>[0])
    for (let i = 0; i <= PUZZLED * 30; i++) {
      stage.render(10 + row * 20 + i / 30, { ...base, heading: 'heading' in cast ? cast.heading : 0, puzzle: puzzled(i / 30) })
      const col = [6, 18, 30, 48, 60, 72, 80, 86, 112].indexOf(i)
      if (col < 0) continue
      const s = source.width / 480
      g.imageSmoothingEnabled = false
      g.drawImage(source, 170 * s, 105 * s, 140 * s, 117 * s, col * w, row * h, w, h)
    }
  })
  app.append(all)
}
