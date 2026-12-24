const calm = matchMedia('(prefers-reduced-motion: reduce)')
/** A message stays at least this long before the next one may take its place. */
const LEAST = 1500

/** Short messages over the ride: a title, a line under it, or both. Longer ones stay longer. */
export class Toast {
  private up = 0
  private wait = 0
  constructor(private box: HTMLElement) {}

  say(title: string, line = '', points = '') {
    clearTimeout(this.wait)
    const late = this.up + LEAST - performance.now()
    if (late > 0) this.wait = window.setTimeout(() => this.show(title, line, points), late)
    else this.show(title, line, points)
  }

  private show(title: string, line: string, points: string) {
    this.up = performance.now()
    this.box.replaceChildren(...([['strong', title], ['em', points], ['span', line]] as const).filter(([, text]) => text).map(([tag, text]) => {
      const el = document.createElement(tag)
      el.textContent = text
      return el
    }))
    const move = calm.matches ? '0 0' : '0 10px'
    const duration = Math.min(6000, 2200 + (title.length + line.length) * 45)
    const fade = 220 / duration
    this.box.getAnimations().forEach((a) => a.cancel())
    this.box.animate(
      [{ opacity: 0, translate: move, easing: 'cubic-bezier(.2,.8,.2,1)' }, { opacity: 1, translate: '0 0', offset: fade }, { opacity: 1, translate: '0 0', offset: 1 - fade }, { opacity: 0, translate: '0 0' }],
      { duration },
    )
  }

  clear() {
    clearTimeout(this.wait)
    this.up = 0
    this.box.getAnimations().forEach((a) => a.cancel())
  }
}
