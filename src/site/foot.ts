import pieces from '../../brand/wordmark-pieces.svg?raw'
import { calm } from './steps'

/** All in squares of the logo, which is 58 wide: how far the pointer reaches, and how far it pushes a piece. */
const REACH = 11
const PUSH = 2.6
/** Degrees. A gate only leans over, so it may lean further. */
const TURN = 15
const LEAN = 34
/** Springy enough to swing past its place once before it settles. */
const STIFF = 190
const DAMP = 15

interface Piece { el: SVGGElement; gate: boolean; x: number; y: number; w: number; h: number; now: number[]; speed: number[] }

/** The big logo at the bottom. Left alone it is simply the logo; its pieces swing away from a pointer or finger and back. */
export function foot() {
  const box = document.getElementById('word')!
  box.innerHTML = pieces
  const svg = box.querySelector('svg')!
  let all: Piece[] = []
  const hand = { x: 0, y: 0, on: false }
  /** Seconds into the one wave that runs down the logo when you first get here. */
  let wave: number | null = null
  let running = false
  let last = 0

  /** Where a piece wants to be: sideways, down, turned. */
  const goal = (p: Piece) => {
    if (!hand.on) return [0, 0, 0]
    // Measured to the nearest side of the piece, so long ones feel you along their whole length.
    const [dx, dy] = [p.x - hand.x, p.y - hand.y]
    const far = Math.hypot(Math.max(0, Math.abs(dx) - p.w / 2), Math.max(0, Math.abs(dy) - p.h / 2))
    if (far >= REACH) return [0, 0, 0]
    const k = (1 - far / REACH) ** 2
    const d = Math.max(1, Math.hypot(dx, dy))
    // Even dead centre it has to go one way.
    const side = (dx < 0 ? -1 : 1) * Math.max(0.5, Math.min(1, Math.abs(dx) / 3))
    if (p.gate) return [0, 0, side * k * LEAN]
    return [(dx / d) * k * PUSH, (dy / d) * k * PUSH, side * (dy > 0 ? -1 : 1) * k * TURN]
  }

  const step = (dt: number) => {
    let moving = 0
    for (const p of all) {
      const to = goal(p)
      for (let i = 0; i < 3; i++) {
        p.speed[i] += ((to[i] - p.now[i]) * STIFF - p.speed[i] * DAMP) * dt
        p.now[i] += p.speed[i] * dt
        moving = Math.max(moving, Math.abs(p.speed[i]), Math.abs(to[i] - p.now[i]))
      }
    }
    return moving
  }
  const loop = (now: number) => {
    // The first frame can carry a time from just before it was asked for.
    let left = Math.max(0, Math.min(0.05, (now - last) / 1000))
    last = now
    if (wave !== null) {
      wave += left
      // From the s, down the hill, and off past the end of the track.
      const x = wave * 62 - 8
      Object.assign(hand, { x, y: 3 + x * 0.2, on: x < 70 })
      if (x >= 70) wave = null
    }
    let moving = step(0)
    for (; left > 0; left -= 1 / 120) moving = step(Math.min(left, 1 / 120))
    running = moving > 0.02 || wave !== null
    for (const p of all) {
      if (!running && !hand.on) p.now = [0, 0, 0]
      const [x, y, turn] = p.now
      if (x || y || turn) p.el.setAttribute('style', `transform:translate(${x.toFixed(3)}px,${y.toFixed(3)}px) rotate(${turn.toFixed(2)}deg)`)
      else p.el.removeAttribute('style')
    }
    if (running) requestAnimationFrame(loop)
  }
  const wake = () => {
    if (running || calm.matches) return
    all = all.length ? all : [...svg.querySelectorAll('g')].map((el) => {
      const b = el.getBBox()
      return { el, gate: el.classList.contains('gate'), x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height, now: [0, 0, 0], speed: [0, 0, 0] }
    })
    running = true
    last = performance.now()
    requestAnimationFrame(loop)
  }

  const follow = (e: PointerEvent) => {
    const b = svg.getBoundingClientRect()
    wave = null
    Object.assign(hand, { x: ((e.clientX - b.left) / b.width) * 58, y: ((e.clientY - b.top) / b.height) * 19, on: true })
    wake()
  }
  const leave = () => {
    if (wave !== null) return
    hand.on = false
    wake()
  }
  box.addEventListener('pointerdown', follow)
  box.addEventListener('pointermove', follow)
  for (const end of ['pointerleave', 'pointercancel'] as const) box.addEventListener(end, leave)

  new IntersectionObserver((seen, eye) => {
    if (!seen[seen.length - 1].isIntersecting) return
    eye.disconnect()
    wave = 0
    wake()
  }, { threshold: 0.7 }).observe(box)
}
