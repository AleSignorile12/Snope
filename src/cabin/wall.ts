import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type Vector3 } from 'three'
import { picture, SCALE } from './cabinet'

type Box = (c: string, x: number, y: number, w?: number, h?: number) => void
const [INK, SNOW, RED, BLUE, GOLD, WOOD, DARK] = ['#1c1533', '#fff3dd', '#e0483e', '#2f6fd0', '#f0b23c', '#c07a4c', '#7a4636']
/** Bulbs on the string, and how far it hangs through between two nails. */
const [GAP, SAG] = [9, 7]
const [SHOWN, LIT] = [['#a8322f', '#2a4f9c', '#b98330', '#2b6b5c'], ['#ff7a68', '#7db4ff', '#ffe08a', '#7ee0b0']]

const box = (g: CanvasRenderingContext2D): Box => (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h) }

/** Every pixel round a middle, with how far it is from it. */
const round = (each: (x: number, y: number, d: number) => void, r: number) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) each(x, y, Math.hypot(x, y)) }
/** A point on the clock: part of the way round, and pixels from its middle. */
const at = (turn: number, k: number): [number, number] => [14 + Math.sin(turn * Math.PI * 2) * k, 14 - Math.cos(turn * Math.PI * 2) * k]

/** Something flat on the wall, drawn pixel for pixel. */
class Sprite {
  readonly canvas = document.createElement('canvas')
  readonly mesh = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: picture(this.canvas), alphaTest: 0.5 }))
  constructor(w: number, h: number) { this.size(w, h) }
  size(w: number, h: number) {
    if (w === this.canvas.width && h === this.canvas.height) return
    this.canvas.width = w; this.canvas.height = h
    this.mesh.scale.set(w / SCALE, h / SCALE, 1)
    this.mesh.material.map!.dispose()
  }
  paint(draw: (b: Box) => void) {
    const g = this.canvas.getContext('2d')!
    g.clearRect(0, 0, this.canvas.width, this.canvas.height)
    draw(box(g))
    this.mesh.material.map!.needsUpdate = true
  }
}

/** Where things on the wall go: x and y as if they hung at the front of the cabinet. */
export type Hang = (o: { readonly position: Vector3; readonly scale: Vector3 }, x: number, y: number, w: number, h: number, size?: boolean) => void

/** What makes the wall somebody's: a gold record, a clock that is right, a hat and scarf on their pegs, and a string of lights. */
export class Wall {
  readonly root = new Group()
  private gold = new Sprite(34, 29)
  private clock = new Sprite(29, 29)
  private pegs = new Sprite(31, 29)
  private lights = new Sprite(2, SAG + 6)
  private second = -1
  private glow = ''

  constructor() {
    this.gold.paint((b) => {
      b(INK, 0, 0, 34, 29); b(DARK, 1, 1, 32, 27); b(WOOD, 1, 1, 32, 1); b(WOOD, 1, 1, 1, 27); b(INK, 3, 3, 28, 23); b(SNOW, 4, 4, 26, 21)
      round((x, y, d) => { if (d < 8.6) b(d > 7.8 ? '#8a5a1c' : d < 1 ? INK : d < 3 ? RED : d > 4.9 && d < 5.8 ? '#c98a26' : x + y < -5 && d > 4 ? '#ffe08a' : GOLD, 16 + x, 13 + y) }, 9)
      b('#b98330', 13, 23, 8, 2); b('#ffe08a', 14, 23, 6)
    })
    this.pegs.paint((b) => {
      b(INK, 0, 3, 31, 5); b(WOOD, 1, 4, 29, 3); b(DARK, 1, 6, 29, 1)
      // The hat: a bobble, stripes and a turned-up edge.
      b(INK, 5, 0, 6, 5); b(SNOW, 6, 1, 4, 4)
      for (let y = 0; y < 8; y++) { const r = Math.min(6, 3 + y); b(INK, 7 - r, 4 + y, r * 2 + 2); b(y === 4 || y === 5 ? SNOW : RED, 8 - r, 4 + y, r * 2) }
      b(INK, 0, 12, 16, 5); b('#ff7a68', 1, 13, 14, 3); for (let x = 2; x < 15; x += 3) b(RED, x, 13, 1, 3)
      // The scarf, over its peg, one end longer.
      b(INK, 19, 1, 10, 7); b(INK, 18, 5, 6, 24); b(INK, 24, 5, 6, 19); b(BLUE, 20, 2, 8, 5); b(BLUE, 19, 5, 4, 21); b(BLUE, 25, 5, 4, 16); b('#5b93e8', 19, 5, 1, 21); b('#5b93e8', 25, 5, 1, 16)
      for (const [x, y] of [[19, 19], [19, 22], [25, 14], [25, 17]]) b(GOLD, x, y, 4, 1)
      b(SNOW, 19, 26); b(SNOW, 21, 26, 1, 2); b(SNOW, 25, 21, 1, 2); b(SNOW, 27, 21)
    })
    this.root.add(...[this.gold, this.clock, this.pegs, this.lights].map((s) => s.mesh))
  }

  /** top: how high the free wall goes. from, to: its sides above the cabinet. left: the left end of the whole wall. */
  place(hang: Hang, left: number, from: number, to: number, low: number, top: number, wide: number) {
    const room = top - low
    const put = (s: Sprite, x: number, y: number) => hang(s.mesh, x, y, s.canvas.width, s.canvas.height)
    const y = low + (room - 0.2) / 2
    this.gold.mesh.visible = this.clock.mesh.visible = room > 0.78
    this.pegs.mesh.visible = room > 0.78 && to - from > 2.7
    const three = this.pegs.mesh.visible
    put(this.gold, from + (to - from) * (three ? 0.24 : 0.32), y)
    put(this.clock, from + (to - from) * (three ? 0.58 : 0.78), y)
    put(this.pegs, from + (to - from) * 0.84, y)
    this.lights.size(wide, SAG + 6)
    this.lights.mesh.visible = room > 0.3
    put(this.lights, left + wide / SCALE / 2, top - 0.08)
    this.glow = ''
  }

  /** beat: which bulbs are bright, or -1 with the music off. */
  step(beat: number, still: boolean) {
    const now = new Date()
    const [h, m, sec] = [now.getHours(), now.getMinutes(), now.getSeconds()]
    if (this.second !== sec) {
      this.second = sec
      this.clock.paint((b) => {
        const mid = 14
        round((x, y, d) => { if (d < 14.4) b(d > 13.3 ? INK : d > 11.2 ? (x + y < 0 ? WOOD : DARK) : d > 10.4 ? '#d8c4a8' : SNOW, mid + x, mid + y) }, mid)
        // Twelve marks, the quarters longer.
        for (let i = 0; i < 12; i++) for (let k = i % 3 ? 9 : 8; k <= 9; k += 0.5) b(i % 3 ? '#7d6668' : INK, ...at(i / 12, k))
        const hand = (turn: number, from: number, to: number, c: string, thick = 1) => { for (let k = from; k <= to; k += 0.25) { const [x, y] = at(turn, k); b(c, x, y, thick, thick) } }
        // The short one creeps along between the hours, as a real one does.
        hand((h % 12 + m / 60) / 12, 0, 5.5, INK, 2)
        hand((m + sec / 60) / 60, 0, 8, '#4a5fc0')
        if (!still) hand(sec / 60, -2, 8.5, RED)
        b(RED, mid, mid)
      })
    }
    const glow = `${beat}`
    if (glow === this.glow || !this.lights.mesh.visible) return
    this.glow = glow
    const wide = this.lights.canvas.width
    this.lights.paint((b) => {
      const span = GAP * 6
      const hang = (x: number) => { const k = (x % span) / span; return SAG * 4 * k * (1 - k) }
      for (let x = 0; x < wide; x++) b(INK, x, hang(x))
      for (let i = 0, x = 4; x < wide - 1; x += GAP, i++) { const y = hang(x) + 1; b(INK, x, y, 2, 1); b((beat >= 0 && i % 2 === beat ? LIT : SHOWN)[i % 4], x, y + 1, 2, 3) }
    })
  }
}
