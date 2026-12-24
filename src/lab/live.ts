import { PALETTES, type TimeId } from '../look/palettes'
import { demoPose } from '../game/demo'
import { Stage } from '../world/stage'
import { fit } from '../world/fit'

/** /lab?time=night: the run in motion, full screen. */
export function live(app: HTMLElement, params: URLSearchParams) {
  let time = (params.get('time') ?? 'day') as TimeId
  if (!(time in PALETTES)) time = 'day'

  const box = document.createElement('div')
  box.className = 'live'
  const canvas = document.createElement('canvas')
  box.append(canvas)
  const bar = document.createElement('div')
  bar.className = 'bar'
  const fps = document.createElement('output')
  app.append(box, bar)

  const test = new Stage(canvas, Number(params.get('seed') ?? 1))
  const buttons: (() => void)[] = []
  const button = (label: string, active: () => boolean, act: () => void) => {
    const b = document.createElement('button')
    b.textContent = label
    b.onclick = () => { act(); refresh() }
    buttons.push(() => b.setAttribute('aria-pressed', String(active())))
    bar.append(b)
  }
  const refresh = () => {
    test.setTime(time)
    buttons.forEach((f) => f())
    history.replaceState(null, '', `/lab?time=${time}`)
  }
  let paused = false
  for (const id of Object.keys(PALETTES) as TimeId[]) button(PALETTES[id].label, () => time === id, () => (time = id))
  button('Pause', () => paused, () => (paused = !paused))
  bar.append(fps)

  const resize = () => fit(test, canvas, innerWidth, innerHeight)
  addEventListener('resize', resize)
  resize()
  refresh()

  let t = Number(params.get('t') ?? 0)
  let last = performance.now()
  let frames = 0
  let since = last
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (!paused) t += dt
    test.render(t, demoPose(t))
    if (++frames && now - since > 1000) {
      fps.textContent = `${Math.round((frames * 1000) / (now - since))} fps`
      frames = 0
      since = now
    }
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
