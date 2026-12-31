import { calm } from '../look/motion'
import { radio } from '../sound/radio'

/** Seconds in the air before it is worth counting. */
const FROM = 0.6

/** The seconds in the air, counting next to the rider while they fly. No box, only the number. */
export class AirTime {
  private box = document.getElementById('air')!
  private best = 0
  private shown = ''
  private leaving: Animation | null = null

  /** seconds: in the air right now, or null on the snow. fell: it ended in a crash. x and y: where it stands, in shares of the picture. */
  step(seconds: number | null, fell: boolean, [x, y]: [number, number]) {
    const { box } = this
    if (seconds !== null && seconds >= FROM) {
      this.leaving?.cancel()
      this.leaving = null
      this.best = seconds
      box.hidden = false
      box.classList.remove('done')
      this.write(seconds)
      // It hops on the beat, so you can hear and see when to land.
      box.classList.toggle('beat', radio.pulse)
    } else if (this.best) {
      if (fell) this.hide()
      else this.land()
      this.best = 0
    }
    if (box.hidden) return
    // Stays with the rider, also while it says goodbye. Never off the side of a narrow screen, and never up under the score.
    const [w, h] = [innerWidth, innerHeight]
    box.style.translate = `${Math.round(Math.min(w - (w < 900 ? 76 : 110), x * w))}px ${Math.round(Math.max(h * 0.24, y * h))}px`
  }

  private write(seconds: number) {
    const text = `${seconds.toFixed(1)} s`
    if (text !== this.shown) this.box.textContent = this.shown = text
  }

  /** Landed: it turns gold, hops and goes. */
  private land() {
    const { box } = this
    box.classList.add('done')
    const [big, up] = calm.matches ? ['1', '0 0'] : ['1.3', '0 -26px']
    const child = document.createElement('b')
    child.textContent = this.shown
    box.replaceChildren(child)
    this.shown = ''
    this.leaving = child.animate([{ scale: '1', translate: '0 0' }, { scale: big, offset: 0.14 }, { scale: '1', translate: '0 0', opacity: 1, offset: 0.7 }, { scale: '1', translate: up, opacity: 0 }], { duration: 1000, easing: 'ease-out', fill: 'forwards' })
    this.leaving.onfinish = () => this.hide()
  }

  hide() {
    this.leaving?.cancel()
    this.leaving = null
    this.best = 0
    this.shown = ''
    this.box.hidden = true
  }
}
