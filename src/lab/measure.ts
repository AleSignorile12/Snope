import { PALETTES, type TimeId } from '../look/palettes'
import type { PlaceId } from '../look/places'
import { demoPose } from '../game/demo'
import { INTERNAL_HEIGHT, Stage } from '../world/stage'

/** /lab?sheet=measure: how calm the picture is, and what it costs. &place=japan&snow=1: there, while it snows. */
export function measure(app: HTMLElement, params: URLSearchParams) {
  const W = 480
  const H = INTERNAL_HEIGHT
  const canvas = document.createElement('canvas')
  const small = document.createElement('canvas')
  small.width = W
  small.height = H
  const g = small.getContext('2d', { willReadFrequently: true })!
  const test = new Stage(canvas)
  test.setSize(W, H, 4)
  test.setPlace((params.get('place') ?? 'alps') as PlaceId)
  test.snowing = params.has('snow')
  const grab = (t: number) => {
    test.render(t, demoPose(t))
    g.drawImage(canvas, 0, 0, W, H)
    const d = g.getImageData(0, 0, W, H).data
    return Float32Array.from({ length: W * H }, (_, i) => (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255)
  }
  const gl = test.renderer.getContext()
  const rows = (Object.keys(PALETTES) as TimeId[]).map((time) => {
    test.setTime(time)
    let change = 0
    let busy = 0
    const spots = [2, 9, 17, 26]
    for (const t of spots) {
      const a = grab(t)
      const b = grab(t + 1 / 60)
      a.forEach((v, i) => {
        if (Math.abs(v - b[i]) > 0.04) change++
        if (i && Math.abs(v - a[i - 1]) > 0.04) busy++
      })
    }
    const share = test.shares()
    const sum = (...k: number[]) => Math.round(k.reduce((a, i) => a + share[i], 0))
    const percent = (n: number) => +((n / (W * H * spots.length)) * 100).toFixed(1)
    const px = new Uint8Array(4)
    const start = performance.now()
    for (let i = 0; i < 60; i++) {
      test.render(3 + i / 60, demoPose(3 + i / 60))
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
    }
    return { time, changesPerFrame: percent(change), busyArea: percent(busy), skyAndSnow: sum(0, 1), mountainsAndTrees: sum(2, 3, 11, 12), msPerFrame: +((performance.now() - start) / 60).toFixed(2), ...test.stats }
  })
  const pre = document.createElement('pre')
  pre.textContent = rows.map((r) => JSON.stringify(r)).join('\n')
  app.append(pre)
}
