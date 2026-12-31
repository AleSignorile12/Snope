/** Rows and shelves of choices. Tab goes to one, the arrows go round inside it. */
const GROUPS = '.top, .row, .seg, #rails, #fit-parts, .tiles, .dyes, #fit-row, #trick-list, .course'
/** The long ones are a single stop for Tab: nobody should have to press it sixty times. */
const LONG = '.tiles, .dyes, #trick-list'

const keysIn = (group: Element) => [...group.querySelectorAll<HTMLElement>('button:enabled, a')].filter((b) => b.offsetWidth)

/** Leaves one button of every long group inside box for Tab: the chosen one, or else the first. */
export function rove(box: HTMLElement) {
  const groups = box.matches(LONG) ? [box] : box.querySelectorAll(LONG)
  for (const group of groups) {
    const all = [...group.querySelectorAll<HTMLElement>('button')]
    const stop = all.find((b) => b.getAttribute('aria-pressed') === 'true') ?? all[0]
    for (const b of all) b.tabIndex = b === stop ? 0 : -1
  }
}

/** The nearest one in the next row, by its middle. */
const across = (all: HTMLElement[], from: HTMLElement, way: number) => {
  const mid = (b: HTMLElement) => {
    const r = b.getBoundingClientRect()
    return [r.left + r.width / 2, r.top + r.height / 2]
  }
  const [x, y] = mid(from)
  let best: HTMLElement | undefined
  let least = Infinity
  for (const b of all) {
    const [bx, by] = mid(b)
    const down = (by - y) * way
    const far = down * 10 + Math.abs(bx - x)
    if (down > 8 && far < least) [best, least] = [b, far]
  }
  return best
}

/** Safari's Tab passes over buttons and links, unless they say themselves that they want it. */
const reach = (box: ParentNode) => box.querySelectorAll<HTMLElement>('button:not([tabindex]), a[href]:not([tabindex])').forEach((b) => (b.tabIndex = 0))

/** Whatever is in front of the page: the last window opened, or the choice at the bottom of the mountain. */
const front = () => [...document.querySelectorAll<HTMLElement>('dialog[open]')].at(-1) ?? document.querySelector<HTMLElement>('#arrived:not([hidden])')

/** Inside a window Tab goes round and round, without empty stops on the way. */
const round = (e: KeyboardEvent) => {
  const box = [...document.querySelectorAll<HTMLElement>('dialog[open]')].at(-1)
  if (!box) return
  const stops = [...box.querySelectorAll<HTMLElement>('button:enabled, a, [tabindex]')].filter((b) => b.offsetWidth && b.tabIndex === 0 && !b.matches(':disabled'))
  const [first, last] = [stops[0], stops[stops.length - 1]]
  const out = !stops.includes(e.target as HTMLElement)
  const to = e.shiftKey ? (out || e.target === first) && last : (out || e.target === last) && first
  if (!to) return
  e.preventDefault()
  to.focus()
}

/** Everything on the page that a mouse can do, without one. */
export function keyboard() {
  reach(document)
  new MutationObserver((seen) => seen.forEach((m) => m.addedNodes.length && reach(m.target as Element))).observe(document.body, { childList: true, subtree: true })
  addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !e.defaultPrevented && !e.ctrlKey && !e.altKey && !e.metaKey) return round(e)
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
    const from = (e.target as Element).closest?.<HTMLElement>('button, a')
    const scope = front()
    const next = (group: Element) => {
      const all = keysIn(group)
      const at = all.indexOf(from!)
      return e.key === 'ArrowRight' ? all[at + 1] : e.key === 'ArrowLeft' ? all[at - 1]
        : e.key === 'ArrowDown' ? across(all, from!, 1) : e.key === 'ArrowUp' ? across(all, from!, -1)
        : group.matches(LONG) && e.key === 'Home' ? all[0] : group.matches(LONG) && e.key === 'End' ? all[all.length - 1] : undefined
    }
    let to: HTMLElement | undefined
    if (from && (!scope || scope.contains(from))) {
      const group = from.closest(GROUPS)
      // In a window the arrows go on past the end of a row, to everything else in it.
      to = (group && next(group)) || (scope ? next(scope) : undefined)
    } else if (scope && e.key.startsWith('Arrow') && (e.target === document.body || e.target === scope)) {
      // Nothing chosen yet: start at the main button.
      const all = keysIn(scope)
      to = all.find((b) => b.classList.contains('go')) ?? all[0]
    }
    if (!to) return
    e.preventDefault()
    to.focus()
  })
  addEventListener('focusin', (e) => {
    const b = e.target as HTMLElement
    const group = b.closest?.(LONG)
    if (!group || b.tabIndex === 0) return
    group.querySelectorAll<HTMLElement>('button').forEach((o) => (o.tabIndex = o === b ? 0 : -1))
  })
  // Both of these only show at one point of the scroll, so going to one goes there.
  const arrive = document.getElementById('arrive')!
  arrive.addEventListener('focusin', (e) => {
    const lift = document.getElementById('top')!
    // With reduced motion nothing is pinned, and there is no room to scroll through.
    const room = lift.offsetHeight - lift.querySelector<HTMLElement>('.liftpin')!.offsetHeight
    if (room > 1 && (e.target as HTMLElement).matches(':focus-visible')) scrollTo({ top: room, behavior: 'instant' })
  })
  const gear = document.getElementById('boards')!
  gear.querySelectorAll('.step').forEach((step, i) => step.addEventListener('focusin', () => {
    if (!step.classList.contains('on')) scrollTo({ top: gear.getBoundingClientRect().top + scrollY + innerHeight * (i ? 2.2 : 0.3), behavior: 'instant' })
  }))
}
