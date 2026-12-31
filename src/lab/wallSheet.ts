import { Group, MathUtils } from 'three'
import type { TimeId } from '../look/palettes'
import type { PlaceId } from '../look/places'
import { Body } from '../mascot/body'
import { mix } from '../mascot/joints'
import { stand, type PetId } from '../mascot/pets'
import type { Actor, Look, Pose } from '../rider/pose'
import { Rider, type Outfit } from '../rider/rider'
import { Stage } from '../world/stage'
import { pathX } from '../world/terrain'
import { saveSheet } from './lookSheet'
import { film } from './film'
import { BESIDE, seated, settleBy, worn, wornBefore } from './wallCast'

/** Seconds until everything is back where it was. */
export const LOOP = 40
const FPS = 30
/** Game pixels, and screen pixels for each. */
const SHAPES = { mac: [480, 311, 6], phone: [220, 478, 6] } as const
/** Breaths in one loop. The rider breathes 2.6 radians a second. */
const RIDER = (Math.PI * 2 * 17) / 2.6 / LOOP

const smooth = (k: number) => { const c = MathUtils.clamp(k, 0, 1); return c * c * (3 - 2 * c) }
/** There and back between two moments. */
const during = (t: number, from: number, to: number, ease = 1.1) => smooth((t - from) / ease) * smooth((to - t) / ease)

/** What the rider looks at: the lights, Chicco, the lights again with an arm out, Aki. */
const gaze = (t: number): Look => ({
  x: -0.75 * during(t, 5, 8.5) - 0.6 * during(t, 15, 21) + 0.8 * during(t, 27, 31),
  y: 0.55 * (1 - during(t, 5, 8.5)) * (1 - during(t, 27, 31)) - 0.35 * (during(t, 5, 8.5) + during(t, 27, 31)),
})

/** One of them, sitting next to you: metres to the side and behind, and what to add to the clock so the itch or the yawn falls in a good moment. */
class Sitter {
  readonly root = new Group()
  private body: Body
  constructor(private who: PetId, private side: number, private back: number, private from: number, private seed: number) {
    this.body = new Body(who)
    this.root.add(this.body.mesh)
  }
  /** The last second glides into the first one. Half a frame off, so no frame falls just between two glances. */
  update(t: number, pose: Pose) {
    const at = t % LOOP
    const you = settleBy(this.root, pose, this.side, this.back)
    const now = (s: number) => stand('sit', s + this.from, { t: s + this.seed + 0.5 / FPS, speed: 0, carve: 0, you, look: { x: 0, y: 0.7 }, stride: 0, board: 0 }, this.who)
    this.body.pose(mix(now(at), now(at - LOOP), smooth((at - LOOP + 1.2) / 1.2)))
  }
}

class Trio implements Actor {
  readonly root = new Group()
  readonly rider = new Rider()
  private pets = [new Sitter('chicco', ...BESIDE.chicco, -6.5, 62), new Sitter('aki', ...BESIDE.aki, -14, 78)]
  constructor() { this.root.add(this.rider.root, ...this.pets.map((p) => p.root)) }
  get ride() { return this.rider.ride }
  get glows() { return this.rider.glows }
  wear(o: Outfit) { this.rider.wear(o) }
  update(t: number, pose: Pose) {
    this.rider.update(t * RIDER, pose)
    for (const p of this.pets) p.update(t, pose)
  }
  prints(pose: Pose) { return this.rider.prints(pose) }
}

/** Sitting in the snow. The camera stays put, only the head turns. */
const seat = (t: number, x: number, z: number): Pose => ({
  ...seated(x, z), look: gaze(t % LOOP), take: { look: t % LOOP > 11 ? 2 : 0 },
})

/** /lab?sheet=wall&shape=phone: a moving wallpaper, you and two of them under the northern lights, over and over.
    &at=x,z another seat, or &at=700 so far down the main run (more with ;) &t=3,17 a sheet of moments, &save a film in sheets/. In the outfit worn on the website;
    &tell writes that down in sheets/wall-worn.json, &worn wears what is written there. */
export async function wallSheet(app: HTMLElement, params: URLSearchParams) {
  // Another browser has other clothes in it. This writes them down for the one that films.
  if (params.has('tell')) {
    await fetch('/__sheet?name=wall-worn&as=json', { method: 'POST', body: JSON.stringify(worn()) })
    app.textContent = 'Got your outfit. You can close this tab.'
    return
  }
  const shape = params.get('shape') === 'phone' ? 'phone' : 'mac'
  const [w, h, scale] = SHAPES[shape]
  const canvas = document.createElement('canvas')
  const trio = new Trio()
  const stage = new Stage(canvas, 1, trio)
  trio.wear(params.has('worn') ? await wornBefore() : worn())
  stage.loop = LOOP
  stage.setPlace((params.get('place') ?? 'norway') as PlaceId)
  stage.setTime((params.get('time') ?? 'night') as TimeId)
  stage.setSize(w, h, params.has('t') ? 3 : scale)
  const seats = (params.get('at') ?? '1700').split(';').map((s) => { const [a, b] = s.split(',').map(Number); return b === undefined ? [pathX(-a), -a] : [a, b] })
  // Room for the lights and a clock above, and for a dock below.
  stage.shift(0, shape === 'phone' ? -0.1 : -0.09)
  const draw = (t: number, [x, z] = seats[0]) => stage.render(t, seat(t, x, z))

  if (params.has('t')) {
    const times = params.get('t')!.split(',').map(Number)
    const cells = seats.flatMap((s) => times.map((t) => [s, t] as const))
    const cols = Number(params.get('cols') ?? 3)
    const all = document.createElement('canvas')
    ;[all.width, all.height] = [w * 2 * cols, h * 2 * Math.ceil(cells.length / cols)]
    all.style.width = '100%'
    const g = all.getContext('2d')!
    cells.forEach(([s, t], i) => {
      for (let n = 30; n >= 0; n--) draw(t + LOOP - n / FPS, s)
      g.drawImage(canvas, (i % cols) * w * 2, Math.floor(i / cols) * h * 2, w * 2, h * 2)
    })
    app.append(all)
    await saveSheet(all, `wall-${shape}`)
    document.title = `done, ${stage.stats.calls} draw calls, ${stage.stats.triangles} triangles`
    return
  }

  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover'
  app.append(canvas)
  if (params.has('save')) return film(canvas, draw, `wall-${shape}`, LOOP, FPS)
  const tick = (ms: number) => { draw(ms / 1000 + LOOP); requestAnimationFrame(tick) }
  requestAnimationFrame(tick)
}
