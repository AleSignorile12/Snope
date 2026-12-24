import { demoPose } from '../game/demo'
import type { TimeId } from '../look/palettes'
import type { Pose } from '../rider/pose'
import { groundAt } from '../world/props'
import { Stage } from '../world/stage'
import { pathX } from '../world/terrain'
import { saveSheet } from './lookSheet'

/** /lab?sheet=press&time=day: how the board and skis sit in the snow, close up. */
export function pressSheet(app: HTMLElement, params: URLSearchParams) {
  const source = document.createElement('canvas')
  const stage = new Stage(source)
  stage.setTime((params.get('time') ?? 'day') as TimeId)
  stage.setSize(480, 270, 3)
  const z = -Number(params.get('at') ?? 760)
  const x = pathX(z)
  const e = 0.1
  const base: Pose = { ...demoPose(0), x, z, y: groundAt(x, z), pitch: Math.atan((groundAt(x, z + e) - groundAt(x, z - e)) / (2 * e)), heading: 0, carve: 0, crouch: 0, land: 0, air: false, lift: 0, spin: 0, grab: 0, trailX: () => x }
  const bend = (k: number) => ({ carve: k, heading: -k * 0.35, trailX: (b: number) => x - k * (0.3 * b - 0.02 * b * b) })
  const shots: Partial<Pose>[] = [{}, bend(1), bend(-1), { brake: 1, speed: 6 }, { sit: 1, speed: 0 }, { y: base.y + 1.1, air: true, lift: 1, trailX: (b) => (b < 1.5 ? 1e6 : x) }]
  const all = document.createElement('canvas')
  const [w, h] = [600, 480]
  all.width = w * shots.length
  all.height = h * 2
  all.style.width = '100%'
  const g = all.getContext('2d')!
  ;(['board', 'skis'] as const).forEach((ride, row) => shots.forEach((shot, i) => {
    stage.rider.wear({ ride })
    const pose = { ...base, ...shot }
    for (let n = 0; n < 40; n++) stage.rider.update(5 + n / 60, pose)
    stage.render(5.7, pose)
    g.drawImage(source, 420, 330, w, h, i * w, row * h, w, h)
  }))
  const note = document.createElement('pre')
  note.textContent = `${stage.stats.calls} calls, ${stage.stats.triangles} triangles`
  app.append(note, all)
  if (import.meta.env.DEV) void saveSheet(all, 'press')
}
