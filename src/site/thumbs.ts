import { actPose, Preview } from '../rider/preview'
import type { Outfit } from '../rider/rider'
import type { Solo } from '../rider/solo'
import type { View } from '../rider/views'

const SIZE = 80
/** What to draw: the whole rider from somewhere, or one thing by itself. */
type Shot = { wear: Outfit; view: View | Solo }
/** Small pictures of the rider wearing something, made a few at a time so the page never waits for them. */
export class Thumbs {
  private canvas = document.createElement('canvas')
  private view: Preview | null = null
  private made = new Map<string, string>()
  private round = 0

  /** Fills every picture in the list. A newer call drops what the older one had left. */
  fill(jobs: (Shot & { img: HTMLImageElement })[]) {
    const round = ++this.round
    const left = jobs.filter(({ img, wear, view }) => {
      const known = this.made.get(JSON.stringify([wear, view]))
      if (known) img.src = known
      return !known
    })
    const some = () => {
      if (round !== this.round) return
      const until = performance.now() + 8
      while (left.length && performance.now() < until) {
        const { img, wear, view } = left.shift()!
        img.src = this.draw(wear, view)
      }
      if (left.length) requestAnimationFrame(some)
    }
    some()
  }

  private draw(wear: Outfit, at: View | Solo) {
    this.view ??= new Preview(this.canvas, SIZE, SIZE, undefined, true)
    if (typeof at === 'string') this.view.alone(at, wear)
    else {
      this.view.whole()
      this.view.wear(wear)
      this.view.draw(1, { ...actPose({}, 3.3), crouch: 0, spin: wear.ride === 'board' ? 1.2 : 0 }, ...at)
    }
    const src = this.canvas.toDataURL()
    if (this.made.size > 400) this.made.clear()
    this.made.set(JSON.stringify([wear, at]), src)
    return src
  }

  /** The light may have changed since. */
  forget() { this.made.clear() }
}
