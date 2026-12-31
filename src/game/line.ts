import type { Rail } from '../world/park'

export type Feature = 'ramp' | 'rail'
/** After a rail, this many seconds on the snow are fine on the way to the next thing. After a jump, none: that is just landing. */
const TOUCH = 1.6

/** Ramps and rails taken in one go. */
export class Line {
  private parts: Feature[] = []
  private used = new Set<Rail>()
  private snow = 0
  private paid = 0

  private get last() {
    return this.parts[this.parts.length - 1]
  }
  private add(f: Feature) {
    this.parts.push(f)
    this.snow = 0
  }

  /** Off the end of a jump. */
  ramp() {
    if (this.last !== 'rail') this.clear()
    this.add('ramp')
  }
  /** Onto a rail. The same one twice is still one. */
  rail(r: Rail) {
    this.snow = 0
    if (this.used.has(r)) return
    this.used.add(r)
    this.add('rail')
  }
  /** Seconds on the snow. */
  ride(dt: number) {
    this.snow += dt
    if (this.last === 'ramp' || this.snow > TOUCH) this.clear()
  }
  clear() {
    this.parts = []
    this.used.clear()
    this.snow = this.paid = 0
  }

  /** The whole line, if its last part hasn't been paid for yet. Empty when there is nothing to link. now: what is being paid for. */
  pay(now: Feature): Feature[] {
    if (this.last !== now || this.paid === this.parts.length) return []
    this.paid = this.parts.length
    return this.parts.length > 1 ? [...this.parts] : []
  }
}

/** What a line ticks off in the trick guide. */
export const lineIds = (line: Feature[]) => (line.length < 2 ? [] : [line.slice(-2).join(''), ...(line.length > 2 ? ['line'] : [])])
/** Rail to ramp to rail. */
export const lineName = (line: Feature[]) => (line.length > 5 ? `${line.length} in one line` : line.join(' to ').replace(/^./, (c) => c.toUpperCase()))
