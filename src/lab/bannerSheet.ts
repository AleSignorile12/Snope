import * as THREE from 'three'
import logo from '../../brand/wordmark-snow.svg?raw'
import { NO_TRACK, type Pose } from '../rider/pose'
import { Rider } from '../rider/rider'

/** Size in game pixels. brand/media.py doubles it. */
const [W, H] = [640, 220]
/** One pixel of the logo, and where the logo starts. */
const [L, OX, OY] = [8, 78, 50]
const FPS = 20
const FRAMES = 144
const RED = '#e0483e'
const part = (v: number) => Math.max(0, Math.min(1, v))
const smooth = (k: number) => k * k * (3 - 2 * k)

/** Where the rider touches the letters: first and last pixel of each top, and its row. Then the snow past the last gate. */
const TOPS = [[1.2, 6, 0], [10, 14, 1], [19.4, 23, 2], [28, 32, 3], [37.4, 41.6, 4], [56, 90, 18.6]]
const SPEED = 106
/** One leg of the way down: in the air over a gap, or sliding over a letter. */
interface Leg { from: number; to: number; x0: number; x1: number; y0: number; y1: number; up: number; letter: number }
const LEGS: Leg[] = []
{
  let [t, x, y] = [0.25, -30, OY - 14]
  TOPS.forEach(([a, b, row], letter) => {
    const [x0, x1, top] = [OX + a * L, OX + b * L, OY + row * L]
    const last = letter === TOPS.length - 1
    const long = last ? 1.12 : (x0 - x) / SPEED
    LEGS.push({ from: t, to: t + long, x0: x, x1: x0, y0: y, y1: top, up: last ? 92 : [4, 7, 13, 15, 15][letter], letter: -1 })
    t += long
    const ride = (x1 - x0) / SPEED
    LEGS.push({ from: t, to: t + ride, x0, x1, y0: top, y1: top, up: 0, letter })
    ;[t, x, y] = [t + ride, x1, top]
  })
}
const FLIP = LEGS[LEGS.length - 2]

function at(t: number) {
  const n = LEGS.findIndex((l) => t < l.to)
  const leg = LEGS[n < 0 ? LEGS.length - 1 : n]
  const k = part((t - leg.from) / (leg.to - leg.from))
  const y = leg.y0 + (leg.y1 - leg.y0) * (leg.up > 20 ? k * k : k) - leg.up * 4 * k * (1 - k) * (leg.up > 20 ? 0.62 : 1)
  return { leg, k, x: leg.x0 + (leg.x1 - leg.x0) * k, y, on: leg.letter >= 0 && t >= LEGS[0].from }
}

/** How far a letter sinks after a landing, in game pixels. */
function dip(letter: number, t: number) {
  const leg = LEGS.find((l) => l.letter === letter)
  const s = leg ? t - leg.from : -1
  return s < 0 || s > 0.5 ? 0 : Math.round(4 * Math.exp(-s * 6) * Math.cos(s * 14))
}

function pose(t: number): Pose {
  const { leg, k, on } = at(t)
  const since = on ? t - leg.from : 9
  const big = leg === FLIP
  return {
    x: 0, y: 0, z: 0, speed: 12, heading: 0, pitch: on ? -0.06 : 0, carve: 0, brake: 0, sit: 0, spin: 0, air: !on,
    lift: on ? 0 : part(k * 6) * part((1 - k) * 6),
    crouch: on ? 0.25 + 0.4 * smooth(k) : 0.2,
    land: on ? part(since / 0.05) * part(1 - (since - 0.05) / 0.3) : 0,
    flip: big ? smooth(part((k - 0.06) / 0.84)) * Math.PI * 2 : 0,
    curl: big ? part((k - 0.05) / 0.14) * part((0.86 - k) / 0.14) : 0,
    grab: 0, trailX: () => NO_TRACK,
  }
}

/** The real rider from the side, on nothing, with the dark outline. Drawn from the left and mirrored: that shows the back. */
function sprites() {
  const S = 96
  const renderer = new THREE.WebGLRenderer({ antialias: false })
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace
  const target = new THREE.WebGLRenderTarget(S, S, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  renderer.setRenderTarget(target)
  renderer.setClearColor(0, 0)
  const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 40)
  camera.layers.enable(1)
  const far = 10.4
  camera.position.set(Math.sin(-1.2) * far, 1 + far * 0.1, Math.cos(-1.2) * far)
  camera.lookAt(0, 1, 0)
  camera.updateMatrixWorld()
  const rider = new Rider()
  const scene = new THREE.Scene().add(rider.root)
  const foot = new THREE.Vector3().project(camera)
  const flat = document.createElement('canvas')
  flat.width = flat.height = S
  const g = flat.getContext('2d', { willReadFrequently: true })!
  return {
    flat, x: S - ((foot.x + 1) / 2) * S, y: ((1 - foot.y) / 2) * S,
    draw(t: number) {
      rider.update(t, pose(t))
      renderer.clear()
      renderer.render(scene, camera)
      const raw = new Uint8Array(S * S * 4)
      renderer.readRenderTargetPixels(target, 0, 0, S, S, raw)
      const d = g.createImageData(S, S)
      // Upside down as WebGL has it, and mirrored. See-through is only where nothing was drawn at all.
      const from = (x: number, y: number) => ((S - 1 - y) * S + S - 1 - x) * 4
      const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < S && y < S && raw[from(x, y) + 3] > 0
      for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
          const i = from(x, y)
          if (solid(x, y)) d.data.set([raw[i], raw[i + 1], raw[i + 2], 255], (y * S + x) * 4)
          else if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) d.data.set([28, 21, 51, 255], (y * S + x) * 4)
        }
      g.putImageData(d, 0, 0)
    },
  }
}

/** A quiet night behind the logo: flat sky, far peaks with one lit side, snow, and a moon where the flip happens. */
function night() {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  const fill = (hex: string, x: number, y: number, w: number, h: number) => { g.fillStyle = hex; g.fillRect(x, y, w, h) }
  fill('#0f1638', 0, 0, W, H)
  fill('#131c45', 0, 74, W, H)
  fill('#172252', 0, 122, W, H)
  for (let y = -30; y < 30; y += 4) { const w = Math.round(Math.sqrt(860 - (y + 2) ** 2) / 4) * 4; fill('#dbe6fa', 484 - w, 58 + y, w * 2, 4) }
  for (const [x, y, w, h] of [[470, 44, 8, 8], [490, 66, 12, 8], [474, 72, 4, 4]]) fill('#b9cbec', x, y, w, h)
  const peak = (x: number, top: number, wide: number, lit: string, shade: string) => {
    for (let y = top; y < H; y += 4) {
      const k = (y - top) / 4 + 1
      const half = Math.round((k * wide) / 4) * 4
      const ridge = x + (Math.round(k / 3) % 2) * 4
      fill(lit, x - half, y, ridge - x + half, 4)
      fill(shade, ridge, y, x + half - ridge, 4)
    }
  }
  for (const [x, top, wide] of [[40, 118, 6], [168, 134, 7], [300, 122, 6], [428, 138, 7], [560, 120, 6], [650, 132, 7]]) peak(x, top, wide, '#22316b', '#1b2859')
  for (let x = 0; x < W; x += 4) {
    const y = Math.round((168 + x * 0.045 + Math.sin(x / 90) * 5) / 4) * 4
    fill('#33498a', x, y, 4, H)
    fill('#2b3e79', x, y + 28 + Math.round(Math.sin(x / 60) * 2) * 4, 4, H)
  }
  return c
}

/** /lab?sheet=banner: the README's moving banner, frame by frame. The rider hops down the logo and flips over its last gate.
    Then run python3 brand/media.py banner. */
export async function bannerSheet(app: HTMLElement) {
  const sky = night()
  const cells = [...logo.matchAll(/<path fill="([^"]+)" d="([^"]+)"/g)].flatMap(([, fill, d]) => [...d.matchAll(/M(\d+) (\d+)h1/g)].map(([, x, y]) => ({ x: +x, y: +y, fill })))
  /** Which letter a pixel belongs to. The p keeps its tail still, so it never dips. */
  const letter = (x: number, y: number) => { const n = Math.floor(x / 9); return n < 5 && n !== 3 && y >= n && y < n + 7 ? n : -1 }
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  canvas.style.width = '100%'
  canvas.style.imageRendering = 'pixelated'
  const g = canvas.getContext('2d')!
  app.append(canvas)
  const man = sprites()
  // Let the scarf settle before the first frame.
  for (let i = 0; i < 90; i++) man.draw(-1.5 + i / 60)

  const picks = new URLSearchParams(location.search).get('frames')
  const strip = document.createElement('canvas')
  const few = picks ? picks.split(',').map(Number) : []
  strip.width = W * 2
  strip.height = H * Math.ceil(few.length / 2)
  const puffs = LEGS.filter((l) => l.letter >= 0).map((l) => ({ t: l.from, x: l.x0, y: l.y0, n: l.letter === 5 ? 22 : 8 }))
  const rnd = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v) }

  for (let f = 0; f < FRAMES; f++) {
    const t = f / FPS
    g.imageSmoothingEnabled = false
    g.drawImage(sky, 0, 0)
    // Snow falls a whole number of screens per loop, so the end meets the start.
    for (let i = 0; i < 34; i++) {
      const p = f / FRAMES
      const deep = i % 3 === 0
      g.fillStyle = deep ? '#a9c3ea' : '#5f7cb5'
      const y = (rnd(i) * H + p * H * (deep ? 2 : 1)) % H
      const x = (rnd(i + 50) * W + Math.sin((p + rnd(i + 90)) * Math.PI * 2) * 10 + W) % W
      g.fillRect(Math.round(x), Math.round(y), deep ? 2 : 1, deep ? 2 : 1)
    }
    const { x, y, on, leg } = at(t)
    const over = t > FLIP.from + 0.25 && t < FLIP.to + 0.5
    const drawCell = (c: { x: number; y: number; fill: string }) => {
      g.fillStyle = c.fill
      const n = letter(c.x, c.y)
      // The last flag flaps as the rider goes over it.
      const flap = over && c.fill === RED && c.x > 40 ? Math.round(Math.sin(t * 22 + c.x) * 2) : 0
      g.fillRect(OX + c.x * L, OY + c.y * L + (n < 0 ? 0 : dip(n, t)) + flap, L, L)
    }
    cells.forEach(drawCell)
    // The rider's own track goes on where the logo's ends.
    const end = TOPS[5][0] * L + OX
    if (on && leg.letter === 5) {
      g.fillStyle = '#fff3dd'
      for (let d = end + 16; d < x - 14; d += 12) g.fillRect(Math.round(d), Math.round(y) - 1, 4, 4)
    }
    man.draw(t)
    g.drawImage(man.flat, Math.round(x - man.x), Math.round(y - man.y + (on ? dip(leg.letter, t) : 0)) + 1)
    g.fillStyle = '#ffffff'
    puffs.forEach((p, i) => {
      const s = t - p.t
      if (s < 0 || s > 0.5) return
      for (let j = 0; j < p.n; j++) {
        const [a, b] = [rnd(i * 40 + j), rnd(i * 40 + j + 20)]
        const size = s < 0.28 ? 3 : 2
        g.fillRect(Math.round(p.x + (a - 0.45) * 70 * s + 60 * s), Math.round(p.y - b * 90 * s + 220 * s * s), size, size)
      }
    })
    if (few.includes(f)) strip.getContext('2d')!.drawImage(canvas, (few.indexOf(f) % 2) * W, Math.floor(few.indexOf(f) / 2) * H)
    if (!picks) await fetch(`/__sheet?name=clip-banner-${String(f).padStart(3, '0')}`, { method: 'POST', body: await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!))) })
  }
  if (picks) await fetch('/__sheet?name=banner', { method: 'POST', body: await new Promise<Blob>((r) => strip.toBlob((b) => r(b!))) })
  document.title = 'done'
}
