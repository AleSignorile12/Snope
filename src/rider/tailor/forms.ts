import * as THREE from 'three'

type V3 = [number, number, number]
const same = (a: V3, b: V3) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-6
/** Puts four corners down as two triangles, seen from outside in the order given. Where corners meet, as at a tip, there is nothing to draw. */
const quad = (out: number[], a: V3, b: V3, c: V3, d: V3) => {
  if (!same(a, b) && !same(b, c) && !same(a, c)) out.push(...a, ...b, ...c)
  if (!same(a, c) && !same(c, d) && !same(a, d)) out.push(...a, ...c, ...d)
}
function solid(pos: number[], round = false) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  // On a ball the way out is the way from the middle: no facets.
  if (round) g.setAttribute('normal', new THREE.Float32BufferAttribute(pos, 3)), g.normalizeNormals()
  return g
}
const step = (a: number, b: number, x: number) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k) }

/** Hair stands off the head most on top, and hardly where goggles press it down. full: how much, as a share of the head, and from what height if the sides are shaved. */
export type Full = number | [much: number, from: number]
export const puff = (y: number, full: Full, k = 1) => (typeof full === 'number' ? 1 + full * k * step(0.08, 0.62, y) : 1 + full[0] * k * step(full[1], full[1] + 0.62, y))

/** A part of a ball between two heights that change on the way round. Heights are shares of the radius; round is 0 at the face. */
export function shell(r: number, high: (round: number) => number, low: (round: number) => number, rows = 6, sides = 18, full: Full = 0) {
  const pos: number[] = []
  const at = (i: number, j: number): V3 => {
    const a = (i / sides) * Math.PI * 2
    const [top, bottom] = [high(a), low(a)].map((h) => Math.acos(Math.max(-1, Math.min(1, h))))
    const tilt = top + ((bottom - top) * j) / rows
    const out = r * puff(Math.cos(tilt), full, step(1, 0.6, j / rows))
    return [Math.sin(tilt) * Math.sin(a) * out, Math.cos(tilt) * out, -Math.sin(tilt) * Math.cos(a) * out]
  }
  for (let i = 0; i < sides; i++) for (let j = 0; j < rows; j++) quad(pos, at(i + 1, j + 1), at(i, j + 1), at(i, j), at(i + 1, j))
  return solid(pos, true)
}
/** The lower half of a face, from the cheekbones (0) down to the chin (1): half its width, going in at the jaw, and how far the front comes out, in under the lip and out again at the chin. */
const WIDE = [1, 0.985, 0.955, 0.915, 0.865, 0.81, 0.75, 0.685, 0.615]
const FRONT = [1, 1, 0.99, 0.975, 0.95, 0.92, 0.885, 0.86, 0.84]
/** edge: where it turns under. The chin is round (0.8), the jaw beside it has an edge (up to 0.92). */
const down = (line: number[], u: number, edge: number) => {
  const i = Math.min(7, Math.floor(u * 10))
  const flat = u > 0.8 ? line[8] - (u - 0.8) * 0.5 : line[i] + (line[i + 1] - line[i]) * (u * 10 - i)
  return u > edge ? flat * Math.sqrt(Math.max(0, 1 - ((u - edge) / (1 - edge)) ** 2)) : flat
}
/** How low a head comes: furthest at the chin, straight up along the jaw to its corner below the ear, and from there steeply up to the neck. */
export const jawline = (round: number) => { const c = Math.cos(round); return c > -0.35 ? 0.69 + 0.31 * ((c + 0.35) / 1.35) : 0.69 - 0.11 * step(0.35, 0.7, -c) }

/** How far out a head is, that far round and at that height (1 on top, -1 under the chin). */
const round = (a: number, y: number): [x: number, z: number] => {
  const [u, out] = [Math.max(0, -y), Math.sqrt(Math.max(0, 1 - y * y))]
  const back = Math.max(0, -Math.cos(a))
  const edge = 0.92 - 0.12 * step(0.6, 0.95, Math.cos(a))
  // The jaw keeps its width to its corner below the ear; only behind that does it go in to the neck.
  const behind = step(0.3, 0.75, back)
  const wide = u ? down(WIDE, u, edge) + (Math.sqrt(1 - u * u) - down(WIDE, u, edge)) * behind : out
  const deep = u && Math.cos(a) > 0 ? down(FRONT, u, edge) : u ? out + (down(WIDE, u, edge) - out) * (1 - behind) : out
  return [Math.sin(a) * wide * 0.89, -Math.cos(a) * deep * 0.91]
}
/** Lets a shell sink to the skin on the way down from high to low, so shaved hair ends on the skull and not above it. */
export function sink(g: THREE.BufferGeometry, r: number, high: (round: number) => number, low: (round: number) => number) {
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const a = (Math.atan2(p.getX(i), -p.getZ(i)) + Math.PI * 2) % (Math.PI * 2)
    const y = p.getY(i) / r
    const k = Math.max(0, Math.min(1, (high(a) - y) / Math.max(0.01, high(a) - low(a)))) ** 0.7
    const [x, z] = round(a, Math.max(-0.9, y / (y < 0 ? jawline(a) : 0.94)))
    p.setXYZ(i, p.getX(i) + (x * 1.02 * r - p.getX(i)) * k, y * r, p.getZ(i) + (z * 1.02 * r - p.getZ(i)) * k)
  }
  return g
}
const UNDER = [-0.78, -0.86, -0.935]
/** A head: round on top, narrower at the jaw, with a chin in front and a neck that starts higher behind. high cuts the top off, for what is worn low on it. */
export function skull(r: number, grow = 1, high: (round: number) => number = () => 1, reach = Math.PI) {
  const [rows, sides] = [12, 20]
  const pos: number[] = []
  const spot = new Map<string, [down: number, back: number]>()
  const at = (i: number, j: number): V3 => {
    const a = ((i / sides) * 2 - 1) * reach
    const top = Math.acos(Math.max(-1, Math.min(1, high((a + Math.PI * 2) % (Math.PI * 2)))))
    // The last rows of a whole head are where the jaw turns under, so that is an edge.
    const y = top < 0.01 && j > rows - 4 && j < rows ? UNDER[j - rows + 3] : Math.cos(top + ((Math.PI - top) * j) / rows)
    const [x, z] = round(a, y)
    // Under the edge it goes back up to the neck, so nothing hangs below the jawline and the chin is no square corner.
    const tuck = top < 0.01 && j === rows ? -0.78 : y * (y < 0 ? jawline(a) : 0.94)
    const p: V3 = [x * grow * r, tuck * (1 + (grow - 1) / 2) * r, z * grow * r]
    // How far down the face this is, and how far to the back.
    spot.set(p.join(), [-y, -Math.cos(a)])
    return p
  }
  for (let i = 0; i < sides; i++) for (let j = 0; j < rows; j++) quad(pos, at(i + 1, j + 1), at(i, j + 1), at(i, j), at(i + 1, j))
  const g = solid(pos, true)
  // Cheeks and jaw stand upright and only the edge looks down, so the jawline is one thin line that stops below the ear and never shows from behind; what is under it has the colour of the neck.
  const n = g.getAttribute('normal')
  const at3 = (i: number) => spot.get(pos.slice(i * 3, i * 3 + 3).join()) ?? [0, 0]
  for (let i = 0; i < n.count; i += 3) {
    const [p, q, o] = [at3(i), at3(i + 1), at3(i + 2)]
    const [low, back] = [(p[0] + q[0] + o[0]) / 3, (p[1] + q[1] + o[1]) / 3]
    const edge = low > 0.87 && low < 0.935 && back < 0.05
    for (let k = i; k < i + 3; k++) if (edge) n.setXYZ(k, n.getX(k) * 0.4, -1, n.getZ(k) * 0.4); else if (low > 0.935) n.setXYZ(k, 0, 1, 0); else if (pos[k * 3 + 1] < 0) n.setY(k, n.getY(k) * 0.25)
  }
  g.normalizeNormals()
  return g
}
/** Only the front of one, for masks. */
export const visage = (r: number, grow: number, wide: number, high: number) => {
  const g = skull(r, grow, () => high, wide)
  // Hard and pale: it takes the light from above, also under the cheeks.
  const n = g.getAttribute('normal')
  for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i), n.getY(i) * 0.4 + 0.6, n.getZ(i))
  g.normalizeNormals()
  return g
}
/** Where a helmet ends: over the brow in front, over the ears and low at the back. */
export const brow = (round: number) => -0.46 + 0.72 * step(0.3, 0.75, Math.cos(round))

/** A goggle shape bent round the face: rounded ends and room for a nose. r: how far out, wide: how far round, tall: half its height. */
export function mask(r: number, thick: number, wide: number, tall: number, nose = 0.5, ends = 0.55) {
  const N = 18
  const pos: number[] = []
  const edge = (i: number, up: number): [a: number, y: number] => {
    const u = (i / N) * 2 - 1
    const h = tall * (1 - ends * Math.abs(u) ** 3.2)
    return [u * wide, up > 0 ? h : -h + tall * nose * (1 - step(0.06, 0.34, Math.abs(u)))]
  }
  const at = (i: number, up: number, far: number): V3 => { const [a, y] = edge(i, up); return [Math.sin(a) * far, y, -Math.cos(a) * far] }
  const [o, n] = [r, r - thick]
  for (let i = 0; i < N; i++) {
    quad(pos, at(i + 1, -1, o), at(i, -1, o), at(i, 1, o), at(i + 1, 1, o))
    quad(pos, at(i, 1, n), at(i + 1, 1, n), at(i + 1, 1, o), at(i, 1, o))
    quad(pos, at(i, -1, o), at(i + 1, -1, o), at(i + 1, -1, n), at(i, -1, n))
  }
  quad(pos, at(N, 1, o), at(N, 1, n), at(N, -1, n), at(N, -1, o))
  quad(pos, at(0, -1, o), at(0, -1, n), at(0, 1, n), at(0, 1, o))
  return solid(pos)
}

/** A strand combed over the head, the shortest way from one place to another. */
export function strand(r: number, from: V3, to: V3, wide: number, lift = 0.07, full: Full = 0) {
  const N = 6
  const len = (a: V3) => Math.hypot(...a) || 1
  const unit = (a: V3): V3 => a.map((n) => n / len(a)) as V3
  const [a, b] = [unit(from), unit(to)]
  const angle = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) || 1
  const way = (t: number): V3 => a.map((n, i) => (n * Math.sin((1 - t) * angle) + b[i] * Math.sin(t * angle)) / Math.sin(angle)) as V3
  const side = unit([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]])
  const pos: number[] = []
  const at = (i: number, s: number): V3 => {
    const t = i / N
    const w = (wide / 2) * (0.5 + 0.5 * Math.sin(Math.min(1, t * 2 + 0.2) * 1.57)) * (1 - 0.6 * t ** 2)
    const p = unit(way(t).map((n, k) => n + side[k] * s * w) as V3)
    return p.map((n) => n * r * puff(p[1], full) * (s ? 0.968 : 1 + lift * Math.sin(Math.min(1, 0.15 + t) * 2.6))) as V3
  }
  for (let i = 0; i < N; i++) {
    quad(pos, at(i, 0), at(i, -1), at(i + 1, -1), at(i + 1, 0))
    quad(pos, at(i, 1), at(i, 0), at(i + 1, 0), at(i + 1, 1))
  }
  return solid(pos)
}

/** A lock of hair lying on the head: from a root to a tip, each as a way round (0 is the face) and a height. */
export interface Lock { from: [round: number, y: number]; to: [round: number, y: number]; wide: number; lift?: number; blunt?: boolean; flow?: number; over?: boolean }
/** flat: under a hat, where nothing may stick out above the brow. flow: how far long hair swings out below the jaw. clear: how far out it must be to hang in front of the goggles, or 0. */
export function tuft(r: number, { from, to, wide, lift = 0.09, blunt, flow = 0 }: Lock, flat = false, clear = 0, full: Full = 0) {
  const N = 6
  const pos: number[] = []
  const at = (i: number, side: number): V3 => {
    const t = i / N
    const y = from[1] + (to[1] - from[1]) * t
    const lies = y > 0 ? Math.max(0.3, Math.sqrt(Math.max(0, 1 - y * y))) : 1 - 0.12 * Math.min(1, y * y) + flow * Math.max(0, -y - 0.35)
    // Hair over the goggles is a dome from the crown down to them, never a peak: it leaves the head bit by bit.
    const off = clear ? step(0, 0.4, t) : 0
    const dome = (clear * Math.sqrt(Math.max(0.1, 1 - Math.max(0, (y * puff(y, full) - 0.42) / 0.86) ** 2))) / puff(y, full)
    const round = lies + (Math.max(lies, dome) - lies) * off
    const w = wide * (blunt ? 1 - 0.18 * t : (0.55 + 0.45 * Math.sin(Math.min(1, t * 2.2) * 1.57)) * (1 - t ** (clear ? 3 : 2.6)))
    const a = from[0] + (to[0] - from[0]) * (clear ? step(0, 0.9, t) : t ** 1.3) + (side * w) / 2 / round
    const out = side ? 0.965 + 0.015 * off : off ? 1 + lift * (1 - off) : flat && y > 0.08 ? 0.995 : 1 + lift * Math.sin(Math.min(1, full && from[1] > 0.7 ? t * 1.3 : 0.25 + t) * 2.2)
    const big = r * puff(y, full)
    return [Math.sin(a) * round * out * big, y * big * (y > 0 ? out : 1), -Math.cos(a) * round * out * big]
  }
  for (let i = 0; i < N; i++) {
    quad(pos, at(i + 1, 0), at(i + 1, -1), at(i, -1), at(i, 0))
    quad(pos, at(i + 1, 1), at(i + 1, 0), at(i, 0), at(i, 1))
    // Seen from the side, it has a back too.
    if (clear) quad(pos, at(i, -1), at(i + 1, -1), at(i + 1, 1), at(i, 1))
  }
  return solid(pos)
}

/** What a fringe hangs from: one piece of hair from the crown out over the goggles, back against the head at the temples. Without it you look in behind the fringe from the side.
    clear: how far out, low: where it ends, going round. reach: how far round. */
export function veil(r: number, clear: (round: number) => number, low: (round: number) => number, reach: number, full: Full = 0) {
  const all = reach > 3
  const [cols, rows] = [all ? 30 : 18, 5]
  const pos: number[] = []
  const at = (i: number, j: number): V3 => {
    const a = ((i / cols) * 2 - 1) * reach
    const y = 0.9 + (low(a) - 0.9) * (j / rows)
    const lies = y > 0 ? Math.max(0.3, Math.sqrt(1 - y * y)) : 1
    const big = puff(y, full)
    const dome = (clear(a) * Math.sqrt(Math.max(0.1, 1 - Math.max(0, (y * big - 0.42) / 0.86) ** 2))) / big
    const round = lies + (Math.max(lies, dome) - lies) * step(0, 0.5, j / rows) * (all ? 1 : 1 - step(reach * 0.68, reach, Math.abs(a)))
    return [Math.sin(a) * round * r * big, y * r * big, -Math.cos(a) * round * r * big]
  }
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) quad(pos, at(i + 1, j + 1), at(i, j + 1), at(i, j), at(i + 1, j))
  return solid(pos)
}
