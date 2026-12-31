import { FLAG_H, FLAG_W, FLAGS, pixels } from '../rider/flags'
import { unwritten } from '../rider/letters'
import { legless } from '../rider/legs'
import { NATIONS } from '../rider/nations'
import { actPose, Preview } from '../rider/preview'
import { HOUSE, type Look } from '../rider/wardrobe'
import { Stage } from '../world/stage'
import { saveSheet } from './lookSheet'

/** /lab?sheet=nations: every team jacket and trousers from the front and the back, with its flag and, to check it, the one of this computer.
    &part=0 to 3 for a quarter of them, larger. &mix=1 for the jacket of the country before, so the two flags must differ. A * is our own idea, not a jacket somebody wore. */
export function nationSheet(app: HTMLElement, params: URLSearchParams) {
  const part = params.get('part')
  const [N, S, COLS, ROW] = [84, 2, part ? 7 : 11, 104]
  new Stage(document.createElement('canvas')).setTime('day')
  const view = new Preview(document.createElement('canvas'), N, N)
  const codes = Object.keys(NATIONS)
  const size = Math.ceil(codes.length / 4)
  const some = part ? codes.slice(Number(part) * size, (Number(part) + 1) * size) : codes
  const all = document.createElement('canvas')
  all.width = COLS * N * 2 * S * 0.8
  all.height = Math.ceil(some.length / COLS) * ROW * S
  all.style.cssText = 'width:100%;image-rendering:pixelated'
  const g = all.getContext('2d')!
  g.fillStyle = '#9db9c9'
  g.fillRect(0, 0, all.width, all.height)
  const flat = document.createElement('canvas')
  ;[flat.width, flat.height] = [FLAG_W, FLAG_H]
  some.forEach((code, n) => {
    const top = params.has('mix') ? some.at(n - 1)! : code
    const [x, y] = [(n % COLS) * N * 2 * S * 0.8, Math.floor(n / COLS) * ROW * S]
    const look: Look = { ...HOUSE, head: ['none', 'cream', 'red'], extra: ['none', 'gold', 'cream'], pack: ['none', 'teal', 'cream'], jacket: ['team', 'red', 'ink', top], trousers: ['team', 'red', 'ink', code] }
    ;[2.6, 0.3].forEach((around, i) => {
      view.wear({ look, ride: 'skis' })
      view.draw(6, { ...actPose({}, 3.3), crouch: 0 }, around, 3.3, 0.92)
      g.imageSmoothingEnabled = false
      g.drawImage(view.canvas, N * 0.1, 0, N * 0.8, N, x + i * N * 0.8 * S, y, N * 0.8 * S, N * S)
    })
    flat.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(pixels(code)), FLAG_W, FLAG_H), 0, 0)
    g.drawImage(flat, x + 4, y + N * S, FLAG_W * 2, FLAG_H * 2)
    g.font = '40px sans-serif'
    g.fillText([...code].map((c) => String.fromCodePoint(0x1f1a5 + c.toUpperCase().charCodeAt(0))).join(''), x + 58, y + N * S + 32)
    g.fillStyle = '#1b1b20'
    g.font = '600 15px sans-serif'
    g.fillText((NATIONS[code].guess ? '* ' : '') + NATIONS[code].name, x + 112, y + N * S + 22)
  })
  app.append(all)
  const lost = [...codes.filter((c) => !FLAGS[c] || unwritten(NATIONS[c].short).length), ...Object.keys(FLAGS).filter((c) => !NATIONS[c]), ...legless()]
  void saveSheet(all, `nations${part ?? ''}`).then(() => (document.title = `done, ${codes.length} countries, without a flag, a jacket or a letter: ${lost.join() || '-'}`))
}
