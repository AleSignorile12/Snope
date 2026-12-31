import { Run } from '../game/run'
import { coinsFor } from '../game/prices'
import type { PlaceId } from '../look/places'
import type { TimeId } from '../look/palettes'
import { layout } from '../world/layout'
import { SIZES } from '../world/park'
import { Stage } from '../world/stage'

/** /lab?sheet=park&place=norway&ride=skis&shape=tall: every kind of rail and jump ridden, from run-up to landing. */
export function parkSheet(app: HTMLElement, params: URLSearchParams) {
  const source = document.createElement('canvas')
  const stage = new Stage(source)
  stage.setPlace((params.get('place') ?? 'alps') as PlaceId)
  stage.setTime((params.get('time') ?? 'day') as TimeId)
  const ride = params.get('ride') === 'skis' ? 'skis' : 'board'
  stage.rider.wear({ board: 'gates', ride })
  stage.chase.smooth = true
  const tall = params.get('shape') === 'tall'
  const [w, h, cols] = tall ? [200, 433, 9] : [480, 270, 5]
  stage.setSize(w, h, 2)
  const rows: { name: string; x: number; z: number; rail: boolean; long: number }[] = [
    ...(['box', 'rail', 'double', 'kink', 'log', 'arch'] as const).map((kind) => layout.rails.find((r) => r.kind === kind)).filter((r) => !!r).map((r) => ({ name: r.kind, x: r.x, z: r.z, rail: true, long: r.long })),
    ...(['small', 'big', 'huge'] as const).map((size) => layout.ramps.find((r) => r.size === size && r.main)).filter((r) => !!r).map((r) => ({ name: r.size, x: r.x, z: r.z, rail: false, long: SIZES[r.size].long })),
  ]
  const all = document.createElement('canvas')
  ;[all.width, all.height] = [w * cols, h * rows.length]
  all.style.width = '100%'
  const g = all.getContext('2d')!
  g.font = '700 14px sans-serif'
  g.fillStyle = '#e0483e'
  let clock = 0
  let [calls, triangles] = [0, 0]
  rows.forEach((r, row) => {
    const run = new Run({ x: r.x, z: r.z + 34 }, ride)
    run.speed = 17
    // Pictures by place along the way, so every row tells the same story.
    const at = Array.from({ length: cols }, (_, i) => 16 - i * ((r.long + (r.rail ? 34 : 62)) / (cols - 1)))
    let n = 0
    for (let i = 0; i < 900 && n < cols; i++) {
      const gone = run.z - r.z
      const want = Math.atan2(run.x - r.x, 14)
      const steer = run.sliding ? (gone < -r.long * 0.3 && gone > -r.long * 0.5 ? 1 : 0) : gone > 0 ? Math.max(-1, Math.min(1, (run.heading - want) * 4)) : !r.rail && run.air && gone > -r.long - 26 ? 1 : 0
      for (const e of run.step(1 / 60, { steer, push: 0, jump: false, grab: false })) if (e.kind === 'trick') stage.coins.throw(coinsFor(e.points))
      clock += 1 / 60
      if (i % 2 && gone > at[n]) continue
      stage.render(clock, run.pose())
      if (gone > at[n]) continue
      calls = Math.max(calls, stage.stats.calls)
      triangles = Math.max(triangles, stage.stats.triangles)
      g.drawImage(source, n * w, row * h, w, h)
      g.fillText(`${r.name} ${Math.round(gone)} m`, n * w + 8, row * h + 18)
      n++
    }
  })
  const note = document.createElement('pre')
  note.textContent = `most: ${calls} draw calls, ${triangles} triangles`
  app.append(note, all)
}
