import { actPose, Preview } from '../rider/preview'
import type { Outfit } from '../rider/rider'
import type { View } from '../rider/views'

const SIZE = 72
/** Small pictures of the rider wearing something, made a few at a time so the page never waits for them. */
export class Thumbs {
  private canvas = document.createElement('canvas')
  private view: Preview | null = null
  private made = new Map<string, string>()
  private round = 0

  /** Fills every picture in the list. A newer call drops what the older one had left. */
  fill(jobs: { img: HTMLImageElement; wear: Outfit; view: View }[]) {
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

  private draw(wear: Outfit, at: View) {
    this.view ??= new Preview(this.canvas, SIZE, SIZE)
    this.view.wear(wear)
    const pose = { ...actPose({}, 3.3), crouch: 0, spin: wear.ride === 'board' ? 1.2 : 0 }
    this.view.draw(1, pose, ...at)
    const src = this.canvas.toDataURL()
    if (this.made.size > 400) this.made.clear()
    this.made.set(JSON.stringify([wear, at]), src)
    return src
  }

  /** The light may have changed since. */
  forget() { this.made.clear() }
}
