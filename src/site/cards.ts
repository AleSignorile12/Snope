/** Owner's rule: every card has an X to leave it, always. All of them get it here, so nobody has to remember. */
export const crosses = () => document.querySelectorAll<HTMLElement>('dialog, [data-card]').forEach(cross)
export function cross(card: HTMLElement) {
  const x = document.createElement('button')
  x.className = 'cross'
  x.type = 'button'
  x.dataset.leave = ''
  x.innerHTML = '<svg viewBox="0 0 7 7" shape-rendering="crispEdges" aria-hidden="true"><path d="M0 0h2v1h1v1h1V1h1V0h2v2H6v1H5v1h1v1h1v2H5V6H4V5H3v1H2v1H0V5h1V4h1V3H1V2H0z"/></svg><span class="sr">Close</span>'
  if (card instanceof HTMLDialogElement) x.addEventListener('click', () => card.close())
  // A card longer than the screen scrolls, and its X stays where it is.
  card.addEventListener('scroll', () => (x.style.translate = `0 ${card.scrollTop}px`))
  // Last, so opening a card still puts the keyboard on what it is about.
  card.append(x)
}
