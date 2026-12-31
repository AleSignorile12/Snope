import { calm } from './steps'
/* Safari on iPhone tells a page where it is only about nine times a second while a finger scrolls. Whatever follows
   the scroll reads `glide.y`, which eases from one report to the next, so it moves on every frame. Elsewhere it is scrollY. */
const RARE = CSS.supports('-webkit-touch-callout', 'none') && !calm.matches
/** How closely it follows. Lower is smoother and later. */
const PULL = 16

let y = scrollY
let speed = 0
let last = 0
let running = false
const followers: (() => void)[] = []
const tell = () => followers.forEach((f) => f())

const step = (now: number) => {
  const dt = Math.min(0.05, Math.max(0, now - last) / 1000)
  last = now
  // A spring without bounce, solved exactly, so the frame rate doesn't matter.
  const off = y - scrollY
  const push = (speed + PULL * off) * dt
  const fade = Math.exp(-PULL * dt)
  speed = (speed - PULL * push) * fade
  y = scrollY + (off + push) * fade
  running = Math.abs(y - scrollY) > 0.3 || Math.abs(speed) > 4
  if (running) requestAnimationFrame(step)
  else snap()
  tell()
}
const snap = () => {
  y = scrollY
  speed = 0
}

addEventListener('scroll', () => {
  if (!RARE) {
    snap()
    tell()
  } else if (!running && y !== scrollY) {
    running = true
    last = performance.now()
    requestAnimationFrame(step)
  }
}, { passive: true })

export const glide = {
  /** Where the page is, for anything that moves with it. */
  get y() { return RARE ? y : scrollY },
  /** Calls back on every frame the page moves. */
  on: (f: () => void) => { followers.push(f) },
  /** Goes somewhere at once, with no easing. */
  jump(top: number) {
    scrollTo({ top, behavior: 'instant' })
    snap()
  },
}
