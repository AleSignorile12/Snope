import type { Graphic } from './board'

/** The colour of one pixel. x runs 0 to 63 from tail to nose, y 0 to 15 across. */
type Px = (x: number, y: number) => string
const S = '#f6ecd6', INK = '#241a3d', RED = '#e0483e', BLUE = '#2f6fd0', GOLD = '#f0b23c', TEAL = '#2f8f86', SKY = '#8fd0d8', PINE = '#23705a'

// Graphics are drawn pixel by pixel. y 0-15 is the top sheet, 16-31 the base.
export const ART: Record<Exclude<Graphic, 'plain'>, [Px, Px]> = {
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
  waves: [
    (x, y) => { const k = y + Math.sin((x + Math.floor(y / 5) * 5) / 2.6) * 1.6; return k % 5 < 1.3 ? S : k < 6 ? SKY : k < 11 ? BLUE : '#1f3f86' },
    (x, y) => { const d = Math.hypot((x + (y > 7 ? 8 : 0)) % 16 - 8, (y % 8) - 8); return d % 3 < 1.2 ? S : BLUE },
  ],
  flames: [
    (x, y) => { const k = x + Math.sin(y * 1.55) * 7 + Math.sin(y * 0.8 + 1) * 4; return k > 46 ? '#ffe08a' : k > 35 ? GOLD : k > 23 ? '#ee8443' : k > 14 ? RED : INK },
    (x, y) => { const k = (x + Math.sin(y * 1.2) * 4) % 32; return k < 7 ? GOLD : k < 13 ? RED : INK },
  ],
  checker: [
    (x, y) => (x > 26 && x < 37 ? RED : (Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? INK : S),
    (x, y) => ((Math.floor(x / 8) + Math.floor(y / 8)) % 2 ? RED : S),
  ],
  contour: [
    (x, y) => { const h = Math.sin(x / 7) * 3 + Math.cos(y / 3.4 + x / 13) * 3 + Math.sin((x + y) / 11) * 3; const k = ((h % 2.2) + 2.2) % 2.2; return k < 0.55 ? S : h > 3 ? '#4fae9a' : TEAL },
    (x, y) => (Math.abs(y - 7.5 - Math.sin(x / 5) * 3) < 1 ? RED : (x + y) % 8 === 0 ? TEAL : S),
  ],
  aurora: [
    (x, y) => { const k = y - 6 - Math.sin(x / 7) * 3; return y > 12 - Math.abs((x % 14) - 7) * 0.5 ? INK : k > 0 && k < 2 ? '#a8f0c0' : k >= 2 && k < 4.5 ? '#4fae9a' : (x * 7 + y * 5) % 43 === 0 ? S : '#27306b' },
    (x, y) => ((x + y * 2) % 21 < 3 ? '#a8f0c0' : (x + y * 2) % 21 < 6 ? '#4fae9a' : '#27306b'),
  ],
  space: [
    (x, y) => { const [a, b, c] = [Math.hypot(x - 14, y - 7), Math.hypot(x - 36, y - 10), Math.hypot(x - 53, y - 5)]; return Math.abs(y - 7 + (x - 14) * 0.35) < 0.9 && a < 9 ? S : a < 5 ? (y % 3 < 1 ? '#ee8443' : GOLD) : b < 3 ? TEAL : c < 4 ? (x < 53 ? '#e88fa0' : '#b85f86') : (x * 11 + y * 7) % 37 === 0 ? S : INK },
    (x, y) => ((x * 5 + y * 9) % 31 === 0 ? S : Math.hypot(x - 32, y - 7.5) < 6 ? (Math.hypot(x - 35, y - 6) < 5 ? INK : GOLD) : INK),
  ],
  koi: [
    (x, y) => { const fish = (cx: number, cy: number, w: number) => { const [u, v] = [(x - cx) / w, y - cy]; return u > -1.5 && u < 1 && Math.abs(v) < (u > -0.8 ? 3.4 * Math.sqrt(Math.max(0, 1 - u * u)) : (-u - 0.7) * 5) }; const spot = Math.sin(x * 0.75 + 1) + Math.sin(y * 0.9 + x * 0.2) > 0.2; return fish(18, 5, 9) ? (spot ? RED : S) : fish(46, 10, 9) ? (spot ? GOLD : S) : (x + y * 3) % 23 < 3 && y % 4 === 1 ? S : TEAL },
    (x, y) => { const d = Math.hypot((x % 21) - 10, y - 7.5); return d % 4 < 1.2 ? S : TEAL },
  ],
  pizza: [
    (x, y) => { const p = Math.hypot(((x + (y > 7 ? 6 : 0)) % 12) - 6, (y % 8) - 4); return y < 1.6 || y > 13.6 ? '#b9763a' : p < 2.4 ? RED : (x * 7 + y * 5) % 23 < 2 ? '#7d9a4a' : (x * 3 + y * 11) % 29 < 2 ? INK : '#f6cf6a' },
    (x, y) => ((x + y) % 8 < 4 ? '#d9a05b' : '#b9763a'),
  ],
  piano: [
    (x, y) => { const k = x % 28; const black = [3, 7, 15, 19, 23].some((b) => k >= b && k < b + 2); return y < 9 && black ? INK : k % 4 === 0 ? '#b9a9b8' : S },
    (x, y) => (x % 16 < 2 && y > 2 && y < 12 ? S : Math.hypot(((x + 3) % 16) - 3, y - 12) < 2.4 ? S : y % 4 === 1 ? '#5a4a78' : INK),
  ],
  leopard: [
    (x, y) => { const d = Math.hypot(((x + (y > 7 ? 4 : 0)) % 8) - 3.5, ((y % 8) - 3.5) * 1.1); return d > 1.4 && d < 3 && (x * 3 + y) % 7 !== 0 ? INK : d <= 1.4 ? '#c97a2f' : GOLD },
    (x, y) => ((x * 5 + y * 7) % 13 < 3 ? INK : '#e88fa0'),
  ],
  tape: [
    (x, y) => (y > 4 && y < 11 ? ((x + y) % 10 < 5 ? GOLD : INK) : '#474b8c'),
    (x, y) => ((x + y) % 16 < 8 ? GOLD : INK),
  ],
  hearts: [
    (x, y) => { const u = (x + (y > 7 ? 5 : 0)) % 10; return [0x36, 0x7f, 0x7f, 0x3e, 0x1c, 0x08][u - 2] !== undefined && u >= 2 && ([0x36, 0x7f, 0x7f, 0x3e, 0x1c, 0x08][u - 2] >> (y % 8)) & 1 ? RED : S },
    (x, y) => (x % 8 < 4 === y % 8 < 4 ? '#e88fa0' : RED),
  ],
  cassette: [
    (x, y) => { const d = Math.min(Math.hypot(x - 22, y - 8), Math.hypot(x - 42, y - 8)); return x < 5 || x > 58 ? INK : d < 1.4 ? INK : d < 3.4 ? S : y > 4 && y < 12 && x > 15 && x < 49 ? INK : y < 4 ? S : y % 4 < 2 ? RED : GOLD },
    (x, y) => (Math.abs(y - 7.5) < 1 ? S : x % 6 < 3 && Math.abs(y - 7.5) < 2 + ((x * 7) % 5) ? TEAL : INK),
  ],
  bolts: [
    (x, y) => { const k = (x + (y > 7 ? 0 : 5) + Math.floor(y * 0.8)) % 21; return k < 5 ? GOLD : k < 6 ? INK : '#7a62ae' },
    (x, y) => { const k = (x + Math.abs((y % 6) - 3) * 2) % 16; return k < 4 ? GOLD : '#7a62ae' },
  ],
  clouds: [
    (x, y) => { const c = (a: number, b: number, r: number) => Math.hypot((x - a) * 0.8, y - b) < r; return c(10, 9, 3.4) || c(15, 7, 4) || c(20, 10, 3) || c(42, 5, 3) || c(47, 6, 4) || c(52, 7, 2.6) ? (y > 9 || (x > 40 && y > 7) ? '#d5e6ef' : '#ffffff') : Math.hypot(x - 31, y - 4) < 2.6 ? GOLD : '#86c5d6' },
    (x, y) => (Math.hypot((x % 16) - 8, y - 11) < 7 ? '#ffffff' : '#86c5d6'),
  ],
  metro: [
    (x, y) => {
      const on = (at: number) => Math.abs(y - at) < 1
      const line = (a: number, b: number, from: number) => (x < from ? a : x < from + Math.abs(b - a) ? a + Math.sign(b - a) * (x - from) : b)
      const lines: [number, string][] = [[line(3, 12, 22), RED], [line(12, 7, 14), BLUE], [line(7, 3, 38), GOLD]]
      if (lines.some(([at]) => (x % 11 === 5 || x % 11 === 6) && Math.abs(y - at) < 1.6)) return x % 11 === 5 && lines.some(([at]) => Math.abs(y - at) < 0.8) ? '#ffffff' : INK
      return lines.find(([at]) => on(at))?.[1] ?? S
    },
    (x, y) => (Math.hypot(x - 32, y - 7.5) < 6 ? (Math.abs(y - 7.5) < 1.5 ? S : RED) : Math.abs(y - 7.5) < 1.5 ? BLUE : S),
  ],
  toast: [
    (x, y) => { const k = x % 21; return k < 1 ? S : y < 2 || y > 13 || k < 3 || k > 18 ? '#a3602f' : k > 7 && k < 14 && y > 4 && y < 10 ? (k < 10 && y < 7 ? '#fff3b8' : GOLD) : '#e8bd7c' },
    (x, y) => ((x * 7 + y * 5) % 23 < 2 ? '#a3602f' : '#d9a05b'),
  ],
  zebra: [
    (x, y) => { const k = x + Math.sin(y * 0.55) * 3 + Math.sin(x * 0.4) * 1.5; return ((k % 7) + 7) % 7 < 3.2 ? INK : S },
    (x) => (x % 10 < 5 ? S : INK),
  ],
  ticket: [
    (x, y) => {
      if (x === 44) return y % 2 ? S : '#c9722c'
      if (x > 46) return x < 61 && y > 2 && y < 13 && [1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1][x - 47] ? INK : '#ee8443'
      const peak = Math.abs(x - 12) + (y - 3)
      return x > 3 && x < 22 && y > 2 && y < 13 && Math.abs(x - 12) < y - 2 ? (y < 6 && peak < 6 ? S : BLUE) : x > 25 && x < 41 && (y === 4 || y === 5 || y === 8 || (y === 11 && x < 35)) ? INK : '#ee8443'
    },
    (x, y) => (x % 16 < 1 ? S : y > 6 && y < 9 ? S : '#ee8443'),
  ],
  invaders: [
    (x, y) => {
      const shape = ['..#...#..', '...#.#...', '..#####..', '.##.#.##.', '#########', '#.#####.#', '#.#...#.#', '...#.#...']
      const [n, k] = [Math.floor((x - 2) / 15), (x - 2) % 15]
      return x > 1 && n < 4 && y > 3 && y < 12 && shape[y - 4][k] === '#' ? ['#7ee081', '#e88fa0', GOLD, SKY][n] : (x * 11 + y * 17) % 53 === 0 ? S : INK
    },
    (x, y) => (x % 9 === 4 && y > 3 && y < 9 ? GOLD : y > 11 && x % 16 > 3 && x % 16 < 12 ? '#7ee081' : INK),
  ],
  sushi: [
    (x, y) => {
      const k = (x % 21) - 10
      const d = Math.hypot(k, (y - 7.5) * 1.15)
      const n = Math.floor(x / 21)
      return d < 2.8 ? [RED, '#ee8443', '#7d9a4a'][n % 3] : d < 6.2 ? '#ffffff' : d < 8 ? '#1c3a34' : '#e8bd7c'
    },
    (x, y) => (y > 3 && y < 12 ? (x % 5 < 2 ? S : '#ee8443') : '#ffffff'),
  ],
  plaid: [
    (x, y) => { const [a, b] = [x % 8 < 4, y % 8 < 4]; return a && b ? RED : a || b ? '#ee9a8c' : S },
    (x, y) => (x % 16 < 2 || y % 8 < 1 ? S : x % 16 < 8 ? RED : '#b8332d'),
  ],
  pencil: [
    (x, y) => { const tip = 63 - x; const w = Math.abs(y - 7.5); return x < 6 ? '#e88fa0' : x < 10 ? (x % 2 ? '#c9c6cf' : '#8d8a9c') : tip < 14 && w > tip * 0.55 + 0.5 ? S : tip < 4 ? INK : tip < 14 ? '#e8bd7c' : y < 5 ? '#ffd46b' : y < 10 ? GOLD : '#d9912b' },
    (x, y) => (Math.abs(y - 7.5 - Math.sin(x / 3) * 4) < 1.2 ? INK : S),
  ],
  postcard: [
    (x, y) => {
      if (x < 2 || x > 61 || y < 1 || y > 14) return S
      const hill = 11 - Math.abs(((x + 9) % 26) - 13) * 0.6
      if (y > 12) return PINE
      if (y > hill) return y < hill + 2 ? S : '#5a4a8c'
      const sun = Math.hypot(x - 32, (y - 7) * 1.1)
      return sun < 5.5 ? (y % 3 === 1 ? RED : GOLD) : y < 4 ? '#7a62ae' : y < 8 ? '#e88fa0' : '#ee8443'
    },
    (x, y) => (x === 31 ? INK : x > 50 && y < 7 && y > 1 && x < 60 ? RED : x > 34 && y > 7 && y % 3 === 0 && x < 60 ? INK : x < 28 && x > 3 && y % 3 === 1 && y > 2 ? BLUE : S),
  ],
  eyes: [
    (x, y) => { const k = (x % 16) - 7.5; const d = Math.hypot(k, (y - 7.5) * 1.35); return d < 6.6 ? (Math.hypot(k - 2.6, y - 7.5) < 2.7 ? INK : y < 4 ? TEAL : '#ffffff') : TEAL },
    (x, y) => { const k = (x % 16) - 7.5; return Math.abs(y - 7.5 - k * k * 0.06) < 1 && Math.abs(k) < 6 ? INK : TEAL },
  ],
  maze: [
    (x, y) => { const [i, j] = [Math.floor(x / 4), Math.floor(y / 4)]; const wall = (i * 7 + j * 13 + i * j * 3) % 5 < 2; return (x % 4 === 0 && (wall || y < 1)) || (y % 4 === 0 && !wall) ? S : BLUE },
    (x, y) => (y % 5 === 2 && x % 20 > 3 ? RED : y % 5 > 2 && x % 20 === 4 + (y > 9 ? 12 : 0) ? RED : S),
  ],
  confetti: [
    (x, y) => { const n = (x * 13 + (y >> 1) * 29 + (x >> 2) * 7) % 31; return n < 5 && (x + y) % 3 < 2 ? [RED, GOLD, TEAL, '#e88fa0', BLUE][n] : S },
    (x, y) => (x + y) % 12 < 3 ? RED : (x + y) % 12 < 6 ? GOLD : (x + y) % 12 < 9 ? TEAL : S,
  ],
}
