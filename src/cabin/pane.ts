import { Color } from 'three'
import { KINDS, RAMP, type Kind, type TimeId } from '../look/palettes'
import { paletteFor, type PlaceId } from '../look/places'
import { buildMountains } from '../world/mountains'

/** Counted from the bottom of the picture: the eye's own height, and where the snow outside begins. */
const [LEVEL, SNOW] = [9, 5]
/** Which way the window looks (radians, plus is right) and how much it brings closer: the part of each skyline you know the place by. */
const VIEWS: Record<PlaceId, { at: number; zoom: number; wind: number }> = {
  alps: { at: -0.4, zoom: 78, wind: 1 },
  japan: { at: 0.24, zoom: 92, wind: 0 },
  patagonia: { at: 0.09, zoom: 92, wind: 3 },
  norway: { at: 0.05, zoom: 50, wind: -1 },
}
const KIND = Object.fromEntries(Object.entries(RAMP).map(([k, i]) => [i, k])) as Record<number, Kind>
const { floor, min, max, round, hypot } = Math
const part = (v: number) => max(0, min(1, v))
const smooth = (a: number, b: number, v: number) => { const k = part((v - a) / (b - a)); return k * k * (3 - 2 * k) }
const hash = (x: number, y: number) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - floor(n) }
const blend = (a: string, b: string, k: number) => `#${new Color().setStyle(a, '').lerp(new Color().setStyle(b, ''), k).getHexString('')}`

type Box = (c: string, x: number, y: number, w?: number, h?: number) => void
type Pair = [shade: string, lit: string, dot: string]
/** What stands in the snow in front of the window. */
const NEAR: Record<PlaceId, (box: Box, s: Record<Kind, Pair>, wide: number) => void> = {
  alps: (box, s, wide) => { for (const [x, y] of [[4, 17], [wide - 6, 18], [wide - 11, 21]]) spruce(box, s.foliage, x, y) },
  japan: (box, s, wide) => {
    // A red gate, and a birch with no leaves.
    box(s.accent[1], 5, 18, 11, 1); box(s.accent[0], 7, 20, 7, 1); box(s.accent[1], 7, 19, 1, 9); box(s.accent[0], 13, 19, 1, 9)
    const x = wide - 6; box(s.bark[1], x, 16, 1, 12); box(s.bark[0], x + 1, 18, 2); box(s.bark[0], x - 2, 20, 2); box(s.bark[0], x + 1, 15, 1, 2)
  },
  patagonia: (box, s, wide) => {
    for (const [x, y] of [[5, 21], [wide - 8, 20]]) { box(s.bark[0], x, y + 2, 1, 6); box(s.foliage[1], x - 1, y, 6, 1); box(s.foliage[1], x, y + 1, 5, 1); box(s.foliage[0], x + 1, y + 2, 3, 1) }
  },
  norway: (box, s, wide) => {
    box(s.wood[1], 5, 23, 6, 5); box(s.wood[0], 11, 23, 3, 5); box(s.snow[1], 4, 21, 9, 1); box(s.snow[1], 3, 22, 12, 1); box(s.window[1], 7, 24, 2, 2)
    spruce(box, s.foliage, wide - 5, 18)
  },
}
function spruce(box: Box, c: Pair, x: number, y: number) {
  for (let i = 0; i < 10; i++) { const r = (i % 5) + (i > 4 ? 1 : 0); box(c[1], x - r, y + i, r + 1); box(c[0], x + 1, y + i, r) }
}

/** The mountain the player is on, seen through a window: the same peaks, light and colours as in the ride, drawn once for each. */
export class Pane {
  readonly canvas = document.createElement('canvas')
  private still = document.createElement('canvas')
  private now = ''
  private wind = 0
  private snowing = false
  private flake = -1
  private shows: [PlaceId, TimeId] = ['alps', 'day']

  /** In game pixels. Whether that is new. */
  size(w: number, h: number) {
    if (this.canvas.width === w && this.canvas.height === h) return false
    for (const c of [this.canvas, this.still]) { c.width = w; c.height = h }
    this.flake = -1
    this.draw(...this.shows)
    return true
  }

  look(place: PlaceId, time: TimeId, snowing: boolean) {
    const now = `${place} ${time} ${snowing}`
    if (now === this.now) return
    Object.assign(this, { now, snowing, wind: VIEWS[place].wind, flake: -1, shows: [place, time] })
    this.draw(place, time)
  }

  /** Whether there is a new picture. */
  step(t: number) {
    const n = this.snowing ? floor(t * 7) : 0
    if (n === this.flake) return false
    this.flake = n
    const { width: w, height: h } = this.canvas
    const g = this.canvas.getContext('2d')!
    g.drawImage(this.still, 0, 0)
    if (!this.snowing) return true
    g.fillStyle = '#ffffff'
    for (let i = 0; i < 26; i++) g.fillRect((((i * 17 + floor((n * this.wind) / 2)) % w) + w) % w, (i * 11 + n) % h, 1, 1)
    return true
  }

  private draw(place: PlaceId, time: TimeId) {
    const g = this.still.getContext('2d')!
    const { surfaces: s, haze, light, disc, discSize, stars } = paletteFor(place, time, this.snowing)
    const { width: wide, height: high } = this.still
    const { at } = VIEWS[place]
    const zoom = VIEWS[place].zoom * min(wide / 38, high / 34)
    const [level, snow] = [high - LEVEL, high - SNOW]
    const box: Box = (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
    const [sin, cos] = [Math.sin(at), Math.cos(at)]
    // The sky goes down to the horizon in a few flat steps, with the sun or moon where it is in the ride.
    const size = hypot(...disc)
    for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) {
      const [u, v] = [(x + 0.5 - wide / 2) / zoom, (level - y - 0.5) / zoom]
      const far = hypot(u, v, 1)
      const near = (((cos * u + sin) * disc[0] + v * disc[1] + (sin * u - cos) * disc[2]) / size) / far
      box(near > discSize ? s.light[1] : blend(s.sky[0], s.sky[1], 1 - floor(smooth(0, 0.42, v / far) * 4 + 0.5) / 4), x, y)
    }
    if (stars && !this.snowing) for (const [x, y] of [[4, 3], [13, 6], [22, 2], [35, 4], [29, 7]]) box(s.sky[2], x, y)

    // The peaks themselves, pixel by pixel, whatever is nearest.
    const mesh = buildMountains(place)
    const [pos, nor, ramp] = ['position', 'normal', 'ramp'].map((k) => mesh.getAttribute(k).array)
    const deep = new Float32Array(wide * high).fill(Infinity)
    const sun = hypot(light[0], 0.25)
    for (let i = 0; i < ramp.length; i += 3) {
      const p = [0, 1, 2].map((k) => {
        const [x, y, z] = [pos[(i + k) * 3], pos[(i + k) * 3 + 1], pos[(i + k) * 3 + 2]]
        const away = sin * x - cos * z
        return { x: wide / 2 + ((cos * x + sin * z) / away) * zoom, y: level - (y / away) * zoom, away, up: y }
      })
      if (p.some((q) => q.away < 50)) continue
      const [a, b, c] = p
      const area = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
      if (!area) continue
      const [nx, nz] = [nor[i * 3], nor[i * 3 + 2]]
      const lit = (nx * light[0] + 0.0625) / (hypot(nx, 0.25, nz * 0.2) * sun) >= 0.3 ? 1 : 0
      const [ice, hill] = [ramp[i] === RAMP.accent, ramp[i] === RAMP.ridge]
      for (let y = max(0, floor(min(a.y, b.y, c.y))); y < min(snow, max(a.y, b.y, c.y)); y++) for (let x = max(0, floor(min(a.x, b.x, c.x))); x < min(wide, max(a.x, b.x, c.x)); x++) {
        const [px, py] = [x + 0.5, y + 0.5]
        const kb = ((px - a.x) * (c.y - a.y) - (py - a.y) * (c.x - a.x)) / area
        const kc = ((b.x - a.x) * (py - a.y) - (b.y - a.y) * (px - a.x)) / area
        const ka = 1 - kb - kc
        if (ka < 0 || kb < 0 || kc < 0) continue
        const away = 1 / (ka / a.away + kb / b.away + kc / c.away)
        if (away >= deep[y * wide + x]) continue
        deep[y * wide + x] = away
        const up = ((level - py) / zoom) * away
        const kind = !ice && !hill && up + hash(floor(x / 3), floor(y / 2)) * 190 > 330 ? 'cap' : KIND[ramp[i] % KINDS]
        // Less of it than in the ride: through a window this small the peaks have to be clear.
        const mist = 0.55 * (ice ? 0.2 : hill ? 0.75 * smooth(20, -190, up) : 0.2 + 0.6 * smooth(260, -60, up))
        box(blend(s[kind][lit], haze, round(mist * 5) / 5), x, y)
      }
    }
    mesh.dispose()
    box(s.snow[1], 0, snow, wide, high - snow); box(s.snow[0], 0, high - 3, wide, 3)
    // Drawn for a picture 32 high.
    NEAR[place]((c, x, y, w, h) => box(c, x, y + high - 32, w, h), s, wide)
  }
}
