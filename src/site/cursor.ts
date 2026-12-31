import { calm } from './steps'

const CELL = 3
const PULL = 0.26
const REACH = 22
const HUG = 9
/** Body, lower rim and craters of the sun or moon, for each light. The moon is as round and full as the sun. */
const SKY = {
  dawn: [[255, 236, 190], [240, 176, 160], [255, 214, 196]],
  day: [[255, 224, 138], [240, 178, 60], [255, 224, 138]],
  golden: [[255, 158, 74], [224, 98, 48], [255, 158, 74]],
  // The moon, on its way up.
  dusk: [[255, 226, 222], [206, 150, 190], [236, 196, 206]],
  night: [[255, 246, 216], [196, 194, 226], [222, 214, 216]],
}
/** Craters, as shares of the radius: x, y, size. */
const CRATERS = [[-0.35, -0.3, 0.26], [0.35, 0.1, 0.2], [-0.15, 0.42, 0.16]]

const hypot = Math.hypot
/** Smooth union of two distances: this is what makes the neck of goo. */
const melt = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}

/**
 * Mouse only. A blob of goo follows the pointer and stretches when it moves. Near a button it
 * lets go of the pointer and wraps the button, and the button leans towards the pointer.
 */
export function cursor(canvas: HTMLCanvasElement, idle: () => boolean) {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
  const g = canvas.getContext('2d')!
  const mouse = { x: -200, y: -200, seen: false }
  // Nearly as wide at the back as at the front, and quick to catch up: a full, short trail.
  const blobs = [{ x: 0, y: 0, r: 15, rate: 24 }, { x: 0, y: 0, r: 14, rate: 26 }, { x: 0, y: 0, r: 12.5, rate: 24 }, { x: 0, y: 0, r: 10.5, rate: 22 }]
  const tint = SKY.day.map((c) => [...c])
  /** Shrinks to a small sun beside the pointer while you read, so it never covers words. */
  let size = 1
  let reading = false
  // The frame of goo round a button, eased from the pointer's place to the button's.
  const frame = { x: 0, y: 0, w: 0, h: 0, on: 0 }
  const leaning = new Map<HTMLElement, { x: number; y: number }>()
  let target: HTMLElement | null = null
  let last = 0
  let running = false

  const resize = () => {
    canvas.width = Math.ceil(innerWidth / CELL)
    canvas.height = Math.ceil(innerHeight / CELL)
  }
  resize()
  addEventListener('resize', resize)
  // Kept in the browser's top layer, and moved above the pause menu each time that opens.
  const raise = () => {
    if (canvas.matches(':popover-open')) canvas.hidePopover()
    canvas.showPopover()
  }
  raise()
  const watch = new MutationObserver(raise)
  document.querySelectorAll('dialog').forEach((d) => watch.observe(d, { attributeFilter: ['open'] }))

  /** A button's own place, without the lean we gave it. */
  const place = (el: HTMLElement) => {
    const b = el.getBoundingClientRect()
    const o = leaning.get(el)
    return { x: b.left + b.width / 2 - (o?.x ?? 0), y: b.top + b.height / 2 - (o?.y ?? 0), w: b.width / 2, h: b.height / 2 }
  }
  /** Whether you can see and press the side of it that is nearest the pointer. */
  const shown = (el: HTMLElement) => {
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false
    const b = el.getBoundingClientRect()
    const near = (v: number, from: number, to: number) => Math.max(from + 6, Math.min(to - 6, v))
    return el.contains(document.elementFromPoint(near(mouse.x, b.left, b.right), near(mouse.y, b.top, b.bottom)))
  }
  const find = () => {
    // The guide opens on top of the pause menu and comes after it in the page.
    const scope = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document
    let best: HTMLElement | null = null
    let near = REACH
    for (const el of scope.querySelectorAll<HTMLElement>('button:not(.airs-show button), .top a, footer a')) {
      const p = place(el)
      if (!p.w || el.closest('[inert]')) continue
      const d = hypot(Math.max(0, Math.abs(mouse.x - p.x) - p.w), Math.max(0, Math.abs(mouse.y - p.y) - p.h))
      // Something on top of it, or a hidden one: leave it alone.
      if (d < near && shown(el)) {
        near = d
        best = el
      }
    }
    return best
  }

  const draw = (dt: number) => {
    const ease = (from: number, to: number, rate: number) => to + (from - to) * Math.exp(-rate * dt)
    let moving = 0
    target = mouse.seen ? find() : null
    const goal = target ? place(target) : null
    // Rows of choices already have a sliding marker, and wide list rows would swing: they hug without leaning.
    const leans = target && (target.classList.contains('go') || target.classList.contains('quiet'))
    if (target && leans && !leaning.has(target)) leaning.set(target, { x: 0, y: 0 })
    for (const [el, o] of leaning) {
      const p = el === target ? goal! : null
      const lim = (v: number) => Math.max(-10, Math.min(10, v))
      o.x = ease(o.x, p ? lim((mouse.x - p.x) * PULL) : 0, 14)
      o.y = ease(o.y, p ? lim((mouse.y - p.y) * PULL) : 0, 14)
      moving += Math.abs(o.x) + Math.abs(o.y)
      if (!p && Math.abs(o.x) + Math.abs(o.y) < 0.1) {
        el.style.translate = ''
        leaning.delete(el)
      } else el.style.translate = `${o.x}px ${o.y}px`
    }

    const lean = target ? leaning.get(target) : null
    frame.on = ease(frame.on, goal ? 1 : 0, goal ? 14 : 18)
    if (goal) {
      if (frame.on < 0.08) Object.assign(frame, { x: mouse.x, y: mouse.y, w: 0, h: 0 })
      frame.x = ease(frame.x, goal.x + (lean?.x ?? 0), 20)
      frame.y = ease(frame.y, goal.y + (lean?.y ?? 0), 20)
      frame.w = ease(frame.w, goal.w + HUG, 16)
      frame.h = ease(frame.h, goal.h + HUG, 16)
    } else {
      frame.x = ease(frame.x, mouse.x, 10)
      frame.y = ease(frame.y, mouse.y, 10)
      frame.w = ease(frame.w, 0, 18)
      frame.h = ease(frame.h, 0, 18)
    }
    size = ease(size, reading && !target ? 0.42 : 1, 14)
    moving += Math.abs(size - (reading && !target ? 0.42 : 1)) * 9
    let px = mouse.x + 6 + (1 - size) * 14
    let py = mouse.y + 8 + (1 - size) * 20
    const sky = SKY[(document.body.dataset.sky ?? 'day') as keyof typeof SKY]
    tint.forEach((c, i) => c.forEach((v, j) => {
      c[j] = ease(v, sky[i][j], 7)
      moving += Math.abs(c[j] - sky[i][j]) * 0.02
    }))
    for (const b of blobs) {
      b.x = ease(b.x, px, b.rate)
      b.y = ease(b.y, py, b.rate)
      moving += hypot(b.x - px, b.y - py)
      px = b.x
      py = b.y
    }

    g.clearRect(0, 0, canvas.width, canvas.height)
    if (!mouse.seen) return moving
    const [body, rim, crater] = tint.map((c) => `rgb(${c.map(Math.round).join()})`)
    const head = blobs[0]
    const xs = blobs.map((b) => b.x)
    const ys = blobs.map((b) => b.y)
    const has = frame.w > 2 && frame.h > 2
    const x0 = Math.floor((Math.min(...xs, has ? frame.x - frame.w : 1e9) - 24) / CELL)
    const x1 = Math.ceil((Math.max(...xs, has ? frame.x + frame.w : -1e9) + 24) / CELL)
    const y0 = Math.floor((Math.min(...ys, has ? frame.y - frame.h : 1e9) - 24) / CELL)
    const y1 = Math.ceil((Math.max(...ys, has ? frame.y + frame.h : -1e9) + 24) / CELL)
    // Inside a held button the blob shrinks away, so the words stay clear.
    const thin = 1 - frame.on
    const hole = target ? { x: frame.x, y: frame.y, w: goal!.w + 2, h: goal!.h + 2 } : null
    for (let cy = Math.max(0, y0); cy < Math.min(canvas.height, y1); cy++)
      for (let cx = Math.max(0, x0); cx < Math.min(canvas.width, x1); cx++) {
        const x = (cx + 0.5) * CELL
        const y = (cy + 0.5) * CELL
        if (hole && Math.abs(x - hole.x) < hole.w && Math.abs(y - hole.y) < hole.h) continue
        let d = 1e3
        for (const b of blobs) d = melt(d, hypot(x - b.x, y - b.y) - b.r * size * (0.35 + 0.65 * thin), 16)
        if (has) {
          const qx = Math.abs(x - frame.x) - frame.w + 8
          const qy = Math.abs(y - frame.y) - frame.h + 8
          d = melt(d, hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 8, 22)
        }
        if (d >= 0) continue
        const r = head.r * size
        const [hx, hy] = [(x - head.x) / r, (y - head.y) / r]
        g.fillStyle = CRATERS.some(([a, b, c]) => hypot(hx - a, hy - b) < c) && thin > 0.5 ? crater : d > -CELL * 1.1 && y > head.y ? rim : body
        g.fillRect(cx, cy, 1, 1)
      }
    const off = goal && [frame.x - goal.x - (lean?.x ?? 0), frame.y - goal.y - (lean?.y ?? 0), frame.w - goal.w - HUG, frame.h - goal.h - HUG]
    return moving + (off ? off.reduce((sum, v) => sum + Math.abs(v), 0) : frame.w)
  }

  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (idle() || calm.matches) {
      for (const el of leaning.keys()) el.style.translate = ''
      leaning.clear()
      g.clearRect(0, 0, canvas.width, canvas.height)
      running = false
      return
    }
    running = draw(dt) > 0.3
    if (running) requestAnimationFrame(loop)
  }
  const wake = () => {
    if (running) return
    running = true
    last = performance.now()
    requestAnimationFrame(loop)
  }
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return
    if (!mouse.seen) blobs.forEach((b) => Object.assign(b, { x: e.clientX, y: e.clientY }))
    Object.assign(mouse, { x: e.clientX, y: e.clientY, seen: true })
    reading = !!(e.target as Element).closest?.('p, h1, h2, h3, li, td, th, .plate')
    wake()
  })
  addEventListener('scroll', () => mouse.seen && wake(), { passive: true })
  // A button may have faded out, or in, under a pointer that is standing still.
  addEventListener('transitionend', () => mouse.seen && wake())
  new MutationObserver(() => mouse.seen && wake()).observe(document.body, { attributeFilter: ['data-sky'] })
  document.documentElement.addEventListener('pointerleave', () => {
    mouse.seen = false
    wake()
  })
}
