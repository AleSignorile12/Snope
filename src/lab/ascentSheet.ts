import { Ascent, type Way } from '../game/ascent'
import { wilds } from '../game/station'
import { Run } from '../game/run'
import type { PlaceId } from '../look/places'
import type { TimeId } from '../look/palettes'
import { Duo } from '../mascot/duo'
import { isPet } from '../mascot/pets'
import { groundAt } from '../world/props'
import { Stage } from '../world/stage'
import { pathX } from '../world/terrain'

/** /lab?sheet=ascent&place=alps&ride=skis&shape=tall: the two ways back up the mountain, and digging out of the snow.
    way=cannon or way=heli: only that one, and no falls. pets=chicco,aki: who comes along. */
export function ascentSheet(app: HTMLElement, params: URLSearchParams) {
  const source = document.createElement('canvas')
  const duo = new Duo()
  const stage = new Stage(source, 1, duo)
  stage.setPlace((params.get('place') ?? 'alps') as PlaceId)
  stage.setTime((params.get('time') ?? 'day') as TimeId)
  stage.rider.wear({ board: 'gates', ride: params.get('ride') === 'skis' ? 'skis' : 'board' })
  const tall = params.get('shape') === 'tall'
  const [w, h, cols] = tall ? [200, 433, 9] : [480, 270, 5]
  stage.setSize(w, h, 2)
  stage.snowing = params.has('snow')
  const all = document.createElement('canvas')
  const rows = params.has('way') ? 5 : tall ? 10 : 12
  ;[all.width, all.height] = [w * cols, h * rows]
  all.style.width = '100%'
  const g = all.getContext('2d')!
  g.font = '700 14px sans-serif'
  // The same gliding camera as on the site, so every third frame is drawn whether it is shown or not.
  stage.chase.smooth = true
  let n = 0
  const shot = (name: string) => {
    const [x, y] = [(n % cols) * w, Math.floor(n++ / cols) * h]
    g.drawImage(source, x, y, w, h)
    g.fillStyle = '#e0483e'
    g.fillText(name, x + 8, y + 18)
  }
  const row = () => (n = Math.ceil(n / cols) * cols)
  const mine = (params.get('pets') ?? '').split(',').filter(isPet)
  const { buddies } = duo
  stage.ways.pets = mine.length
  mine.forEach((who, i) => { buddies[i].be(who); buddies[i].there() })
  let clock = 0
  let most = { calls: 0, triangles: 0 }

  const z = -3500
  const only = params.get('way') as Way | null
  const at = only === 'heli' ? wilds(pathX(z) + 700, z) : { x: pathX(z), z }
  const from = { x: at.x, y: groundAt(at.x, at.z), z: at.z }
  for (const way of only ? [only] : ['cabin', 'cannon'] as Way[]) {
    const a = new Ascent(from, way === 'heli')
    const film = (every: number, until: number) => {
      for (let i = 0; i < until * 60; i++) {
        const said = a.step(1 / 60)
        clock += 1 / 60
        stage.ways.show(a.shown)
        const show = i % (Math.round(every * 20) * 3) === 0 || said
        if (i % 3 === 0 || said) stage.render(clock, a.pose())
        if (show) {
          most = { calls: Math.max(most.calls, stage.stats.calls), triangles: Math.max(most.triangles, stage.stats.triangles) }
          shot(`${way} ${a.phase} ${(i / 60).toFixed(1)}`)
        }
        if (said && said !== 'turn' && said !== 'cover') return said
      }
      return null
    }
    film(0.6, way === 'heli' ? 3 : 1.3)
    a.go(way)
    film(way === 'cabin' ? 1.2 : 0.6, 14)
    if (way === 'cabin') {
      a.go('arrive')
      film(0.7, 6)
    }
    row()
  }
  stage.ways.show(null)
  stage.chase.smooth = false
  // The falls: lying there, two scoops in, and four.
  for (let fall = 0; fall < 5 && !only; fall++) {
    const run = new Run({ x: pathX(-700), z: -700 })
    ;(run as unknown as { fall: (events: unknown[]) => void }).fall([])
    for (const [name, scoops] of [['buried', 0], ['2 scoops', 2], ['4 scoops', 4]] as const) {
      for (let i = 0; i < 400; i++) {
        const press = run.digging && 5 - run.stuck < scoops && i % 30 === 0
        run.step(1 / 120, { steer: 0, push: 0, jump: false, grab: false, press })
        clock += 1 / 120
        if (run.digging && 5 - run.stuck >= scoops && i > 12) break
      }
      const pose = run.pose()
      stage.render(clock, { ...pose, take: { ...pose.take, fall } })
      shot(`fall ${fall + 1}, ${name}`)
    }
  }
  // Knocked out of the air: no snow on the ground until they are in it.
  for (const fall of only ? [] : [0, 4]) {
    row()
    const run = new Run({ x: pathX(-700), z: -700 })
    run.drop(6, 0, 10)
    ;(run as unknown as { fall: (events: unknown[]) => void }).fall([])
    for (let i = 0; i <= 108; i++) {
      run.step(1 / 60, { steer: 0, push: 0, jump: false, grab: false })
      const pose = run.pose()
      stage.render((clock += 1 / 60), { ...pose, take: { ...pose.take, fall } })
      if (i % 12 === 0) shot(`fall ${fall + 1} from the air ${(i / 60).toFixed(1)}`)
    }
  }
  const note = document.createElement('pre')
  note.textContent = `most: ${most.calls} draw calls, ${most.triangles} triangles`
  app.append(note, all)
}
