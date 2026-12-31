import { hand } from '../game/hand'

/** The left-handed switch, and every sentence and picture that says which thumb does what. */
export function hands() {
  const all = (q: string) => document.querySelectorAll<HTMLElement>(q)
  all('[data-lefty]').forEach((b) => b.addEventListener('click', () => hand.set(!hand.lefty)))
  hand.watch(() => {
    const [steers, acts] = hand.lefty ? ['right', 'left'] : ['left', 'right']
    document.body.classList.toggle('lefty', hand.lefty)
    all('[data-lefty]').forEach((b) => b.setAttribute('aria-pressed', String(hand.lefty)))
    all('[data-steers]').forEach((e) => (e.textContent = steers))
    all('[data-acts]').forEach((e) => (e.textContent = acts))
    document.querySelector('.phone')!.setAttribute('aria-label', `A phone held sideways. The ${steers} half steers, the ${acts} half jumps.`)
  })
}
