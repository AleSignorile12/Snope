import { line } from '../game/lines'
import type { Ride } from '../rider/board'
import type { Pose } from '../rider/pose'
import { Preview } from '../rider/preview'
import type { Outfit } from '../rider/rider'
import { setLabel } from './buttons'
import { Romp } from './romp'
import { calm } from './steps'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
/** Night snow and wood, as in palettes.ts. */
const SNOW = '#4866a3', SHADE = '#26396f', DOT = '#6c8cc8', BALL = '#dfe8ff', RIM = '#a9c3ea', LIP = '#2f6fd0'
/** The rider's own picture, and how far down it their feet are drawn. */
const [BOX_W, BOX_H] = [150, 132]
const FLIGHT = 0.42

interface Ball { x0: number; y0: number; x: number; y: number; t: number }
interface Bit { x: number; y: number; vx: number; vy: number; t: number }

/** The clearing at the end of the page: the rider plays, you throw snowballs, and sometimes one comes back. */
export function yard(worn: Required<Outfit>) {
  const canvas = $<HTMLCanvasElement>('yard-view')
  const box = canvas.parentElement!
  const bubble = $('yard-says')
  const g = canvas.getContext('2d')!
  const scene = new Image()
  scene.src = new URL('../../brand/scene-night.svg', import.meta.url).href
  const sprite = document.createElement('canvas')
  let view: Preview | null = null
  let [W, H, S] = [200, 130, 2]
  let clock = 0
  let shown = 0
  let count = 0
  let pose: Pose
  const balls: Ball[] = []
  const bits: Bit[] = []
  const marks: { x: number; y: number }[] = []
  const track: number[] = []
  /** The one that comes back: seconds since it was thrown. */
  let back: number | null = null

  const ground = () => H - Math.round(H * 0.16)
  const say = (text: string) => {
    bubble.textContent = text
    shown = 3.2
  }
  const romp = new Romp(W, (): Ride => worn.ride, (what) => {
    if (what === 'up') {
      back = 0
      say(line('revenge'))
    } else if (what === 'thud') puff(romp.x, ground(), 14)
    else if (what === 'free') {
      puff(romp.x, ground() - 8, 16)
      say(line('free'))
    } else {
      puff(romp.x, ground(), 7)
      if (Math.random() < 0.3) say(line('trick'))
    }
  })

  const puff = (x: number, y: number, n: number) => {
    for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - 0.5) * 90, vy: -20 - Math.random() * 60, t: 0 })
  }
  /** Middle of the rider in the picture. */
  const body = () => ({ x: romp.x, y: ground() - 24 - (pose?.y ?? 0) * 28 - (romp.lying ? -14 : 0) })

  /** Under the snow, a tap on the heap is a scoop, as on the mountain. Anywhere else is still a throw. */
  const scoop = () => {
    romp.scoop()
    puff(romp.x + (Math.random() - 0.5) * 40, ground() - 10, 8)
  }
  /** When you last did something here. Frozen, the clearing only moves for a while after that. */
  let awake = -1e9
  $('yard').addEventListener('click', () => (awake = performance.now()))
  const thrower = $('yard-throw')
  let digs = false
  const toss = (x: number, y: number) => {
    // Far more than anyone can click: it only stops a machine.
    if (balls.length < 30) balls.push({ x0: W / 2 + (x - W / 2) * 0.4, y0: H + 6, x, y, t: 0 })
  }
  const land = (b: Ball) => {
    const at = body()
    puff(b.x, b.y, 9)
    if (Math.abs(b.x - at.x) < 17 && Math.abs(b.y - at.y) < 30) {
      const over = romp.hit()
      $('yard-count').textContent = `${++count} ${count === 1 ? 'hit' : 'hits'}`
      say(line(over ? 'fall' : 'hit'))
    } else {
      if (b.y > ground() - 12) marks.push({ x: b.x, y: b.y })
      if (marks.length > 14) marks.shift()
      if (Math.random() < 0.4) say(line('miss'))
    }
  }

  const disc = (x: number, y: number, r: number, colour: string) => {
    g.fillStyle = colour
    for (let j = -Math.floor(r); j <= r; j++) {
      const w = Math.round(Math.sqrt(Math.max(0, r * r - j * j)))
      if (w) g.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2, 1)
    }
  }

  const paint = () => {
    const floor = ground()
    g.clearRect(0, 0, W, H)
    g.imageSmoothingEnabled = false
    // In a dip between the peaks: the middle one on a phone, the one beside the words on anything wider.
    const left = Math.round((W - 480) / 2)
    disc(left + (W < 300 ? 226 : 335), Math.max(13, floor - 136), 10, '#fff4cf')
    if (scene.complete && scene.naturalWidth) g.drawImage(scene, left, floor - 158, 480, 150)
    g.fillStyle = SNOW
    g.fillRect(0, floor - 9, W, H)
    // The jump: one lit side, one in the shade, blue lips like on the mountain.
    const { x: jx, half } = romp.jump
    for (let i = 0; i < 12; i++) {
      const w = half - Math.round(i * 0.7)
      g.fillStyle = i > 9 ? LIP : RIM
      g.fillRect(Math.round(jx) - w, floor - 3 - i, w, 1)
      g.fillStyle = i > 9 ? LIP : DOT
      g.fillRect(Math.round(jx), floor - 3 - i, w, 1)
    }
    g.fillStyle = DOT
    for (const x of track) g.fillRect(x, floor + 1, 2, 1)
    for (const m of marks) {
      g.fillStyle = SHADE
      g.fillRect(Math.round(m.x) - 3, Math.round(m.y), 6, 2)
      g.fillStyle = RIM
      g.fillRect(Math.round(m.x) - 2, Math.round(m.y) - 1, 4, 1)
    }
    const high = pose.y * 28
    const wide = Math.max(8, 17 - high * 0.2)
    g.fillStyle = SHADE
    for (let j = -2; j <= 2; j++) {
      const w = Math.round(wide * Math.sqrt(1 - (j / 2.6) ** 2))
      g.fillRect(Math.round(romp.x) - w, floor + j, w * 2, 1)
    }
    if (view) {
      view.draw(clock, pose, 0, 6.8, 1.42)
      g.drawImage(sprite, Math.round(romp.x - view.foot.x), Math.round(floor - (BOX_H - view.foot.y)))
    }
    for (const b of balls) {
      const k = b.t / FLIGHT
      const [x, y] = [b.x0 + (b.x - b.x0) * k, b.y0 + (b.y - b.y0) * k - Math.sin(k * Math.PI) * 26]
      disc(x, y, 6 - k * 3, RIM)
      disc(x - 1, y - 1, 5 - k * 3, BALL)
    }
    g.fillStyle = BALL
    for (const b of bits) g.fillRect(Math.round(b.x), Math.round(b.y), 2, 2)
    if (back !== null) returned(back)
  }

  /** Out of their hand, bigger and bigger, onto the glass, and slowly down it. */
  const returned = (t: number) => {
    const to = { x: W / 2, y: H * 0.42 }
    const k = Math.min(1, t / 0.75)
    if (k < 1) {
      const at = body()
      const r = 2 + k * k * H * 0.2
      const [x, y] = [at.x + (to.x - at.x) * k, at.y + (to.y - at.y) * k - Math.sin(k * Math.PI) * 20]
      disc(x, y, r, RIM)
      return disc(x - r * 0.12, y - r * 0.12, r * 0.86, BALL)
    }
    const s = t - 0.75
    const r = H * 0.24 * Math.min(1, 0.6 + s * 5) * Math.max(0, 1 - Math.max(0, s - 1.6) / 1.2)
    const slide = s * s * 7
    for (const [x, y, size, run] of [[0, 0, 1, 1], [-0.95, -0.5, 0.42, 1.5], [0.9, -0.62, 0.36, 0.8], [1.05, 0.45, 0.44, 1.9], [-0.8, 0.72, 0.38, 2.2], [0.1, -1.15, 0.3, 0.6], [0.2, 1.1, 0.34, 2.6]])
      disc(to.x + x * H * 0.24, to.y + y * H * 0.24 + slide * run, r * size, BALL)
  }

  const step = (dt: number) => {
    clock += dt
    pose = romp.step(dt)
    if (romp.digging !== digs) {
      digs = romp.digging
      setLabel(thrower, digs ? 'Dig them out' : 'Throw a snowball')
    }
    if (!romp.flying && !romp.lying && Math.abs(romp.going) > 8 && Math.abs((track[track.length - 1] ?? -99) - romp.x) > 5) track.push(Math.round(romp.x))
    if (track.length > 40) track.shift()
    for (const b of balls) b.t += dt
    while (balls.length && balls[0].t >= FLIGHT) land(balls.shift()!)
    for (const b of bits) {
      b.t += dt
      b.vy += 220 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
    }
    while (bits.length && bits[0].t > 0.7) bits.shift()
    if (back !== null && (back += dt) > 3.6) back = null
    shown = Math.max(0, shown - dt)
    bubble.classList.toggle('on', shown > 0)
    // It hangs over the rider, but never off the page.
    const half = bubble.offsetWidth / 2 + 12
    const x = Math.max(half, Math.min(box.clientWidth - half, romp.x * S))
    bubble.style.transform = `translate(${Math.round(x)}px, ${Math.round((ground() - 74 - pose.y * 14) * S)}px) translate(-50%, -100%)`
  }

  canvas.addEventListener('click', (e) => {
    if (calm.matches) return
    const r = canvas.getBoundingClientRect()
    const [x, y] = [(e.clientX - r.left) / S, (e.clientY - r.top) / S]
    if (romp.digging && Math.abs(x - romp.x) < 36 && y > ground() - 40) scoop()
    else toss(x, y)
  })
  thrower.addEventListener('click', () => {
    if (romp.digging) return scoop()
    // Aims where they are about to be. Mostly.
    const at = body()
    toss(at.x + romp.going * FLIGHT + (Math.random() < 0.8 ? 0 : 34 * (Math.random() < 0.5 ? -1 : 1)), at.y)
  })
  $('yard-trick').addEventListener('click', () => {
    if (!romp.trick()) say(romp.digging ? 'Dig them out first.' : romp.lying ? 'Give them a second.' : 'One at a time.')
  })

  const still = () => {
    romp.rest = 9
    for (let i = 0; i < 90; i++) pose = romp.step(1 / 60)
    paint()
  }
  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = box
    if (!w || !h) return
    // Whole pixels, and never wider than the painted valley.
    S = Math.max(2, Math.ceil(w / 480))
    W = canvas.width = Math.ceil(w / S)
    H = canvas.height = Math.ceil(h / S)
    canvas.style.width = `${W * S}px`
    canvas.style.height = `${H * S}px`
    romp.size(W)
    track.length = marks.length = 0
    if (calm.matches) still()
    else {
      step(0)
      paint()
    }
  }).observe(box)
  scene.addEventListener('load', () => calm.matches && still())

  let running = false
  let frame = 0
  let last = 0
  const loop = (now: number) => {
    if (!running) return
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (!document.querySelector('dialog[open]') && (now - awake < 8000 || !document.body.classList.contains('frozen'))) {
      step(dt)
      paint()
    }
    frame = requestAnimationFrame(loop)
  }
  new IntersectionObserver((seen) => {
    // Scrolled past and back at once, there are two: only the last one is true.
    const e = seen[seen.length - 1]
    if (e.isIntersecting && !view) {
      view = new Preview(sprite, BOX_W, BOX_H, undefined, true)
      view.drift(RIM, DOT)
      view.wear(worn)
    }
    const go = e.isIntersecting && !calm.matches
    if (go && !running) {
      last = performance.now()
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(loop)
    }
    running = go
    if (e.isIntersecting && calm.matches) still()
  }).observe(box)

  return (next: Outfit) => {
    Object.assign(worn, next)
    view?.wear(next)
    if (view && calm.matches) still()
  }
}
