import type { Palette } from '../look/palettes'

/* The number 404 as a snow park. Everything is measured in half the height of the zero's hole, up is plus,
   and x starts at the left tip of the first four. The number stands a little sunk in, so the zero's floor is the snow. */
const THICK = 0.3
const HOLE = 0.85
const ZERO = 3.35
const FOURS = [0, 4.95]
const [TIP, TOP, STEM] = [0.75, 2 + THICK, 1.25]
export const WIDE = FOURS[1] + 1.75
/** Snow piled up against each four, so you can ride onto it. */
const DRIFT = 1.05
const PEAK = 0.45

export interface Spot { x: number; y: number; /** Uphill to the right is plus, and it keeps counting past a full turn. */ tilt: number }
export type Part = 'flat' | 'ramp' | 'air' | 'loop'
export interface Stretch { part: Part; long: number; at(k: number): Spot }

/** Walks a curve once and remembers it, so it can be ridden at an even speed. */
function stretch(part: Part, curve: (k: number) => [number, number], n = 60): Stretch {
  const pts = Array.from({ length: n + 1 }, (_, i) => curve(i / n))
  const far = [0]
  const tilts: number[] = []
  for (let i = 1; i <= n; i++) {
    const [dx, dy] = [pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]]
    far.push(far[i - 1] + Math.hypot(dx, dy))
    let a = Math.atan2(dy, dx)
    while (i > 1 && a < tilts[i - 2] - Math.PI) a += Math.PI * 2
    tilts.push(a)
  }
  const long = far[n]
  return {
    part, long,
    at(k) {
      if (part === 'air') {
        // Leaves at the angle of the ramp, levels out for the landing.
        const [x, y] = curve(k)
        return { x, y, tilt: Math.max(0, tilts[0]) * (1 - k) ** 2 }
      }
      const s = Math.max(0, Math.min(1, k)) * long
      let i = 1
      while (i < n && far[i] < s) i++
      const f = (s - far[i - 1]) / (far[i] - far[i - 1])
      const [a, b] = [pts[i - 1], pts[i]]
      return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, tilt: tilts[i - 1] }
    },
  }
}

const flat = (from: number, to: number) => stretch('flat', (k) => [from + (to - from) * k, 0], 4)
/** Height of the drift, from its foot (0) to the tip of the four (1). */
const pile = (k: number): [number, number] => [-DRIFT * (1 - k) ** 2 - 2 * k * (1 - k) * 0.6, TIP * k * k]
const ramp = (x: number) => stretch('ramp', (k) => {
  if (k < 0.45) { const [px, py] = pile(k / 0.45); return [x + px, py] }
  const u = (k - 0.45) / 0.55
  return [x + STEM * u, TIP + (TOP - TIP) * u]
})
const air = (from: number, to: number) => {
  const g = (Math.sqrt(PEAK) + Math.sqrt(PEAK + TOP)) ** 2
  const up = 2 * Math.sqrt(PEAK * g)
  return stretch('air', (k) => [from + (to - from) * k, TOP + up * k - g * k * k])
}

/** The whole way, from one side of the picture to the other. */
export const course = (left: number, right: number): Stretch[] => [
  flat(Math.min(left, -DRIFT - 0.5), -DRIFT), ramp(0), air(STEM, ZERO - 0.4), flat(ZERO - 0.4, ZERO),
  stretch('loop', (k) => [ZERO + HOLE * Math.sin(k * Math.PI * 2), 1 - Math.cos(k * Math.PI * 2)], 90),
  flat(ZERO, FOURS[1] - DRIFT), ramp(FOURS[1]), air(FOURS[1] + STEM, WIDE + 1.6), flat(WIDE + 1.6, Math.max(right, WIDE + 2)),
]

const four = (x: number, y: number) => {
  if (y < 0 || y > TOP || x < 0) return false
  if (x >= STEM && x <= STEM + THICK) return true
  if (y <= TIP && y >= TIP - THICK && x <= STEM + THICK + 0.2) return true
  const lip = TIP + ((TOP - TIP) * x) / STEM
  return x <= STEM && y <= lip && y >= Math.max(TIP - THICK, lip - THICK * 1.6)
}
const inside = (x: number, y: number) => {
  if (y < 0) return false
  const [dx, dy] = [x - ZERO, y - 1]
  const ring = Math.hypot(dx / (HOLE + THICK), dy / (1 + THICK)) <= 1 && Math.hypot(dx / HOLE, dy) >= 1
  return ring || FOURS.some((f) => four(x - f, y))
}

/** The number in planks with snow on top, drawn once. Its bottom left pixel is the tip of the first four, on the snow. */
export function build({ surfaces: { wood, cap } }: Palette, unit: number) {
  const deep = Math.max(3, Math.round(unit * 0.16))
  const canvas = document.createElement('canvas')
  const w = (canvas.width = Math.ceil(WIDE * unit) + deep + 2)
  const h = (canvas.height = Math.ceil(TOP * unit) + deep + 4)
  const g = canvas.getContext('2d')!
  const face = (x: number, y: number) => inside((x + 0.5) / unit, (h - y - 0.5) / unit)
  // 0 nothing, 1 the front, 2 the side that goes back into the picture.
  const kind = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (face(x, y)) kind[y * w + x] = 1
    else for (let k = 1; k <= deep; k++) if (face(x - k, y + Math.round(k / 2))) { kind[y * w + x] = 2; break }
  }
  const at = (x: number, y: number) => (x < 0 || x >= w || y < 0 || y >= h ? 0 : kind[y * w + x])
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = at(x, y)
    let colour = ''
    if (k) colour = k === 2 || (y % 7 === 3 && (x + y * 5) % 23 > 2) ? wood[0] : wood[1]
    // Snow lies where it wouldn't slide off.
    const open = !at(x, y - 3)
    if (k && open) colour = cap[0]
    else if (!k && (at(x, y + 1) || at(x, y + 2)) && at(x - 2, y + 4) && at(x + 2, y + 4)) colour = cap[1]
    if (colour) { g.fillStyle = colour; g.fillRect(x, y, 1, 1) }
  }
  return canvas
}

/** Outline of both drifts, bottom left corner first. */
export const drifts = () => FOURS.map((f) => [...Array.from({ length: 25 }, (_, i) => { const [x, y] = pile(i / 24); return { x: f + x, y } }), { x: f + 0.5, y: 0 }])

/** Lamps around the zero, in the order you pass them; how far round each one is, 0 to 1. */
export const LAMPS = Array.from({ length: 16 }, (_, i) => {
  const k = (i + 0.5) / 16
  const [r, a] = [THICK / 2, k * Math.PI * 2]
  return { k, x: ZERO + (HOLE + r) * Math.sin(a), y: 1 - (1 + r) * Math.cos(a) }
}).filter((l) => l.y > 0.06)
