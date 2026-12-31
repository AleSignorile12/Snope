import { Preview } from '../rider/preview'
import { Romp } from '../site/romp'

/** /lab?sheet=yard&ride=skis: the falls in the clearing at the end of the page. Knocked over, buried, dug out, up again; the last rows start in the air. */
export function yardSheet(app: HTMLElement, params: URLSearchParams) {
  const ride = params.get('ride') === 'skis' ? 'skis' : 'board'
  const [w, h] = [150, 132]
  const source = document.createElement('canvas')
  const view = new Preview(source, w, h, undefined, true)
  view.drift('#a9c3ea', '#6c8cc8')
  view.wear({ ride, board: 'gates' })
  const moments: [string, number, number][] = [['hit', 0.05, 0], ['0.3 s', 0.3, 0], ['0.5 s', 0.5, 0], ['0.7 s', 0.7, 0], ['0.95 s', 0.95, 0], ['buried', 1.6, 0], ['2 scoops', 2, 2], ['4 scoops', 2.4, 4], ['free', 2.8, 5], ['getting up', 3.1, 5], ['up', 3.8, 5]]
  const all = document.createElement('canvas')
  ;[all.width, all.height] = [w * moments.length, h * 10]
  all.style.cssText = 'width:100%;image-rendering:pixelated'
  const g = all.getContext('2d')!
  g.font = '700 10px sans-serif'
  let far = 0
  for (let n = 0; n < 10; n++) {
    const romp = new Romp(300, () => ride, () => {})
    romp.rest = 0
    let clock = 0
    const step = () => {
      clock += 1 / 60
      const pose = romp.step(1 / 60)
      const now = { ...pose, take: { ...pose.take, fall: n % 5 } }
      view.draw(clock, now, 0, 6.8, 1.42)
      return now
    }
    for (let i = 0; i < 60; i++) step()
    if (n > 4) {
      romp.trick()
      for (let i = 0; i < 58 + (n - 5) * 8; i++) step()
    }
    let before = step()
    for (let i = 0; i < 3; i++) romp.hit()
    let [t, scoops] = [0, 0]
    moments.forEach(([name, at, want], m) => {
      for (; t < at; t += 1 / 60) {
        if (romp.digging && scoops < want && Math.round(t * 60) % 8 === 0) {
          romp.scoop()
          scoops++
        }
        const now = step()
        far = Math.max(far, Math.abs(now.y - before.y))
        before = now
      }
      g.fillStyle = '#4866a3'
      g.fillRect(m * w, n * h, w, h)
      g.drawImage(source, m * w, n * h)
      g.fillStyle = '#fff3dd'
      g.fillText(`${n > 4 ? 'air, ' : ''}fall ${(n % 5) + 1}, ${name}`, m * w + 4, n * h + 12)
    })
  }
  const note = document.createElement('pre')
  note.textContent = `biggest step in height between two pictures: ${far.toFixed(2)} m`
  app.append(note, all)
}
