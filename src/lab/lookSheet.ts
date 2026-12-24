import { PALETTES, type TimeId } from '../look/palettes'
import { demoPose } from '../game/demo'
import { INTERNAL_HEIGHT, Stage } from '../world/stage'

const W = 480
const H = INTERNAL_HEIGHT
const SCALE = 3
const times = Object.keys(PALETTES) as TimeId[]

export async function saveSheet(canvas: HTMLCanvasElement, name: string) {
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r))
  if (blob) await fetch(`/__sheet?name=${name}`, { method: 'POST', body: blob })
}

/** /lab?sheet=look: two moments of the run at every time of day. */
export function lookSheet(app: HTMLElement, params: URLSearchParams) {
  const moments = (params.get('t') ?? '5.6,13.5').split(',').map(Number)
  const source = document.createElement('canvas')
  const test = new Stage(source, Number(params.get('seed') ?? 1))
  test.setSize(W, H, SCALE)
  test.rider.wear({ ride: params.get('ride') === 'skis' ? 'skis' : 'board' })
  const all = document.createElement('canvas')
  all.width = W * 2 * times.length
  all.height = H * 2 * moments.length
  const page = document.createElement('main')
  page.className = 'sheet'
  times.forEach((time, i) => {
    const col = document.createElement('section')
    col.innerHTML = `<h2>${PALETTES[time].label}</h2>`
    moments.forEach((t, j) => {
      test.setTime(time)
      test.render(t, demoPose(t))
      const c = document.createElement('canvas')
      c.width = source.width
      c.height = source.height
      c.getContext('2d')!.drawImage(source, 0, 0)
      all.getContext('2d')!.drawImage(source, i * W * 2, j * H * 2, W * 2, H * 2)
      const link = document.createElement('a')
      link.href = `/lab?time=${time}`
      link.setAttribute('aria-label', `${PALETTES[time].label}, in motion`)
      link.append(c)
      col.append(link)
    })
    page.append(col)
  })
  app.append(page)
  if (import.meta.env.DEV) void saveSheet(all, 'look')
}

/** /lab?sheet=brand: clean frames, saved to sheets/. */
export async function brandFrames(app: HTMLElement) {
  const canvas = document.createElement('canvas')
  const test = new Stage(canvas)
  app.append(canvas)
  const shots: [string, TimeId, number][] = [
    ['light-day', 'day', 13.1],
    ['light-golden', 'golden', 13.1],
    ['light-night', 'night', 13.1],
    ['run-day', 'day', 13.5],
  ]
  test.setSize(640, H, 3)
  for (const [name, time, t] of shots) {
    test.setTime(time)
    test.render(t, demoPose(t))
    await saveSheet(canvas, name)
  }
  document.title = 'done'
}
