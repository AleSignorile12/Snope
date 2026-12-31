import { calm } from '../look/motion'

/** The Animations switch, and the line that says why everything stands still. */
export function motion() {
  const all = (q: string) => document.querySelectorAll<HTMLElement>(q)
  const set = (on: boolean) => {
    calm.set(on)
    // A ride carries on as it is. The page is laid out differently without animations, so it starts afresh.
    if (!document.body.classList.contains('playing')) location.reload()
  }
  all('[data-moves]').forEach((b) => b.addEventListener('click', () => set(calm.matches)))
  all('[data-wake]').forEach((b) => b.addEventListener('click', () => {
    set(true)
    document.getElementById('arrived')!.focus({ preventScroll: true })
  }))
  calm.watch(() => {
    all('[data-moves]').forEach((b) => b.setAttribute('aria-pressed', String(!calm.matches)))
    all('.stilled').forEach((p) => (p.hidden = !calm.unasked))
  })
}
