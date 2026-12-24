import type { TimeId } from '../look/palettes'
import type { Ride } from '../rider/board'
import { fit } from '../world/fit'
import { Stage } from '../world/stage'
import { ACTS, type Ask } from './acts'
import { FROM, NONE, poseAt, SPEED, takesOf } from './poses'

/** Seconds back to plain riding before the next version starts, so versions never cut into each other. */
const CALM = 0.45

/** /lab?sheet=play: ride along and play each pose with the buttons. Press one again, or wait for it to repeat, for another version. */
export function posePage(app: HTMLElement, params: URLSearchParams) {
  const box = document.createElement('div')
  box.className = 'live'
  const canvas = document.createElement('canvas')
  box.append(canvas)
  const bar = document.createElement('div')
  bar.className = 'bar'
  app.append(box, bar)
  const stage = new Stage(canvas)
  stage.setTime((params.get('time') ?? 'day') as TimeId)
  const slug = (name: string) => name.toLowerCase().replace(' ', '-')
  let ride: Ride = params.get('ride') === 'skis' ? 'skis' : 'board'
  let next = Math.max(0, ACTS.findIndex((a) => slug(a.name) === params.get('pose')))
  let take = Math.max(0, Number(params.get('take') ?? 1) - 1)
  // What is on screen. It follows the choice after a calm moment.
  let [now, shownTake, since] = [next, take, 0]
  const marks: (() => void)[] = []
  const refresh = () => {
    stage.rider.wear({ board: 'gates', ride })
    marks.forEach((f) => f())
    history.replaceState(null, '', `/lab?sheet=play&pose=${slug(ACTS[next].name)}&take=${(take % takesOf(next, ride)) + 1}&ride=${ride}`)
  }
  const button = (label: () => string, on: () => boolean, act: () => void) => {
    const b = document.createElement('button')
    b.onclick = () => { act(); refresh() }
    marks.push(() => { b.textContent = label(); b.setAttribute('aria-pressed', String(on())) })
    bar.append(b)
  }
  const pick = (i: number) => {
    i = (i + ACTS.length) % ACTS.length
    take = i === next ? take + 1 : 0
    next = i
    since = -CALM
  }
  button(() => 'Snowboard', () => ride === 'board', () => (ride = 'board'))
  button(() => 'Skis', () => ride === 'skis', () => (ride = 'skis'))
  ACTS.forEach((a, i) => button(() => (next === i ? `${a.name} ${(take % takesOf(i, ride)) + 1}/${takesOf(i, ride)}` : a.name), () => next === i, () => pick(i)))
  addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ' ': 0 }[e.key]
    if (step === undefined) return
    e.preventDefault()
    pick(next + step)
    refresh()
  })
  const resize = () => fit(stage, canvas, innerWidth, innerHeight)
  addEventListener('resize', resize)
  resize()
  refresh()

  const shown = { ...NONE }
  let [t, z, last] = [0, FROM, performance.now()]
  const loop = (at: number) => {
    const dt = Math.min(0.05, (at - last) / 1000)
    last = at
    t += dt
    const act = ACTS[next]
    since += dt
    if (act.loop && since >= act.loop) { pick(next); refresh() }
    if (since >= 0) [now, shownTake] = [next, take]
    const ask = { ...NONE, ...(since < 0 ? {} : ACTS[now].ask(since)) }
    for (const k of Object.keys(shown) as (keyof Ask)[]) {
      // A full turn is no turn: carry on from there instead of unwinding.
      if ((k === 'spin' || k === 'flip') && shown[k] - ask[k] > Math.PI) shown[k] -= Math.PI * 2
      const rate = k === 'sit' ? (since < 0 ? 12 : 4) : k === 'go' ? 3 : k === 'carve' ? 7 : 16
      // A fall keeps its own time.
      shown[k] = k === 'tumble' ? ask[k] : ask[k] + (shown[k] - ask[k]) * Math.exp(-rate * dt)
    }
    z -= SPEED * shown.go * dt
    if (z < -3200) z = FROM
    stage.render(t, poseAt(z, shown, shownTake, ride))
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
