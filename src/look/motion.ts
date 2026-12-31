/** Whether to keep things still. The device decides, until the player says otherwise: some people
    have animations turned off on their computer without remembering it, and then the lift, the cannon and the intro are gone. */
const KEY = 'snope-motion'
const asked = matchMedia('(prefers-reduced-motion: reduce)')
let choice: string | null = null
try { choice = localStorage.getItem(KEY) } catch { /* private window */ }
// Phones have no switch for it, so an old "off" can't be left behind there: the device decides again.
if (choice === 'off' && matchMedia('(pointer: coarse)').matches) choice = null
const heard: (() => void)[] = []
const tell = () => {
  // The stylesheets follow this class. A line in the head of each page sets it before anything is drawn.
  document.documentElement.classList.toggle('calm', calm.matches)
  heard.forEach((f) => f())
}

export const calm = {
  get matches() { return choice ? choice === 'off' : asked.matches },
  /** Still because the device says so, not because the player did. */
  get unasked() { return !choice && asked.matches },
  /** Animations on or off, whatever the device says. */
  set(on: boolean) {
    choice = on ? 'on' : 'off'
    try { localStorage.setItem(KEY, choice) } catch { /* lasts until you close it */ }
    tell()
  },
  /** Calls back now and at every change. */
  watch(f: () => void) {
    heard.push(f)
    f()
  },
}
asked.addEventListener('change', tell)
tell()
