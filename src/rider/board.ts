import * as THREE from 'three'

export const BOARDS = {
  gates: { name: 'Slalom', note: 'Red and blue gates, all the way down.' },
  dawn: { name: 'First lift', note: 'A sun that is always just coming up.' },
  pines: { name: 'Tree line', note: 'For people who aim between them.' },
  night: { name: 'Last run', note: 'One more, then dinner.' },
  wool: { name: 'Grandma', note: 'Knitted, by the look of it.' },
  blocks: { name: 'Leftovers', note: 'Made from other boards.' },
  donut: { name: 'Doughnut', note: 'Pink icing, real sprinkles.' },
  melon: { name: 'Watermelon', note: 'Summer, in the wrong place.' },
  rainbow: { name: 'All of them', note: 'Couldn’t choose. Didn’t.' },
  shark: { name: 'Big fish', note: 'Smile at whoever is below you.' },
} as const
export type BoardId = keyof typeof BOARDS
/** What is on your feet. Every design comes as a board and as a pair of skis. */
export type Ride = 'board' | 'skis'

const W = 64
const H = 32
const cache = new Map<BoardId, THREE.Texture>()

type Px = (x: number, y: number) => string
const S = '#f6ecd6', INK = '#241a3d', RED = '#e0483e', BLUE = '#2f6fd0', GOLD = '#f0b23c', TEAL = '#2f8f86', SKY = '#8fd0d8'

// Graphics are drawn pixel by pixel. y 0-15 is the top sheet, 16-31 the base.
const ART: Record<BoardId, [Px, Px]> = {
  gates: [
    (x, y) => { const k = (x + Math.abs(y - 7.5) * 1.2) % 16; return k < 5 ? (Math.floor((x + Math.abs(y - 7.5) * 1.2) / 16) % 2 ? BLUE : RED) : S },
    (x, y) => { const c = 7.5 + Math.sin(x / 6.5) * 4.5; return Math.abs(y - c) < 1.6 ? S : x % 13 < 1 ? BLUE : RED },
  ],
  dawn: [
    (x, y) => (Math.hypot(x - 32, (y - 7.5) * 1.1) < 6.5 ? GOLD : x < 32 ? (x % 8 < 5 ? RED : '#f39a63') : x % 8 < 5 ? '#f39a63' : S),
    (x, y) => (Math.hypot(x - 32, y - 7.5) < 5 ? S : y % 4 < 2 ? GOLD : RED),
  ],
  pines: [
    (x, y) => { const k = Math.abs((x % 12) - 6); const h = 15 - y; return h < 2 ? S : h < 14 - k * 2.2 ? (k * 0.9 < 2 ? TEAL : '#1c574f') : SKY },
    (x, y) => { const k = Math.abs(((x + 4) % 16) - 8); return y > 4 + k ? S : y > 1 + k ? SKY : INK },
  ],
  night: [
    (x, y) => (Math.hypot(x - 44, y - 7) < 4.6 && Math.hypot(x - 46.4, y - 5.6) > 4 ? S : (x * 7 + y * 13) % 41 === 0 ? GOLD : y > 11 + Math.sin(x / 5) * 2.4 ? '#7a62ae' : INK),
    (x, y) => ((x * 5 + y * 11) % 37 === 0 ? S : Math.abs((x % 32) - 16) + Math.abs(y - 7.5) < 5 ? GOLD : '#474b8c'),
  ],
  wool: [
    (x, y) => { const k = Math.abs((x % 8) - 4) + Math.abs(y - 7.5); return y < 2 || y > 13 ? (x % 4 < 2 ? S : RED) : k < 2.6 ? S : k < 4.4 ? TEAL : k > 6.6 ? S : RED },
    (x, y) => (y % 5 === 2 && x % 4 < 2 ? S : x % 32 < 16 ? TEAL : RED),
  ],
  blocks: [
    (x, y) => [RED, GOLD, S, TEAL, '#e88fa0', BLUE, S, GOLD][Math.floor((x + (y > 7 ? 5 : 0)) / 8.7) % 8],
    (x, y) => (Math.floor(x / 11) % 2 === (y > 7 ? 1 : 0) ? '#e88fa0' : INK),
  ],
  donut: [
    (x, y) => (y < 1.5 + Math.sin(x / 4) || y > 13.5 + Math.sin(x / 3) ? '#d9a05b' : (x * 5 + y * 3) % 17 < 2 && y % 3 < 1 ? [S, GOLD, TEAL, RED, BLUE][(x + y) % 5] : '#e88fa0'),
    (x, y) => (Math.abs(Math.hypot((x % 16) - 8, y - 7.5) - 4) < 2 ? '#e88fa0' : S),
  ],
  melon: [
    (x, y) => (y < 2 || y > 13 ? '#23705a' : y < 3 || y > 12 ? '#b9d98a' : (x + (y > 7 ? 4 : 0)) % 8 === 3 && (y === 6 || y === 9) ? INK : RED),
    (x, y) => ((x + Math.sin(y) * 1.5) % 9 < 4 ? '#23705a' : '#7d9a4a'),
  ],
  rainbow: [
    (x) => ['#e0483e', '#ee8443', '#f0b23c', '#7d9a4a', '#2f8f86', '#2f6fd0', '#7a62ae', '#e88fa0'][Math.floor(x / 8)],
    (x, y) => ['#e0483e', '#f0b23c', '#2f8f86', '#7a62ae'][Math.floor((x + y) / 6) % 4],
  ],
  shark: [
    (x, y) => (x < 13 && x > 2 && Math.abs(y - 7.5) < 5 ? (Math.abs(y - 7.5) < 1 + (x % 4) * 0.9 ? RED : S) : Math.hypot(x - 18, Math.abs(y - 7.5) - 5) < 1.6 ? INK : y > 3 && y < 12 ? '#5f82a8' : '#86a9c4'),
    (x, y) => (x < 13 && Math.abs(y - 7.5) < 5 ? (Math.abs(y - 7.5) < 1 + (x % 4) * 0.9 ? RED : S) : S),
  ],
}

export function boardTexture(id: BoardId): THREE.Texture {
  const known = cache.get(id)
  if (known) return known
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  ART[id].forEach((px, side) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < W; x++) {
        g.fillStyle = px(x, y)
        g.fillRect(x, y + side * 16, 1, 1)
      }
  })
  const t = new THREE.CanvasTexture(c)
  t.minFilter = t.magFilter = THREE.NearestFilter
  t.generateMipmaps = false
  t.flipY = false
  cache.set(id, t)
  return t
}
