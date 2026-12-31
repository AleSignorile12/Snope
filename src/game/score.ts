import { calm as motion } from '../look/motion'
import type { PlaceId } from '../look/places'
import { best } from './bests'
import { bestTrick, type BestTrick } from './trickbest'
import { gateTimes } from './run'

const $ = (id: string) => document.getElementById(id)!
const calm = () => motion.matches
const said = (n: number) => Math.round(n).toLocaleString('en-US')
const COLOURS = ['#f0b23c', '#e0483e', '#2f6fd0', '#fff3dd']
/** Seconds the points at the finish take to count up. */
const COUNT = 1.1

/** Square confetti out of the middle of a box. Cleans up after itself. */
function confetti(box: HTMLElement, many: number) {
  if (calm()) return
  for (let i = 0; i < many; i++) {
    const bit = document.createElement('i')
    const a = (i / many) * Math.PI * 2 + Math.random() * 0.4
    const far = 90 + Math.random() * 130
    const [x, y] = [Math.cos(a) * far, Math.sin(a) * far * 0.6 - 50]
    bit.className = 'bit'
    bit.style.background = COLOURS[i % COLOURS.length]
    box.append(bit)
    bit.animate([{ transform: 'none', easing: 'cubic-bezier(.1,.7,.3,1)' }, { transform: `translate(${x}px, ${y}px)`, offset: 0.45, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translate(${x * 1.15}px, ${y + 190}px)`, opacity: 0 }], { duration: 1100 + Math.random() * 500 }).onfinish = () => bit.remove()
  }
}

/** The points of this ride on screen, and the fuss when they pass your best. */
export class Score {
  private counted = 0
  private shown = ''
  /** The best before this ride. */
  private target = 0
  private passed = false
  private place: PlaceId = 'alps'
  /** The best trick before this ride, the best one on it, and a new record that still has to be shown. */
  private record: BestTrick | null = null
  private ridden: BestTrick | null = null
  private news: BestTrick | null = null

  start(place: PlaceId, score = 0) {
    this.place = place
    this.target = best.get(place)
    this.record = bestTrick.get(place)
    this.ridden = this.news = null
    this.counted = score
    this.shown = ''
    this.passed = this.target > 0 && score >= this.target
    this.quiet()
  }
  private quiet() {
    $('points').classList.remove('best')
    $('pb').hidden = true
    $('pb').replaceChildren()
  }
  hide() {
    this.quiet()
  }

  /** A trick landed. The very first one on a mountain has nothing to beat. */
  trick(name: string, points: number) {
    if (points > (this.ridden?.points ?? 0)) this.ridden = { name, points }
    const old = bestTrick.get(this.place)
    if (points <= (old?.points ?? 0)) return
    bestTrick.keep(this.place, { name, points })
    if (old) this.news = { name, points }
  }

  step(dt: number, score: number, streak: number) {
    // Points count up instead of jumping.
    this.counted = Math.abs(score - this.counted) < 1 ? score : this.counted + (score - this.counted) * (1 - Math.exp(-10 * dt))
    if (!this.passed && this.target && score > this.target) {
      this.passed = true
      $('points').classList.add('best')
      this.cheer('New best')
    }
    if (this.news) this.cheer('Best trick', `${said(this.news.points)} points`)
    this.news = null
    const next = `${Math.round(this.counted)}|${streak}`
    if (next === this.shown) return
    this.shown = next
    $('points').textContent = said(this.counted)
    $('points').closest('dl')!.classList.toggle('long', this.counted >= 1e6)
    $('gates').textContent = String(streak)
    // Nothing to say, no room taken.
    $('gates').parentElement!.hidden = !streak
    const more = gateTimes(streak)
    $('gate-times').textContent = more > 1 ? `x${more.toFixed(2).replace(/0$/, '')}` : ''
  }

  /** In the middle of the ride: a banner drops in, bounces and leaves.
      There are two places, one above the other, so your best score and your best trick can come together, or one while the other is still there. */
  private cheer(title: string, small = '') {
    const box = $('pb')
    box.hidden = false
    if (!box.children.length) box.append(...[0, 1].map(() => document.createElement('div')))
    const rows = [...box.children] as HTMLElement[]
    const same = rows.find((r) => r.dataset.title === title)
    const row = same ?? rows.find((r) => !r.firstChild) ?? rows[1]
    const second = rows.some((r) => r !== row && r.firstChild)
    row.dataset.title = title
    const [b, i] = [document.createElement('b'), document.createElement('small')]
    b.textContent = title
    i.textContent = small
    row.replaceChildren(b, ...(small ? [i] : []))
    if (!second) confetti(box, 26)
    const [from, over, still] = calm() ? ['none', 'none', 'none'] : ['scale(.2) rotate(-9deg)', 'scale(1.16) rotate(2deg)', 'scale(1) rotate(-2deg)']
    const [now] = [...row.childNodes]
    row.getAnimations().forEach((a) => a.cancel())
    row.animate(
      [{ transform: from, opacity: 0 }, { transform: over, opacity: 1, offset: 0.09 }, { transform: still, offset: 0.15 }, { transform: still, opacity: 1, offset: 0.88 }, { transform: calm() ? 'none' : 'translateY(-50px) scale(.7)', opacity: 0 }],
      // The second one waits a beat, so you can read them in turn.
      { duration: 2600, delay: second ? 280 : 0, easing: 'ease-out', fill: 'both' },
    ).onfinish = () => {
      if (row.firstChild !== now) return
      row.replaceChildren()
      delete row.dataset.title
      if (rows.every((r) => !r.firstChild)) box.hidden = true
    }
  }

  /** At the finish: the points count up, then either a gold stamp or what is left to beat. */
  finish(score: number) {
    this.quiet()
    const box = $('arrived-score')
    const [number, note] = [box.querySelector('b')!, box.querySelector('span')!]
    const beaten = score > this.target
    note.textContent = ''
    box.classList.remove('best')
    const [line, { ridden, record }] = [$('arrived-trick'), this]
    const top = !!ridden && ridden.points > (record?.points ?? 0)
    line.hidden = !ridden
    line.classList.toggle('best', top)
    if (ridden) line.textContent = `${top ? 'New best trick' : 'Best trick'}: ${ridden.name}, ${said(ridden.points)}.${top || !record ? '' : ` Record ${said(record.points)}.`}`
    const end = () => {
      number.textContent = said(score)
      note.textContent = beaten ? 'New best' : `Best ${said(this.target)}`
      box.classList.toggle('best', beaten)
      if (!beaten) return
      if (!calm()) note.animate([{ transform: 'scale(2.6) rotate(-14deg)', opacity: 0 }, { transform: 'scale(.92) rotate(-3deg)', opacity: 1, offset: 0.7 }, { transform: 'none' }], { duration: 340, easing: 'ease-in' })
      confetti(box, 30)
    }
    if (calm() || !score) return end()
    number.textContent = '0'
    const from = performance.now() + 700
    const count = (now: number) => {
      if ($('arrived').hidden) return
      const k = Math.max(0, Math.min(1, (now - from) / 1000 / COUNT))
      number.textContent = said(score * (1 - (1 - k) ** 3))
      if (k < 1) requestAnimationFrame(count)
      else end()
    }
    requestAnimationFrame(count)
  }
}
