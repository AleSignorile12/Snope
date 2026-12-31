import { Group } from 'three'
import { PALETTES, type TimeId } from '../look/palettes'
import { PLACES, type PlaceId } from '../look/places'
import { ACTS, type Act, type Around } from '../mascot/acts'
import { Body } from '../mascot/body'
import type { Buddy } from '../mascot/buddy'
import { Duo } from '../mascot/duo'
import { NEWCOMERS } from '../mascot/newcomers'
import { isPet, petOf, PETS, stand, type PetId } from '../mascot/pets'
import type { Actor, Pose } from '../rider/pose'
import { actPose, Preview } from '../rider/preview'
import { fit } from '../world/fit'
import { Stage } from '../world/stage'
import { cue, story, TIMES } from './dogStory'
import { saveSheet } from './lookSheet'

/** The moments of every act worth a look. */
const MOMENTS: Record<Act, (number | [number, Partial<Around>])[]> = {
  run: [0.06, 0.3, 0.55, 0.8].map((k): [number, Partial<Around>] => [k, { speed: 6, stride: k, you: 0 }]).concat([[0.1, { speed: 1.6, stride: 0.2, you: 0 }], [0.1, { speed: 1.6, stride: 0.7, you: 0 }]]),
  ask: [0.35, 1.3, 1.52, 2, 3.4, 12], ride: [[0.18, { speed: 5 }], [1, { speed: 16 }], [1, { speed: 16, carve: 1 }], [2, { speed: 16, carve: -1 }], [1.3, { speed: 16, t: 5.7 }], [3, { speed: 8 }]],
  jump: [0.05, 0.15, 0.3, 0.5, 0.7, 1].map((k): [number, Partial<Around>] => [k, { speed: 16 }]), slide: [0.1, 0.4, 0.7, 1, 1.3, 1.6].map((k): [number, Partial<Around>] => [k, { speed: 16 }]),
  call: [0.1, 0.42, 0.6, 0.82, 1.6, 4.1], sit: [0.5, 3.6, 5.6, 5.64, 8, 12], sleep: [0.4, 0.8, 1.2, 1.7, 2.1, 4],
}
/** A cat takes other things at other times. */
const CAT_MOMENTS: typeof MOMENTS = {
  ...MOMENTS, ask: [0.2, 1.1, 1.7, 3.1, 3.4, 13], ride: [...MOMENTS.ride.slice(0, 5), [8, { speed: 14 }]], call: [0.2, 0.6, 1, 1.6, 2.7, 3.7], sit: [0.5, 2, 5, 5.15, 7.2, 12.1], sleep: [0.4, 1.2, 1.6, 2.7, 3.1, 5],
}
const AKI_MOMENTS: typeof MOMENTS = {
  ...MOMENTS, ask: [0.6, 1.7, 2.4, 3.9, 4.4, 12.5], call: [0.1, 0.45, 0.55, 0.7, 1.4, 2.3], sit: [0.5, 3.2, 5.8, 8.4, 9.9, 10.5], sleep: [0.6, 2.5, 5.5, 5.75, 6, 8],
}
/** The four from the mountains fall asleep in the middle of things, and get up again. */
const LOCAL_MOMENTS: typeof MOMENTS = {
  ...MOMENTS, ask: [], ride: [...MOMENTS.ride.slice(0, 4), [7.4, { speed: 16, t: 7.4 }], [8.3, { speed: 16, t: 8.3 }]], sit: [0.4, 1.8, 4.4, 5.05, 6.9, 12], sleep: [0.7, 1.35, 2.1, 2.8, 3.6, 6],
}
/** The eight who came later all have a story of their own, each with other times. */
const NEW_MOMENTS: typeof MOMENTS = { ...LOCAL_MOMENTS, ask: [0.4, 0.8, 1.3, 1.95, 2.6, 3.4], call: [0.2, 0.5, 0.8, 1.2, 1.75, 2.6], sit: [0.15, 0.6, 2.3, 3.4, 4.8, 6.8], jump: [0.05, 0.15, 0.3, 0.45, 0.6, 0.9].map((k): [number, Partial<Around>] => [k, { speed: 16 }]) }
const momentsOf: Partial<Record<PetId, typeof MOMENTS>> = { oscar: CAT_MOMENTS, aki: AKI_MOMENTS, tappo: LOCAL_MOMENTS, sento: LOCAL_MOMENTS, viento: LOCAL_MOMENTS, brunost: LOCAL_MOMENTS, ...Object.fromEntries(Object.keys(NEWCOMERS).map((id) => [id, NEW_MOMENTS])) }
/** The moments of a visit to catch, in this order: the first time each is true. */
const SHOTS: [string, (d: Buddy, p: Pose, t: number) => boolean][] = [
  ['running in', (_d, _p, t) => t > TIMES.come + 0.95], ['asking', (d, _p, t) => d.act === 'ask' && t > 5], ['together', (d, p) => d.act === 'ride' && d.route.together && p.speed > 15 && near(d, p) < 1.7],
  ['his own line', (d, p) => d.act === 'ride' && near(d, p) > 4.5 && d.root.position.z < p.z - 3], ['his own rail', (d, p) => d.act === 'slide' && !p.rail && near(d, p) > 3], ['his own jump', (d, p) => d.act === 'jump' && !p.air && near(d, p) > 3],
  ['you jump, he rides', (d, p) => d.act === 'ride' && p.air && (p.lift ?? 0) > 0.8], ['back together', (d, p) => d.act === 'ride' && d.route.together && near(d, p) < 1.7],
  ['stopped', (d, _p, t) => d.act === 'sit' && t > TIMES.still + 2], ['itching', (d, _p, t) => d.act === 'sit' && t > TIMES.still + 7.5], ['asleep', (d, _p, t) => d.act === 'sleep' && t > TIMES.look - 1], ['off he goes', (d, _p, t) => d.phase === 'leaving' && t > TIMES.go + 0.5],
]
const near = (d: Buddy, p: Pose) => Math.abs(d.root.position.x - p.x)

/** /lab?sheet=chicco&who=oscar: every act, moment by moment, from behind and from the front; then a whole visit on the mountain. */
export function dogSheet(app: HTMLElement, params: URLSearchParams) {
  const [N, S, COLS, BAR] = [90, 2, 12, 24]
  const [W, H] = [(N * S * COLS) / 4, 304]
  const all = document.createElement('canvas')
  ;[all.width, all.height] = [N * S * COLS, (N * S + BAR) * ACTS.length + H * 3]
  all.style.width = '100%'
  const g = all.getContext('2d')!
  g.imageSmoothingEnabled = false
  g.fillStyle = '#14132b'
  g.fillRect(0, 0, all.width, all.height)
  g.fillStyle = '#fff3dd'
  g.font = '600 16px sans-serif'

  const source = document.createElement('canvas')
  const who = petOf(params)
  const duo = new Duo()
  duo.buddy.be(who)
  const two = pairOf(duo, params)
  const stage = new Stage(source, 1, duo)
  stage.setSize(480, 270, 2)
  stage.setTime('day')
  stage.setPlace(placeOf(params))
  const body = new Body(who)
  const { size } = PETS[who]
  const holder: Actor = { root: new Group().add(body.mesh), ride: 'board', wear() {}, update() {}, prints: () => [] }
  const view = new Preview(document.createElement('canvas'), N, N, holder)
  ACTS.forEach((act, r) => {
    const y = r * (N * S + BAR)
    g.fillText(act, 6, y + 18)
    ;(momentsOf[who] ?? MOMENTS)[act].forEach((m, i) => {
      const [k, around] = Array.isArray(m) ? m : [m, {}]
      body.pose(stand(act, k, around, who))
      for (const [half, turn] of [[0, 0.45], [6, 2.55]]) {
        view.draw(1, actPose({}, 3.3), turn, 1.9 * size, 0.36 * size)
        g.drawImage(view.canvas, (half + i) * N * S, y + BAR, N * S - 2, N * S)
      }
    })
  })

  // The visit, from its start: the moments worth a picture, as they come.
  let worst = 0
  let most = 0
  let i = 0
  let was = 0
  for (let t = 1 / 60; t < TIMES.end && i < SHOTS.length; t += 1 / 60) {
    const pose = story(t)
    cue(duo.buddy, was, t)
    if (two) cue(duo.buddies[1], was - 0.8, t - 0.8)
    duo.update(t, pose)
    was = t
    const [name, now] = SHOTS[i]
    if (!now(duo.buddy, pose, t)) continue
    for (let n = 0; n < 12; n++) stage.render(t, pose)
    worst = Math.max(worst, stage.stats.calls)
    most = Math.max(most, stage.stats.triangles)
    const [x, y] = [(i % 4) * W, (N * S + BAR) * ACTS.length + Math.floor(i / 4) * H]
    g.drawImage(source, 0, 0, 960, 540, x, y, W - 4, H - 4)
    g.fillStyle = '#14132b'
    g.fillText(`${t.toFixed(1)} ${name}`, x + 8, y + 20)
    i++
  }
  app.append(all)
  void saveSheet(all, two ? 'two' : who).then(() => (document.title = `done, ${worst} draw calls, ${most} triangles`))
}

/** &two brings another one as well; &two=chicco says who. */
const pairOf = (duo: Duo, params: URLSearchParams) => { const two = params.get('two'); duo.buddies[1].be(isPet(two) ? two : petOf(params) === 'oscar' ? 'chicco' : 'oscar'); return two !== null }

/** /lab?sheet=visit: the same visit as a film, over and over. &time=night &place=alps */
const placeOf = (params: URLSearchParams) => { const p = params.get('place') ?? 'norway'; return (p in PLACES ? p : 'norway') as PlaceId }
export function visit(app: HTMLElement, params: URLSearchParams) {
  const asked = params.get('time') ?? 'day'
  const canvas = document.createElement('canvas')
  const box = document.createElement('div')
  box.className = 'live'
  box.append(canvas)
  app.append(box)
  const duo = new Duo()
  duo.buddy.be(petOf(params))
  const two = pairOf(duo, params)
  const stage = new Stage(canvas, 1, duo)
  stage.setTime((asked in PALETTES ? asked : 'day') as TimeId)
  stage.setPlace(placeOf(params))
  const resize = () => fit(stage, canvas, innerWidth, innerHeight)
  addEventListener('resize', resize)
  resize()
  let t = 0
  // Starting halfway, everything before it still happened.
  for (const from = Number(params.get('t') ?? 0); t < from; t += 1 / 60) { cue(duo.buddy, t - 1 / 60, t); duo.update(t, story(t)) }
  let last = performance.now()
  const loop = (now: number) => {
    const was = t
    t += Math.min(0.05, (now - last) / 1000)
    last = now
    if (t > TIMES.end) t = 0
    cue(duo.buddy, was, t)
    if (two) cue(duo.buddies[1], was - 0.8, t - 0.8)
    stage.render(t, story(t))
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
