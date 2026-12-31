import { demoPose } from '../game/demo'
import type { TimeId } from '../look/palettes'
import { PLACES, type PlaceId } from '../look/places'
import type { Pose } from '../rider/pose'
import { layout } from '../world/layout'
import { groundAt } from '../world/props'
import { Stage } from '../world/stage'

/** /lab?sheet=houses&n=0&aside=5&far=15: a house of every mountain at every time of day. n: which one, or below 0 the old station. aside: metres the rider stands beside it, below 0 on its left. */
export function houseSheet(app: HTMLElement, params: URLSearchParams) {
  const num = (k: string, or: number) => +(params.get(k) ?? or)
  const [w, h, n, aside, far] = [320, 200, num('n', 0), num('aside', 5), num('far', 15)]
  const times: TimeId[] = ['dawn', 'day', 'golden', 'dusk', 'night']
  const places = Object.keys(PLACES) as PlaceId[]
  const source = document.createElement('canvas')
  const stage = new Stage(source)
  stage.setSize(w, h, 2)
  const all = document.createElement('canvas')
  ;[all.width, all.height] = [w * 2 * times.length, h * 2 * places.length]
  all.style.cssText = 'width:100%;image-rendering:pixelated'
  const g = all.getContext('2d')!
  let [calls, triangles] = [0, 0]
  places.forEach((place, row) => {
    stage.setPlace(place)
    const { x, z } = (n < 0 && layout.finds.find((f) => f.kind === 'station')) || layout.houses[Math.abs(n) % layout.houses.length]
    const [px, pz] = [x + aside, z + far]
    const pose: Pose = { ...demoPose(0), x: px, z: pz, y: groundAt(px, pz), heading: 0, pitch: 0, carve: 0, crouch: 0, air: false, spin: 0, grab: 0, trailX: () => px }
    times.forEach((time, col) => {
      stage.setTime(time)
      stage.render(row * 5 + col, pose)
      calls = Math.max(calls, stage.stats.calls)
      triangles = Math.max(triangles, stage.stats.triangles)
      g.drawImage(source, col * w * 2, row * h * 2)
    })
  })
  const note = document.createElement('pre')
  note.textContent = `${calls} calls, ${triangles} triangles`
  app.append(note, all)
}
