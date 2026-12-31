import type { TimeId } from '../look/palettes'
import { PLACES, type PlaceId } from '../look/places'
import { Run } from '../game/run'
import { Stage } from '../world/stage'
import { pathX } from '../world/terrain'

/** Where it starts beside the main run, and the way the rider points, in radians (plus is left). */
const RIDES: [string, number, number][] = [['on the run', 0, 0], ['80 m right, straight on', 80, 0], ['80 m right, going away', 80, -1.3], ['80 m right, coming back', 80, 1.1], ['90 m left, coming back', -90, -1.1], ['400 m left, straight on', -400, 0]]

/** /lab?sheet=way&time=day&from=2500: what you see from the run and beside it, eight seconds in, on every mountain, with cost. */
export function waySheet(app: HTMLElement, params: URLSearchParams) {
  const [w, h] = params.get('shape') === 'tall' ? [200, 433] : [585, 270]
  const source = document.createElement('canvas')
  const stage = new Stage(source)
  stage.setTime((params.get('time') ?? 'day') as TimeId)
  stage.setSize(w, h, 2)
  stage.snowing = params.has('snow')
  const from = Number(params.get('from') ?? 2500)
  const places = (params.get('place')?.split(',') ?? Object.keys(PLACES)) as PlaceId[]
  const all = document.createElement('canvas')
  ;[all.width, all.height] = [w * 3 * 1.4, h * 2 * places.length * 1.4]
  all.style.width = '100%'
  const g = all.getContext('2d')!
  const cost: string[] = []
  places.forEach((place, row) => {
    stage.setPlace(place)
    let [calls, triangles, slow] = [0, 0, 0]
    RIDES.forEach(([name, off, heading], i) => {
      const run = new Run({ x: pathX(-from) + off, z: -from })
      stage.chase.smooth = true
      for (let n = 0; n < 480; n++) {
        run.step(1 / 60, { steer: run.air ? 0 : Math.max(-1, Math.min(1, (run.heading - heading) * 4)) || 0.001, push: 0, jump: false, grab: false })
        // The first moments put the mountain there. After that the camera needs every frame, but not the picture.
        if (n > 1 && n < 440) stage.chase.update(n / 60 + i * 100, run.pose())
        else {
          const t = performance.now()
          stage.render(n / 60 + i * 100, run.pose())
          if (n > 445) slow = Math.max(slow, performance.now() - t)
        }
      }
      calls = Math.max(calls, stage.stats.calls)
      triangles = Math.max(triangles, stage.stats.triangles)
      const [x, y] = [(i % 3) * w * 1.4, (row * 2 + Math.floor(i / 3)) * h * 1.4]
      g.drawImage(source, x, y, w * 1.4, h * 1.4)
      g.font = '16px sans-serif'
      g.fillStyle = '#c00'
      g.fillText(`${place} ${name}, view ${Math.round(stage.chase.yaw * 57.3)}°, ${Math.round(stage.stats.triangles / 1000)}k`, x + 8, y + 20)
    })
    cost.push(`${place}: ${calls} calls, ${triangles} triangles, slowest frame script ${slow.toFixed(1)} ms`)
  })
  const note = document.createElement('pre')
  note.textContent = cost.join('\n')
  app.append(note, all)
  document.title = 'done'
}
