import type { TimeId } from '../look/palettes'
import type { PlaceId } from '../look/places'
import type { Ride } from '../rider/board'
import { layout, REGIONS, regionAt } from '../world/layout'
import { EDGE } from '../world/terrain'
import { found } from './found'
import { landed } from './guide'
import { Gaze } from './gaze'
import { Input } from './input'
import { line, REGION_LINES } from './lines'
import { drawMap } from './map'
import { Run, type RunEvent } from './run'
import { Toast } from './toast'

const STEP = 1 / 120

const $ = (id: string) => document.getElementById(id)!
const best = {
  get: () => { try { return Number(localStorage.getItem('snope-best')) || 0 } catch { return 0 } },
  set: (v: number) => { try { localStorage.setItem('snope-best', String(v)) } catch { /* private window */ } },
}

/** A ride in progress: input, score display, pause menu. Drawing stays with the caller. */
export class Session {
  paused = false
  private run!: Run
  private input: Input
  private gaze = new Gaze(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  private told = false
  private late = 0
  private landings = 0
  private sat = false
  private toast = new Toast($('toast'))
  private menu = $('menu') as HTMLDialogElement
  private shown = ''
  private counted = 0
  private region = -1
  /** Off the edge of the map. */
  private wide = false

  /** look says which mountain, light and gear are showing; wipe changes the picture behind a wipe. */
  constructor(from: { x: number; z: number; score?: number }, private look: () => { place: PlaceId; time: TimeId; ride: Ride }, private wipe: (apply: () => void) => void, private onQuit: () => void) {
    this.input = new Input($('pad'), () => this.run.air, $('knob'), () => this.run.sitting, this.gaze)
    this.begin(from)
    this.input.attach()
    $('hud').hidden = false
    $('pause').addEventListener('click', this.pause)
    $('resume').addEventListener('click', this.close)
    $('again').addEventListener('click', this.again)
    $('quit').addEventListener('click', this.quit)
    this.menu.addEventListener('close', this.resume)
    addEventListener('keydown', this.keys)
    addEventListener('blur', this.pause)
    document.addEventListener('visibilitychange', this.hidden)
    $('pad').focus({ preventScroll: true })
  }

  /** Enough to carry on from here another time. */
  get spot() {
    const { x, z, score } = this.run
    return { x, z, score }
  }

  private begin(from?: { x: number; z: number; score?: number }) {
    this.run = new Run(from)
    this.wide = false
    this.late = this.counted = 0
    this.region = from ? regionAt(from.z) : -1
    this.showFound()
    $('hints').classList.remove('gone')
    setTimeout(() => $('hints').classList.add('gone'), 9000)
  }

  private showFound() {
    $('found').textContent = `${found.on(this.look().place).length}/${layout.finds.length}`
  }

  /** Redraws the map in the pause menu. */
  map() {
    const { place, time } = this.look()
    const known = found.on(place)
    drawMap($('map') as HTMLCanvasElement, place, time, known, this.run)
    $('map-note').textContent = Math.abs(this.run.x) > EDGE ? 'You’re off the map. There’s no wall, so ride as far as you like.' : known.length ? `Found ${known.length} of ${layout.finds.length}. Pale squares are still waiting.` : 'Pale squares are things to find. Look for tall gold flags.'
  }

  /** Another mountain was chosen: start at its summit. */
  moved() {
    this.keep()
    this.begin()
    this.map()
  }

  private keys = (e: KeyboardEvent) => {
    if (this.paused || e.repeat || (e.code !== 'Escape' && e.code !== 'KeyP')) return
    e.preventDefault()
    this.pause()
  }
  private hidden = () => document.hidden && this.pause()

  pause = () => {
    if (this.paused) return
    this.paused = true
    this.input.clear()
    this.keep()
    $('menu-score').textContent = `${this.run.score} points so far. Your best is ${best.get()}.`
    this.map()
    this.menu.showModal()
  }
  private close = () => this.menu.close()
  private resume = () => {
    this.paused = false
    $('pad').focus({ preventScroll: true })
  }
  private again = () => {
    this.wipe(() => this.begin())
    this.menu.close()
  }
  private quit = () => {
    this.menu.close()
    this.end()
    this.onQuit()
  }

  private keep() {
    if (this.run.score > best.get()) best.set(this.run.score)
  }

  private end() {
    this.keep()
    this.input.detach()
    $('hud').hidden = true
    $('pause').removeEventListener('click', this.pause)
    $('resume').removeEventListener('click', this.close)
    $('again').removeEventListener('click', this.again)
    $('quit').removeEventListener('click', this.quit)
    this.menu.removeEventListener('close', this.resume)
    removeEventListener('keydown', this.keys)
    removeEventListener('blur', this.pause)
    document.removeEventListener('visibilitychange', this.hidden)
    document.body.classList.remove('sitting')
    this.toast.clear()
  }

  private react(e: RunEvent) {
    if (e.kind === 'gate' && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      $('gates').animate([{ transform: 'translateY(-6px)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' })
    if (e.kind === 'find') {
      const { place } = this.look()
      if (found.add(place, e.name)) this.toast.say(e.name, line('find'))
      this.showFound()
    } else if (e.kind === 'bottom') this.wipe(() => {
      this.run.toTop()
      this.region = -1
      this.toast.say('The lift takes you back up', line('bottom'))
    })
    else if (e.kind === 'trick') this.trick(e)
    else if (e.kind === 'fall') this.toast.say('', line('fall'))
    else if (e.kind === 'gate' && e.streak % 5 === 0) this.toast.say(`${e.streak} gates in a row`, line('gates'))
  }

  /** The trick by its real name. A remark now and then, not every time. */
  private trick(e: Extract<RunEvent, { kind: 'trick' }>) {
    const fresh = landed.add(this.run.feet, e.ids)
    const remark = e.chain > 1 ? (this.landings++ % 2 ? '' : line('chain')) : fresh && e.ids.length ? 'First time. It’s in the trick guide now.' : this.landings++ % 3 ? '' : line('trick')
    this.toast.say(e.name, remark, `${e.points}${e.chain > 1 ? `, ${e.chain} in a row` : ''}`)
  }

  /** Advances the ride and returns what to draw. */
  frame(dt: number) {
    if (!this.paused) {
      this.late = Math.min(this.late + dt, 0.1)
      const controls = this.input.read()
      this.run.feet = this.look().ride
      while (this.late >= STEP) {
        for (const e of this.run.step(STEP, controls)) this.react(e)
        this.late -= STEP
      }
      const { score, streak, metres, sitting } = this.run
      const region = regionAt(this.run.z)
      if (region > this.region && this.region >= 0) this.toast.say(REGIONS[region].name, REGION_LINES[REGIONS[region].name])
      this.region = region
      const off = Math.abs(this.run.x)
      if (!this.wide && off > EDGE + 60) this.toast.say('Off the map', line('wide'))
      if (off > EDGE + 60) this.wide = true
      else if (off < EDGE - 60) this.wide = false
      // Points count up instead of jumping.
      this.counted = Math.abs(score - this.counted) < 1 ? score : this.counted + (score - this.counted) * (1 - Math.exp(-10 * dt))
      const total = Math.round(this.counted)
      const next = `${total}|${streak}|${metres}`
      if (next !== this.shown) {
        this.shown = next
        $('points').textContent = String(total)
        $('gates').textContent = String(streak)
        $('metres').textContent = String(metres)
      }
      if (sitting && !this.sat) this.toast.say('', this.told ? line('sit') : matchMedia('(pointer: coarse)').matches ? 'Drag up here to look around.' : 'Move the mouse to look around.')
      this.told ||= sitting
      this.sat = sitting
      this.gaze.step(dt, sitting, this.input.looking)
      document.body.classList.toggle('sitting', sitting)
    }
    return { ...this.run.pose(), look: this.gaze.look }
  }
}
