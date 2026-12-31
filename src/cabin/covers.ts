/** Record covers, drawn here pixel by pixel: ours, not the ones the bands made. One entry per song. */
export const COVER = 24
const [INK, NIGHT, DUSK, DAY, SNOW, RED, BLUE, GOLD, PINE, PINK] = ['#1c1533', '#0f1638', '#474b8c', '#a6d9df', '#fff3dd', '#e0483e', '#2f6fd0', '#f0b23c', '#2b5a63', '#e58a9c']

class Pen {
  constructor(private g: CanvasRenderingContext2D) {}
  box(c: string, x: number, y: number, w = 1, h = 1) { this.g.fillStyle = c; this.g.fillRect(x, y, w, h) }
  /** Rows of the same colour: [x, y, width] each. */
  rows(c: string, ...rows: [number, number, number][]) { for (const [x, y, w] of rows) this.box(c, x, y, w) }
  disc(c: string, cx: number, cy: number, r: number) {
    for (let y = 0; y < COVER; y++) for (let x = 0; x < COVER; x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 < r * r) this.box(c, x, y)
  }
  /** A peak from its tip down to the bottom edge. */
  peak(c: string, x: number, y: number, side = 0) {
    for (let i = 0; y + i < COVER; i++) this.box(c, side > 0 ? x : x - i, y + i, side ? i + 1 : i * 2 + 1)
  }
}
/** back: the colour of the cover, and of the label on the record. */
interface Cover { back: string; paint: (p: Pen) => void }

const COVERS: Record<string, Cover> = {
  // A keyhole, and somebody is home.
  mystery: { back: NIGHT, paint: (p) => {
    p.disc(DUSK, 12, 12, 10.2); p.disc(NIGHT, 12, 12, 8.6)
    p.disc(GOLD, 12, 9.5, 4.2)
    p.rows(GOLD, [10, 13, 4], [10, 14, 4], [9, 15, 6], [9, 16, 6], [8, 17, 8], [8, 18, 8])
    p.box(NIGHT, 10, 8, 1, 2); p.box(NIGHT, 13, 8, 1, 2)
  } },
  // A clock with no patience left.
  'dont-wait-right-now': { back: RED, paint: (p) => {
    p.box(INK, 5, 3, 4, 3); p.box(INK, 15, 3, 4, 3); p.box(INK, 6, 20, 3, 2); p.box(INK, 15, 20, 3, 2)
    p.disc(INK, 12, 13, 8.6); p.disc(SNOW, 12, 13, 7)
    p.box(INK, 11, 8, 2, 6); p.box(RED, 13, 12, 4, 2)
    p.box(GOLD, 1, 9, 2, 1); p.box(GOLD, 1, 12, 1, 1); p.box(GOLD, 21, 9, 2, 1); p.box(GOLD, 22, 12, 1, 1)
  } },
  // The mountain everybody knows by name.
  'hey-big-shirley': { back: PINK, paint: (p) => {
    p.disc(GOLD, 18, 6, 3.4)
    p.peak(SNOW, 11, 3); p.peak('#b9a9d0', 12, 4, 1)
    p.box(INK, 4, 12, 16, 1); p.box(INK, 5, 13, 6, 3); p.box(INK, 13, 13, 6, 3); p.box(DAY, 6, 13, 2, 1); p.box(DAY, 14, 13, 2, 1)
    p.rows(RED, [9, 19, 1], [10, 20, 5], [15, 19, 1])
  } },
  'funky-groove': { back: GOLD, paint: (p) => {
    for (let x = 0; x < COVER; x++) {
      const y = Math.round(Math.sin((x / COVER) * Math.PI * 2) * 3.4)
      p.box(SNOW, x, 4 + y, 1, 4); p.box(RED, x, 8 + y, 1, 4); p.box(DUSK, x, 12 + y, 1, 4); p.box(PINE, x, 16 + y, 1, 4)
    }
  } },
  // The sun takes its time, and so do the skis in the snow.
  'bide-no-time': { back: '#fbc47c', paint: (p) => {
    p.disc(RED, 12, 13, 7.6)
    for (const y of [11, 14, 16]) p.box('#fbc47c', 3, y, 18)
    p.box(SNOW, 0, 18, COVER, 6); p.box('#b5d1e8', 8, 20, 11)
    p.box(BLUE, 7, 6, 2, 14); p.box(BLUE, 8, 5, 2, 1); p.box(INK, 11, 8, 1, 12)
  } },
  delphi: { back: '#58b8b0', paint: (p) => {
    p.disc(SNOW, 19, 5, 2.4)
    p.rows(SNOW, [11, 6, 2], [9, 7, 6], [7, 8, 10], [5, 9, 14], [4, 10, 16])
    for (const x of [5, 9, 13, 17]) { p.box(SNOW, x, 12, 2, 7); p.box('#c9b6b4', x + 1, 12, 1, 7) }
    p.box(SNOW, 4, 19, 16); p.box(SNOW, 3, 20, 18); p.box(PINE, 0, 21, COVER, 3)
  } },
  // One flower, right in the middle.
  centerpiece: { back: DUSK, paint: (p) => {
    p.box(INK, 0, 19, COVER, 5); p.box(GOLD, 0, 18, COVER)
    p.box(PINE, 11, 9, 2, 5); p.box('#4d8f7a', 13, 10, 2); p.box('#4d8f7a', 9, 11, 2)
    p.disc(RED, 12, 6, 3.7); p.box(GOLD, 11, 5, 2, 2)
    p.rows(SNOW, [10, 13, 4], [9, 14, 6], [9, 15, 6], [9, 16, 6], [10, 17, 4]); p.box('#c9b6b4', 13, 14, 2, 3)
  } },
  // A snowflake, already dripping.
  'sparkling-impermanence': { back: BLUE, paint: (p) => {
    p.box(SNOW, 11, 3, 2, 14); p.box(SNOW, 5, 9, 14, 2)
    for (const [x, y] of [[7, 5], [15, 5], [7, 13], [15, 13]]) p.box(SNOW, x, y, 2, 2)
    for (const [x, y] of [[9, 7], [13, 7], [9, 11], [13, 11]]) p.box(DAY, x, y, 2, 2)
    p.box(DAY, 11, 18, 2, 2); p.box(DAY, 11, 21, 2, 1)
    for (const [x, y] of [[3, 4], [20, 16], [3, 18], [20, 5]]) p.box(GOLD, x, y)
  } },
}

/** The app has more songs than covers so far: a plain one with a peak or a moon, always the same for the same song. */
function plain(id: string): Cover {
  const n = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
  const back = [RED, BLUE, DUSK, PINE, GOLD, PINK, NIGHT, '#58b8b0'][n % 8]
  const front = [SNOW, GOLD, SNOW, INK][(n >>> 3) % 4]
  const on = front === back || (front === INK && [NIGHT, DUSK, PINE].includes(back)) ? SNOW : front
  return { back, paint: [
    (p: Pen) => { p.peak(on, 8, 7); p.peak(on, 17, 12) },
    (p: Pen) => { p.disc(on, 12, 11, 7); p.disc(back, 15, 9, 6) },
    (p: Pen) => { for (let y = 3; y < COVER; y += 6) p.box(on, 0, y, COVER, 3) },
    (p: Pen) => { p.disc(on, 12, 12, 9); p.disc(back, 12, 12, 6); p.disc(on, 12, 12, 3) },
  ][(n >>> 5) % 4] }
}

export const coverOf = (id: string): Cover => COVERS[id] ?? plain(id)

/** Paints a cover on a canvas of its own. */
export function paintCover(id: string, canvas = document.createElement('canvas')) {
  canvas.width = canvas.height = COVER
  const { back, paint } = coverOf(id)
  const p = new Pen(canvas.getContext('2d')!)
  p.box(back, 0, 0, COVER, COVER)
  paint(p)
  // The edge of the cardboard, lit from the top left.
  p.box('#ffffff', 0, 0, COVER); p.box('#ffffff', 0, 0, 1, COVER); p.box(INK, 0, COVER - 1, COVER); p.box(INK, COVER - 1, 0, 1, COVER)
  return canvas
}
