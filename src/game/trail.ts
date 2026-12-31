import { NO_TRACK } from '../rider/pose'

const LENGTH = 40
const GAP = 0.6

/** The line left in the snow: where the rider was, every so many metres. */
export class Trail {
  private points: number[] = new Array(LENGTH).fill(NO_TRACK)

  constructor(private z: number) {}

  /** x is NO_TRACK where nothing touches the snow. */
  add(z: number, x: number) {
    while (this.z - z >= GAP) {
      this.z -= GAP
      this.points.unshift(x)
      this.points.length = LENGTH
    }
  }

  /** Where the line runs, by metres behind a rider at z whose own place is x. */
  at(z: number, x: number) {
    const base = this.z - z
    return (behind: number) => {
      const at = (behind - base) / GAP
      if (at < 0) return x
      const i = Math.floor(at)
      const a = this.points[i] ?? NO_TRACK
      const b = this.points[i + 1] ?? NO_TRACK
      return a === NO_TRACK || b === NO_TRACK ? NO_TRACK : a + (b - a) * (at - i)
    }
  }
}
