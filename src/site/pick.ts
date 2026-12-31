import { cross } from './cards'

/** On a phone the top of the page is one row: the place, the time and the snow. Tapping the place or the time opens its choices in that same row. */
export function pick() {
  const tools = document.querySelector<HTMLElement>('.tools')!
  const small = matchMedia('(max-width: 639px), (max-width: 1023px) and (min-height: 521px)')
  const segs = [...tools.querySelectorAll<HTMLElement>('.seg')].filter((s) => s.children.length > 1)
  const show = (seg: HTMLElement | null) => {
    tools.classList.toggle('open', !!seg)
    for (const s of segs) {
      s.classList.toggle('open', s === seg)
      s.classList.add('folds')
    }
  }
  cross(tools)
  const x = tools.querySelector<HTMLElement>('.cross')!
  const close = (back = true) => {
    const was = segs.find((s) => s.classList.contains('open'))
    show(null)
    if (was && back) was.querySelector<HTMLElement>('[aria-pressed=true]')?.focus({ preventScroll: true })
  }
  // Before the buttons hear it: the first tap only opens.
  tools.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button')
    if (!small.matches || !b) return
    if (b === x) return close()
    const seg = segs.find((s) => s.contains(b))
    if (!seg) return
    if (seg.classList.contains('open')) return void setTimeout(close)
    e.stopPropagation()
    show(seg)
  }, true)
  addEventListener('pointerdown', (e) => { if (!tools.contains(e.target as Node)) close(false) })
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close() })
  small.addEventListener('change', () => show(null))
  show(null)
}
