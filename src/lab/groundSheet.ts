import { demoPose } from '../game/demo'
import { Duo } from '../mascot/duo'
import { petOf } from '../mascot/pets'
import type { Pose } from '../rider/pose'
import { Stage } from '../world/stage'
import { saveSheet } from './lookSheet'

const FRAMES = 10
/** Seconds between two pictures. */
const EVERY = 0.07

/** /lab?sheet=ground: does anybody float? Ten moments in a row, close up: the board through a turn, the skis through the same one, the dog running in, and the dog on his board. */
export function groundSheet(app: HTMLElement, params: URLSearchParams) {
  const source = document.createElement('canvas')
  const duo = new Duo()
  duo.buddy.be(petOf(params))
  const stage = new Stage(source, 1, duo)
  stage.setSize(480, 270, 3)
  stage.setTime('day')
  const [W, H] = [300, 330]
  const all = document.createElement('canvas')
  ;[all.width, all.height] = [W * FRAMES, H * 4]
  all.style.width = '100%'
  const g = all.getContext('2d')!
  g.imageSmoothingEnabled = false
  const still: Pose = { ...demoPose(0.4), speed: 0, carve: 0, heading: 0, crouch: 0, sit: 1 }
  const film = (t: number): Pose => (t < 4 ? still : demoPose(t - 4 + 0.4))
  /** A turn from one edge to the other, with both of them on the snow. */
  let turn = 8
  while (turn < 60 && [0, 0.2, 0.4, 0.6, 0.8].some((d) => film(turn + d).air || film(turn + d).rail) || Math.abs(film(turn).carve - film(turn + 0.65).carve) < 1) turn += 0.05
  const rows: ['board' | 'skis', number, boolean][] = [['board', turn, false], ['skis', turn, false], ['board', 1.75, true], ['board', turn, true]]
  rows.forEach(([ride, from, dog], r) => {
    duo.wear({ ride })
    let was = -1
    for (let t = 0, i = 0; i < FRAMES; t += 1 / 60) {
      if (was < 1 && t >= 1) duo.buddy.come()
      if (was < 3.8 && t >= 3.8) duo.buddy.join()
      was = t
      const pose = film(t)
      duo.update(t, pose)
      if (t < from + i * EVERY) continue
      stage.render(t, pose)
      const at = dog ? duo.buddy.root.position : pose
      const [u, v] = stage.at(at.x, at.y + (dog ? 0.3 : 0.75), at.z)
      const [w, h] = dog ? [W / 1.5, H / 1.5] : [W, H]
      g.drawImage(source, Math.round(u * 1440 - w / 2), Math.round(v * 810 - h / 2), w, h, i * W, r * H, W - 3, H - 3)
      i++
    }
    if (duo.buddy.phase !== 'away') duo.buddy.go()
    for (let t = was; duo.buddy.phase !== 'away' && t < was + 20; t += 1 / 60) duo.buddy.update(t, still)
  })
  app.append(all)
  void saveSheet(all, 'ground').then(() => (document.title = 'done'))
}
