import { DROP_TIMES, WARNING } from '../sound/radio'
import { calm } from './steps'

const TIMES = `x${DROP_TIMES}`
/** Seconds the result stays, long enough to read. */
const STAYS = 2200

/** The song beside the rider, above the seconds in the air: a count-in to the drop, gone the moment it comes, then what a landing on it paid. No box. */
export class BeatMark {
  private box = document.getElementById('beat')!
  private big = this.box.querySelector('b')!
  private small = this.box.querySelector('span')!
  private shown = ''
  private until = 0

  step(beat: number | null, hit: { boost: number; extra: number } | null, [x, y]: [number, number]) {
    const { box } = this
    const now = performance.now()
    if (hit) {
      const drop = hit.boost >= DROP_TIMES
      this.write(drop ? 'drop' : 'on', drop ? TIMES : 'On beat', `+${hit.extra.toLocaleString('en-US')}`)
      this.until = now + STAYS
      if (!calm.matches) this.big.animate([{ scale: '1.7' }, { scale: '.9', offset: 0.6 }, { scale: '1' }], { duration: 260, easing: 'ease-out' })
    } else if (now >= this.until) {
      if (beat === null) return this.hide()
      this.write('count', TIMES, '', Math.min(WARNING, Math.floor(WARNING - beat) + 1))
    }
    // Its foot stands on the seconds in the air, see airtime.ts.
    const [w, h] = [innerWidth, innerHeight]
    box.style.translate = `${Math.round(Math.min(w - (w < 900 ? 76 : 110), x * w))}px calc(${Math.round(Math.max(h * 0.24, y * h))}px - 100% - 8px)`
  }

  private write(state: string, big: string, small: string, full = 0) {
    const key = `${state}|${small}|${full}`
    if (key === this.shown) return
    this.shown = key
    this.box.hidden = false
    this.box.className = state
    this.big.textContent = big
    this.small.replaceChildren(...(full ? Array.from({ length: WARNING }, (_, i) => Object.assign(document.createElement('i'), { className: i < full ? 'full' : '' })) : [small]))
  }

  hide() {
    if (this.box.hidden) return
    this.box.hidden = true
    this.shown = ''
    this.until = 0
  }
}
