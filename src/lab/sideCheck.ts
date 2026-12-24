import type { TimeId } from '../look/palettes'
import type { PlaceId } from '../look/places'
import { Run } from '../game/run'
import { Stage } from '../world/stage'

/** /lab?sheet=side&place=alps: rides hard to one side for two kilometres. Pictures on the way, and what each frame costs. */
export function sideCheck(app: HTMLElement, params: URLSearchParams) {
  const source = document.createElement('canvas')
  const stage = new Stage(source)
  stage.setPlace((params.get('place') ?? 'alps') as PlaceId)
  stage.setTime((params.get('time') ?? 'day') as TimeId)
  stage.setSize(480, 270, 2)
  const run = new Run({ x: 0, z: -700 })
  const all = document.createElement('canvas')
  ;[all.width, all.height] = [960 * 3, 540 * 4]
  all.style.width = '100%'
  const g = all.getContext('2d')!
  const cost: number[] = []
  let [n, calls, tris, falls] = [0, 0, 0, 0]
  const way = params.get('way') === 'left' ? -1 : 1
  for (let i = 0; i < 60 * 150 && n < 12; i++) {
    for (const e of run.step(1 / 60, { steer: way, push: 0, jump: false, grab: false })) if (e.kind === 'fall') falls++
    const t = performance.now()
    stage.render(i / 60, run.pose())
    if (i > 5) cost.push(performance.now() - t)
    calls = Math.max(calls, stage.stats.calls)
    tris = Math.max(tris, stage.stats.triangles)
    if (Math.abs(run.x) > n * 180) g.drawImage(source, (n % 3) * 960, Math.floor(n++ / 3) * 540)
  }
  const sorted = [...cost].sort((a, b) => a - b)
  const note = document.createElement('pre')
  note.textContent = `x ${Math.round(run.x)}, z ${Math.round(run.z)}, ${(cost.length / 60).toFixed(0)} s, ${falls} falls, speed ${run.speed.toFixed(1)}. Frame script: middle ${sorted[sorted.length >> 1].toFixed(2)} ms, 99% ${sorted[Math.floor(sorted.length * 0.99)].toFixed(1)}, worst ${sorted.at(-1)!.toFixed(1)}. ${calls} calls, ${tris} triangles`
  app.append(note, all)
}
