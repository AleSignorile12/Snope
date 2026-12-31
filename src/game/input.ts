import type { Gaze } from './gaze'
import { hand } from './hand'
import type { Controls } from './run'

export type Action = 'left' | 'right' | 'faster' | 'slower' | 'jump' | 'grab'

export const KEYS: Record<string, Action> = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'faster', KeyW: 'faster',
  ArrowDown: 'slower', KeyS: 'slower',
  Space: 'jump',
  ShiftLeft: 'grab', ShiftRight: 'grab', KeyG: 'grab',
}

/** While sitting, this much of the screen from the top is for looking around. Below it are the thumbs. */
const VIEW = 0.6

const STILL = ['touchstart', 'touchend', 'contextmenu', 'selectstart']

/** Keyboard and touch, turned into Controls. Only listens while attached. */
export class Input {
  private held = new Set<string>()
  private stick: { id: number; x: number; y: number; dx: number; dy: number } | null = null
  /** The finger that is looking around, while the rider sits. */
  private eye: { id: number; x: number; y: number } | null = null
  private pressed = false
  private thumbs = new Map<number, 'jump' | 'grab' | 'style'>()

  constructor(private surface: HTMLElement, private airborne: () => boolean, private knob: HTMLElement, private sitting: () => boolean, private gaze: Gaze, private carried: () => boolean) {}

  private down = (e: KeyboardEvent) => {
    // A window is open over the ride: its keys are its own.
    if (!KEYS[e.code] || e.ctrlKey || document.querySelector('dialog[open]')) return
    if (e.metaKey || e.altKey) {
      // Cmd or Alt with an arrow is "previous page". Not in the middle of a ride.
      if (e.code.startsWith('Arrow')) e.preventDefault()
      return
    }
    // Let focused buttons keep their own Space.
    if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return
    e.preventDefault()
    if (!e.repeat) this.pressed = true
    this.held.add(e.code)
  }
  private up = (e: KeyboardEvent) => this.held.delete(e.code)

  private start = (e: PointerEvent) => {
    if (e.target !== this.surface) return
    e.preventDefault()
    this.surface.setPointerCapture(e.pointerId)
    this.pressed = true
    // Being carried up the mountain, there is nothing to steer: all of the screen is the view.
    if (this.carried() || (this.sitting() && e.clientY < innerHeight * VIEW)) {
      if (this.eye) return
      this.eye = { id: e.pointerId, x: e.clientX, y: e.clientY }
      if (e.pointerType !== 'mouse') this.gaze.touch()
    } else if (e.clientX < innerWidth / 2 !== hand.lefty && !this.stick) {
      this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }
      this.drawKnob()
    } else this.thumbs.set(e.pointerId, !this.airborne() ? 'jump' : e.clientY < innerHeight / 2 ? 'style' : 'grab')
  }
  /** Phones start marking text, or show a magnifying glass, on a long press or a double tap. Not while playing. */
  private still = (e: Event) => e.cancelable && e.preventDefault()
  private drag = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') this.gaze.point((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1)
    else if (this.eye?.id === e.pointerId) {
      this.gaze.swipe((e.clientX - this.eye.x) / innerWidth, (e.clientY - this.eye.y) / innerHeight)
      this.eye = { id: e.pointerId, x: e.clientX, y: e.clientY }
    }
    if (this.stick?.id !== e.pointerId) return
    this.stick.dx = Math.max(-1, Math.min(1, (e.clientX - this.stick.x) / 52))
    this.stick.dy = Math.max(-1, Math.min(1, (e.clientY - this.stick.y) / 64))
    this.drawKnob()
  }
  private end = (e: PointerEvent) => {
    if (this.eye?.id === e.pointerId) this.eye = null
    if (this.stick?.id === e.pointerId) {
      this.stick = null
      this.drawKnob()
    }
    this.thumbs.delete(e.pointerId)
  }

  private drawKnob() {
    this.knob.hidden = !this.stick
    if (!this.stick) return
    this.knob.style.transform = `translate(${this.stick.x}px, ${this.stick.y}px)`
    this.knob.style.setProperty('--dx', `${this.stick.dx * 30}px`)
    this.knob.style.setProperty('--dy', `${this.stick.dy * 30}px`)
  }

  attach() {
    addEventListener('keydown', this.down)
    addEventListener('keyup', this.up)
    addEventListener('blur', this.clear)
    getSelection()?.removeAllRanges()
    for (const type of STILL) this.surface.addEventListener(type, this.still, { passive: false })
    this.surface.addEventListener('pointerdown', this.start)
    this.surface.addEventListener('pointermove', this.drag)
    this.surface.addEventListener('pointerup', this.end)
    this.surface.addEventListener('pointercancel', this.end)
  }

  detach() {
    removeEventListener('keydown', this.down)
    removeEventListener('keyup', this.up)
    removeEventListener('blur', this.clear)
    for (const type of STILL) this.surface.removeEventListener(type, this.still)
    this.surface.removeEventListener('pointerdown', this.start)
    this.surface.removeEventListener('pointermove', this.drag)
    this.surface.removeEventListener('pointerup', this.end)
    this.surface.removeEventListener('pointercancel', this.end)
    this.clear()
  }

  clear = () => {
    this.held.clear()
    this.thumbs.clear()
    this.stick = this.eye = null
    this.pressed = false
    this.drawKnob()
  }

  /** A finger rests on the view. */
  get looking() {
    return this.eye !== null
  }

  private on(action: Action) {
    for (const code of this.held) if (KEYS[code] === action) return true
    return false
  }

  read(): Controls {
    const thumb = [...this.thumbs.values()]
    const press = this.pressed
    this.pressed = false
    const dead = (v: number) => (Math.abs(v) < 0.18 ? 0 : v)
    const keysX = Number(this.on('right')) - Number(this.on('left'))
    const keysY = Number(this.on('faster')) - Number(this.on('slower'))
    // On touch, pushing forward only counts in the air or with a clear push.
    const dy = this.stick ? -this.stick.dy : 0
    return {
      steer: keysX || dead(this.stick?.dx ?? 0),
      push: keysY || (Math.abs(dy) > 0.55 ? dy : 0),
      jump: this.on('jump') || thumb.includes('jump'),
      grab: this.on('grab') || thumb.includes('grab'),
      style: thumb.includes('style'),
      press,
    }
  }
}
