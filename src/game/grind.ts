import type { Ride } from '../rider/board'
import { layout } from '../world/layout'
import { railAt, type Rail } from '../world/park'
import { nearest } from './air'
import type { Landed } from './tricks'

/** How close you have to be to land on a rail: to the side, and up or down. Kind, because aiming is hard. */
const SIDE = 1.25
const HIGH = 0.5
/** Seconds after leaving a rail before the next can catch you. */
const PAUSE = 0.35
/** Shorter slides don't count. */
const LEAST = 3
const QUARTER = Math.PI / 2

/** What a slide is called, by which end is pressed and whether the board lies across. And its id in the guide. */
const NAMES: Record<Ride, Record<string, [string, string]>> = {
  board: { '': ['50-50', 'fifty'], side: ['Boardslide', 'slide'], nose: ['Nosepress', 'nosepress'], tail: ['Tailpress', 'tailpress'], noseside: ['Noseslide', 'noseslide'], tailside: ['Tailslide', 'tailslide'] },
  skis: { '': ['Straight grind', 'fifty'], side: ['Rail slide', 'slide'], nose: ['Nose press', 'nosepress'], tail: ['Tail press', 'tailpress'], noseside: ['Nose slide', 'noseslide'], tailside: ['Tail slide', 'tailslide'] },
}

/** Sliding along a rail, a box or a log. */
export class Grind {
  rail: Rail | null = null
  /** The way the board should point, in quarter turns. */
  private turn = 0
  private steered = false
  private metres = 0
  private sideways = 0
  /** Which end the weight is on: 1 the front, -1 the back. Metres of each, and the sides that led. */
  press = 0
  private pushed = false
  private pressed = { 1: 0, [-1]: 0 }
  private sides = new Set<number>()
  private since = 9

  /** The rail under these feet, if there is one. low: how low they were a moment ago. peak: the top of the roof next to them. */
  catch(dt: number, x: number, y: number, z: number, low: number, peak: Rail | null): Rail | null {
    this.since += dt
    if (this.since < PAUSE) return null
    let [best, near]: [Rail | null, number] = [null, SIDE]
    for (const r of peak ? [...layout.rails, peak] : layout.rails) {
      const k = (r.z - z) / r.long
      const off = Math.abs(r.x + r.dx * k - x)
      if (k < 0 || k > 0.92 || off > near) continue
      const top = railAt(r, k)
      if (y < top + 0.12 && Math.max(y, low) > top - HIGH) [best, near] = [r, off]
    }
    return best
  }

  start(rail: Rail, spin: number) {
    this.rail = rail
    this.turn = nearest(spin, QUARTER)
    // Keys still held from the air have to be let go first.
    this.steered = this.pushed = true
    this.press = 0
    this.pressed = { 1: 0, [-1]: 0 }
    this.sides.clear()
    this.metres = this.sideways = 0
  }

  /** Slides on and returns the turn of the board. Every press left or right is a quarter turn; up and down put the weight on one end. */
  step(dt: number, metres: number, k: number, steer: number, push: number, spin: number, charging: boolean) {
    const now = Math.abs(steer) > 0.5
    if (now && !this.steered) this.turn -= Math.sign(steer) * QUARTER
    this.steered = now
    const leans = Math.abs(push) > 0.5
    if (!leans) this.pushed = false
    this.press = leans && !this.pushed && k < 0.9 ? Math.sign(push) : 0
    if (this.press) this.pressed[this.press as 1 | -1] += metres
    // Straightens out before the end, unless they are about to jump.
    if (k > 0.86 && !charging) this.turn = nearest(this.turn, Math.PI)
    this.metres += metres
    if (Math.abs(Math.sin(spin)) > 0.6) {
      this.sideways += metres
      this.sides.add(Math.sign(Math.sin(spin)))
    }
    return this.turn + (spin - this.turn) * Math.exp(-11 * dt)
  }

  /** Off the rail. What it was called and what it pays. */
  leave(ride: Ride): Landed | null {
    this.rail = null
    this.since = 0
    if (this.metres < LEAST) return null
    const much = this.metres * 0.35
    const side = this.sideways > much
    const end = this.pressed[1] > much ? 'nose' : this.pressed[-1] > much ? 'tail' : ''
    // Sideways one way, then the other, without leaving the rail.
    const swapped = side && this.sides.size > 1
    const [name, id] = NAMES[ride][`${end}${side ? 'side' : ''}`]
    const points = Math.round(this.metres) * 10 + (side ? 150 : 50) + (end ? 100 : 0) + (swapped ? 150 : 0)
    return { name: `${name}${swapped ? ' switch-up' : ''}, ${Math.round(this.metres)} m`, points, ids: [id, ...(swapped ? ['switchup'] : [])] }
  }

  /** Forget everything: a new start. */
  clear() {
    this.rail = null
    this.since = 9
  }
}
