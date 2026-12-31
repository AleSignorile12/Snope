import { ColorManagement } from 'three'
import { line } from '../game/lines'
import { Drift } from '../game/drift'
import { Settling } from '../game/settling'
import { Picker } from '../game/takes'
import { PALETTES, type TimeId } from '../look/palettes'
import { boardOf, type Ride } from '../rider/board'
import { riderUniforms } from '../rider/paint'
import { NO_TRACK } from '../rider/pose'
import { actPose, Preview, type Act } from '../rider/preview'
import { burst, setLabel } from './buttons'
import { build, course, drifts, LAMPS, WIDE, type Stretch } from './park'
import { calm } from './steps'
import { saved } from './wardrobe'

/* The page for addresses that don't exist: the rider jumps off the fours and loops the zero. */
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const get = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const TRICKS: Record<Ride, Act[]> = {
  board: [{ flip: 1 }, { moves: ['method'], tweak: true }, { half: 2 }, { moves: ['indy'] }, { flip: -1 }, { half: -4 }],
  skis: [{ flip: 1 }, { moves: ['daffy'] }, { half: 2 }, { moves: ['spread'] }, { flip: -1 }, { half: -4 }],
}
/** When actPose leaves the snow, lands, and is done. */
const [UP, LAND, OVER] = [0.7, 2.5, 3.3]
/** Zero-heights a second, and how many times round before the zero wins. */
const PACE = 3.6, TOO_MANY = 7
/** Riding across the picture, as in the clearing. */
const ACROSS = -1.2

const light = document.documentElement.dataset.light as TimeId
const palette = PALETTES[light]
const { snow, light: glow, window: lamp, wood, spray, cap } = palette.surfaces
const SCENES: Record<TimeId, string> = {
  dawn: new URL('../../brand/scene-dawn.svg', import.meta.url).href,
  day: new URL('../../brand/scene-day.svg', import.meta.url).href,
  golden: new URL('../../brand/scene-golden.svg', import.meta.url).href,
  dusk: new URL('../../brand/scene-dusk.svg', import.meta.url).href,
  night: new URL('../../brand/scene-night.svg', import.meta.url).href,
}
const scene = new Image()
scene.src = SCENES[light]

const canvas = $<HTMLCanvasElement>('park')
const g = canvas.getContext('2d')!
const sprite = document.createElement('canvas')
const back = document.createElement('canvas')
const { ride } = saved()
// The stage does this for the game. Here there is none.
ColorManagement.enabled = false
riderUniforms.uLight.value.set(-0.5, 0.7, 0.5).normalize()
riderUniforms.uLightTint.value.set(palette.riderLight)
riderUniforms.uShadeTint.value.set(palette.riderShade)
riderUniforms.uGain.value = palette.riderGain
let view: Preview | null = null
try {
  view = new Preview(sprite, 100, 100, undefined, true)
  view.drift(cap[1], cap[0])
  const board = get('snope-board')
  view.wear({ ...saved(), ride, board: boardOf(board) })
} catch { /* No WebGL: the park is still there, just closed. */ }

let [W, H, S, unit, floor, left, top] = [200, 200, 2, 30, 150, 0, 60]
let number: HTMLCanvasElement
let way: Stretch[] = []
let [leg, k, speed, clock, gone] = [0, 0, 1, 0, 0]
/** Times round the zero: done on this visit to it, and asked for. */
let [laps, want, best, trick] = [0, 1, 1, 0]
let act: Act | null = null
let landed = 9
/** Dizzy: under the snow until someone digs, as on the mountain. */
const drift = new Drift()
let [press, digs] = [false, false]
let lit = 0
const bits: { x: number; y: number; vx: number; vy: number; t: number }[] = []
const settling = new Settling()
const picker = new Picker()

const say = (text: string) => { $('says').textContent = text }
const px = (x: number) => left + x * unit
const py = (y: number) => floor - y * unit
const puff = (x: number, y: number, n: number) => {
  for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - 0.7) * 80, vy: -15 - Math.random() * 50, t: 0 })
}

function next() {
  const { part } = way[leg]
  if (part === 'loop') {
    laps++
    if (laps >= TOO_MANY) {
      drift.fall()
      say(`${laps} times round. ${line('dizzy')}`)
    } else if (laps < want) return void (k = 0)
    else if (laps > 1) say(`${laps} times round. ${laps > best ? line('loop') : `Best so far is ${best}.`}`)
    best = Math.max(best, laps)
    laps = 0
    want = 1
  }
  if (part === 'air') {
    landed = 0
    const { x, y } = way[leg].at(1)
    settling.touch(7)
    puff(px(x), py(y), 9)
  }
  leg = (leg + 1) % way.length
  k = 0
  if (!leg) lit = 0
  if (way[leg].part === 'air') {
    const list = TRICKS[ride]
    act = list[trick++ % list.length]
  }
}

function step(dt: number) {
  clock += dt
  landed += dt
  const { part, long, at } = way[leg]
  const here = at(k)
  if (drift.down > 0) {
    speed = 0
    if (drift.step(dt, press)) {
      puff(px(here.x), py(here.y) - 6, 16)
      say(line('free'))
    }
  } else {
    const go = 1 + Math.min(want - 1, 6) * 0.13
    speed += (go - speed) * (1 - Math.exp(-2.5 * dt))
    // Slower uphill and over the top.
    const pull = part === 'air' ? 0.85 : 1 - here.y * 0.14
    k += (speed * PACE * pull * dt) / long
    gone += speed * dt * 8
    if (part === 'loop') {
      lit = Math.max(lit, laps ? 1 : k)
      if (Math.random() < 0.5) puff(px(here.x), py(here.y), 1)
    }
    if (k >= 1) next()
  }
  press = false
  if (drift.digging !== digs) {
    digs = drift.digging
    setLabel($('push'), digs ? 'Dig' : 'Push')
  }
  for (const b of bits) { b.t += dt; b.vy += 200 * dt; b.x += b.vx * dt; b.y += b.vy * dt }
  while (bits.length && bits[0].t > 0.6) bits.shift()
  settling.step(dt, { air: way[leg].part === 'air', down: drift.down, resting: false })
}

const disc = (x: number, y: number, r: number, colour: string) => {
  g.fillStyle = colour
  for (let j = -r; j <= r; j++) {
    const w = Math.round(Math.sqrt(r * r - j * j))
    g.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2, 1)
  }
}

function rider() {
  if (!view) return
  const { part, at } = way[leg]
  const { x, y, tilt } = at(k)
  const flying = part === 'air'
  const slow = settling.pose
  const base = actPose(act ?? {}, flying ? UP + k * (LAND - UP) : Math.min(OVER, LAND + landed))
  const pose = {
    ...base, ...slow, ...drift.pose, x: gone, y: 0, air: flying, speed: speed * 9, heading: ACROSS, trailX: () => NO_TRACK,
    crouch: part === 'ramp' ? 0.7 : part === 'loop' ? 0.45 : base.crouch,
    land: Math.max(base.land ?? 0, slow.land ?? 0), take: picker.take,
  }
  picker.step(pose)
  view.draw(clock, pose, 0, 6.8, 0.85, tilt)
  if (part === 'flat' || flying) {
    const wide = Math.max(4, unit * (0.34 - y * 0.08))
    g.fillStyle = snow[0]
    for (let j = -1; j <= 1; j++) g.fillRect(Math.round(px(x) - wide + Math.abs(j) * 2), floor + j, Math.round((wide - Math.abs(j) * 2) * 2), 1)
  }
  g.drawImage(sprite, Math.round(px(x) - view.foot.x), Math.round(py(y) - (sprite.height - view.foot.y)))
}

/** Sky, valley and snow, drawn once: the valley is a big vector picture, too slow to draw every frame. */
function backdrop() {
  back.width = W
  back.height = H
  const g = back.getContext('2d')!
  g.imageSmoothingEnabled = false
  if (palette.stars) {
    g.fillStyle = palette.surfaces.sky[2]
    for (let i = 0; i < 40; i++) {
      const [x, y] = [(i * 97 + 31) % W, (i * 53 + 11) % Math.max(20, floor - 90)]
      // None behind the words.
      if (y > top || x > W * 0.55) g.fillRect(x, y, 1, 1)
    }
  }
  disc(W * 0.82, W > 300 ? Math.max(24, floor - unit * 4) : top + 22, 11, glow[1])
  const wide = Math.max(480, W)
  const high = Math.round((wide * 150) / 480)
  // Moved along so the lift tower stands behind the last four, not in the zero. The valley repeats.
  const along = Math.round((W - wide) / 2 + (px(6.35) - W / 2) - wide * 0.074)
  if (scene.complete && scene.naturalWidth) for (const x of [along - wide, along, along + wide]) g.drawImage(scene, x, floor - high - 6, wide, high)
  g.fillStyle = snow[1]
  g.fillRect(0, floor - 8, W, H)
  g.fillStyle = snow[2]
  for (let i = 0; i < W / 26; i++) g.fillRect((i * 61 + 9) % W, floor + 8 + ((i * 37) % Math.max(9, H - floor - 9)), 4, 1)
}

function paint() {
  g.clearRect(0, 0, W, H)
  g.drawImage(back, 0, 0)
  g.drawImage(number, left, floor - number.height)
  const r = Math.max(1, Math.round(unit * 0.045))
  for (const l of LAMPS) {
    g.fillStyle = l.k <= lit ? lamp[1] : wood[0]
    g.fillRect(Math.round(px(l.x)) - r, Math.round(py(l.y)) - r, r * 2 + 1, r * 2 + 1)
  }
  // Drifts: the same snow as the ground, with a bright crest where you ride.
  for (const d of drifts()) {
    g.fillStyle = snow[1]
    g.beginPath()
    d.forEach((p) => g.lineTo(Math.round(px(p.x)), Math.round(py(p.y))))
    g.fill()
    g.fillStyle = cap[1]
    for (let i = 1; i < d.length - 2; i++) {
      const [a, b] = [Math.round(px(d[i].x)), Math.round(px(d[i + 1].x))]
      g.fillRect(a, Math.round(py(d[i].y)), Math.max(1, b - a), 2 + Math.round(i / 8))
    }
  }
  rider()
  g.fillStyle = spray[1]
  for (const b of bits) g.fillRect(Math.round(b.x), Math.round(b.y), 2, 2)
}

/** Without motion: upside down in the zero, for good. */
function still() {
  leg = way.findIndex((s) => s.part === 'loop')
  k = 0.42
  lit = 1
  for (let i = 0; i < 40; i++) { clock += 1 / 60; settling.step(1 / 60, { air: false, down: 0, resting: false }) }
  paint()
}

function size() {
  const { clientWidth: w, clientHeight: h } = document.body
  S = Math.max(2, Math.ceil(w / 480))
  W = canvas.width = Math.ceil(w / S)
  H = canvas.height = Math.ceil(h / S)
  canvas.style.width = `${W * S}px`
  canvas.style.height = `${H * S}px`
  top = Math.ceil($('top').getBoundingClientRect().bottom / S)
  const low = Math.floor($('foot').getBoundingClientRect().top / S) - 6
  // Room for the number, the rider on top of it, and a jump.
  unit = Math.max(16, Math.min(W / (WIDE + 0.35), (low - top) / 3.75))
  floor = Math.round(low - Math.max(0, low - top - unit * 3.75) * 0.3)
  left = Math.round((W - WIDE * unit) / 2)
  number = build(palette, unit)
  way = course(-left / unit - 0.8, (W - left) / unit + 0.8)
  const box = Math.round(unit * 2.9)
  view?.size(box, box)
  backdrop()
  if (calm.matches) still()
  else paint()
}

const push = () => {
  if (calm.matches) return
  if (drift.digging) {
    press = true
    const { x, y } = way[leg].at(k)
    return puff(px(x) + (Math.random() - 0.5) * unit, py(y) - 6, 8)
  }
  if (drift.down > 0) return
  want = Math.min(TOO_MANY, want + 1)
  const { x, y } = way[leg].at(k)
  puff(px(x), py(y), 6)
  if (want === TOO_MANY) say('That’s a lot of times round.')
}
canvas.addEventListener('click', push)
$('push').addEventListener('click', (e) => {
  push()
  if (e.detail) burst(e.clientX, e.clientY)
})
document.querySelectorAll<HTMLElement>('.go, .quiet').forEach((b) => setLabel(b))
scene.addEventListener('load', () => { backdrop(); paint() })
new ResizeObserver(size).observe(document.body)
document.fonts.ready.then(size)
size()

// For checking: ?at=3.2 stops the picture that many seconds in, &push=4 with pushes given at the start.
const asked = new URLSearchParams(location.search)
const at = Number(asked.get('at'))
for (let i = Number(asked.get('push')); i > 0; i--) push()

let last = performance.now()
const loop = (now: number) => {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  if (!calm.matches) {
    step(dt)
    paint()
  }
  requestAnimationFrame(loop)
}
if (at > 0 && !calm.matches) for (let t = 0; t < at; t += 1 / 60) { step(1 / 60); paint() }
else requestAnimationFrame(loop)
