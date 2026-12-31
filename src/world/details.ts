import type { PlaceId } from '../look/places'
import { RAMP } from '../look/palettes'
import { box } from './buildings'
import { Facets } from './facets'
import { lump } from './finds'
import { height } from './terrain'

type P = [number, number, number]
const { bark, cap, wood, flagRed, flagBlue, lamp, ice, mountain, light, accent, foliage } = RAMP

/** Draws in its own space: the middle at 0, the front towards +z, 0 is the snow. Flat things keep their shape, long things follow the ground. */
class Placed extends Facets {
  private y: number
  private sin: number
  private cos: number
  constructor(private to: Facets, private x: number, private z: number, turn: number, private follow: boolean) {
    super()
    this.y = height(x, z)
    ;[this.sin, this.cos] = [Math.sin(turn), Math.cos(turn)]
  }
  override tri(a: P, b: P, c: P, ramp: number, normals?: [P, P, P]) {
    const spin = ([x, y, z]: P): P => [x * this.cos + z * this.sin, y, z * this.cos - x * this.sin]
    const put = (p: P): P => {
      const [x, y, z] = spin(p)
      return [this.x + x, y + (this.follow ? height(this.x + x, this.z + z) : this.y), this.z + z]
    }
    this.to.tri(put(a), put(b), put(c), ramp, normals && [spin(normals[0]), spin(normals[1]), spin(normals[2])])
  }
}

const post = (f: Facets, x: number, z: number, h: number, w = 0.24, kind: number = bark) => box(f, [x, h / 2 - 0.3, z], [w, h + 0.6, w], kind)
/** A little roof of two slopes along x, with snow on it. */
function gable(f: Facets, y: number, w: number, d: number, up: number, thick = 0.22) {
  for (const s of [-1, 1]) for (const [lift, kind] of [[0, bark], [thick, cap]] as const) {
    const [a, b, c, e]: P[] = [[s * w / 2, y + lift, d / 2], [s * w / 2, y + lift, -d / 2], [0, y + up + lift, -d / 2], [0, y + up + lift, d / 2]]
    if (s > 0) { f.tri(a, b, c, kind); f.tri(a, c, e, kind) } else { f.tri(b, a, e, kind); f.tri(b, e, c, kind) }
    const [g, h]: P[] = [[s * w / 2, y + lift + thick, d / 2], [0, y + up + lift + thick, d / 2]]
    if (s > 0) { f.tri(a, g, h, kind); f.tri(a, h, e, kind) } else { f.tri(g, a, e, kind); f.tri(g, e, h, kind) }
  }
}
/** Hot drinks, beside the ramen hut. */
function drinks(f: Facets, x: number, z: number) {
  box(f, [x, 1.05, z], [1.5, 2.5, 0.95], flagRed)
  box(f, [x, 1.5, z + 0.48], [1.2, 1.05, 0.12], lamp)
  for (let i = 0; i < 3; i++) box(f, [x - 0.38 + i * 0.38, 1.5, z + 0.56], [0.2, 0.62, 0.08], [flagBlue, accent, foliage][i])
  box(f, [x, 0.55, z + 0.48], [0.9, 0.3, 0.1], bark)
  box(f, [x, 2.44, z], [1.75, 0.38, 1.2], cap)
}
const FENCE = [-4.4, -2.2, 0, 2.2, 4.4]

/** One small thing or scene. hard: what you can't ride through, as x, z and radius. room: how much space it needs. */
interface Detail { room: number; hard: P[]; follow?: boolean; draw: (f: Facets) => void }
const detail = (room: number, hard: P[], draw: Detail['draw'], follow = false): Detail => ({ room, hard, draw, follow })

export const DETAILS = {
  rocks: detail(2.6, [[0, 0, 1.5]], (f) => {
    lump(f, [0, 0, 0], 1.7, 1.7, mountain)
    lump(f, [0, 0.95, 0], 1.35, 0.95, cap, 0.4)
    lump(f, [2, 0, 0.9], 0.8, 0.8, mountain, 1)
  }),
  fence: detail(4.8, FENCE.map((z): P => [0, z, 0.45]), (f) => {
    FENCE.forEach((z, i) => post(f, 0, z, 1.35 + (i % 2) * 0.12))
    for (const y of [0.5, 1]) for (const z of FENCE.slice(1)) box(f, [0.14, y, z - 1.1], [0.14, 0.2, 2.3], wood)
    for (const z of FENCE.slice(1)) box(f, [0.14, 1.16, z - 1.1], [0.24, 0.14, 2], cap)
  }, true),
  woodpile: detail(2.2, [[0, 0, 1.3]], (f) => {
    box(f, [0, 0.7, 0], [2.8, 1.8, 1], bark)
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) box(f, [-0.9 + i * 0.9 + j * 0.12, 0.5 + j * 0.65, 0.52], [0.5, 0.42, 0.1], wood)
    box(f, [0, 1.75, 0], [3.2, 0.36, 1.4], cap)
  }),
  bench: detail(1.7, [[0, 0, 0.8]], (f) => {
    for (const s of [-1, 1]) post(f, s * 0.85, 0, 0.55)
    box(f, [0, 0.62, 0], [2.3, 0.16, 0.7], wood)
    box(f, [0, 1.2, -0.36], [2.3, 0.42, 0.14], wood)
    box(f, [0.35, 0.76, 0], [1.4, 0.14, 0.6], cap)
    box(f, [0, 1.47, -0.36], [2.3, 0.14, 0.24], cap)
  }),
  gear: detail(1.5, [], (f) => {
    // Somebody went for a hot chocolate and left it all standing here.
    const things: [number, number, number, number][] = [[-0.8, 0.26, 1.9, flagRed], [-0.42, 0.26, 1.9, flagRed], [0.25, 0.5, 1.7, flagBlue], [1.05, 0.5, 1.6, light]]
    for (const [x, w, h, kind] of things) box(f, [x, h / 2 - 0.15, 0], [w, h + 0.3, 0.12], kind)
    for (const x of [-1.2, -1.45]) box(f, [x, 0.55, 0.1], [0.1, 1.5, 0.1], bark)
  }),
  sledge: detail(1.4, [], (f) => {
    for (const s of [-1, 1]) box(f, [s * 0.38, 0.14, 0], [0.12, 0.28, 1.9], bark)
    for (const z of [-0.6, 0, 0.6]) box(f, [0, 0.36, z], [1, 0.14, 0.42], flagRed)
    box(f, [0, 0.7, -0.85], [0.8, 0.12, 0.12], bark)
    box(f, [0.1, 0.62, 0.35], [0.7, 0.4, 0.7], wood)
  }),
  stump: detail(1.4, [[0, 0, 0.7]], (f) => {
    f.post(-0.4, 0.62, 0.75, 0.6, bark)
    box(f, [0, 0.66, 0], [0.85, 0.1, 0.85], wood)
    box(f, [0.1, 1.15, 0], [0.12, 1, 0.12], wood)
    box(f, [0.32, 0.8, 0], [0.55, 0.3, 0.14], mountain)
    for (const [x, z] of [[1.1, 0.5], [1.4, -0.3]]) box(f, [x, 0.14, z], [0.7, 0.32, 0.3], wood)
  }),
  friends: detail(1.9, [[-0.6, 0, 0.7], [0.9, 0.3, 0.5]], (f) => {
    // Two small snowmen. One is wearing the other one's hat.
    for (const [x, z, s, hat] of [[-0.6, 0, 1, 2], [0.95, 0.3, 0.68, 0]]) {
      lump(f, [x, 0, z], 0.8 * s, 1.05 * s, cap)
      lump(f, [x, 0.9 * s, z], 0.55 * s, 0.85 * s, cap, 1)
      box(f, [x, 1.36 * s, z + 0.62 * s], [0.13, 0.13, 0.4], accent)
      for (const e of [-1, 1]) box(f, [x + e * 0.2 * s, 1.55 * s, z + 0.5 * s], [0.13, 0.15, 0.1], bark)
      for (let i = 0; i < hat; i++) box(f, [x, 1.8 + i * 0.36, z], [0.62 - i * 0.12, 0.34, 0.62 - i * 0.12], i ? flagRed : flagBlue)
    }
  }),
  hay: detail(4, [[0, 0, 2.5]], (f) => {
    // A hut on stones, so the mice stay out.
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(f, [a * 1.4, 0, b * 1.1], [0.55, 1.5, 0.55], mountain)
    box(f, [0, 1.9, 0], [3.7, 2.4, 3], wood)
    for (const y of [1.3, 2.1]) box(f, [0, y, 0], [3.86, 0.16, 3.16], bark)
    box(f, [0, 1.8, 1.54], [1.15, 1.5, 0.1], bark)
    f.tri([-1.85, 3.1, 1.5], [1.85, 3.1, 1.5], [0, 4.4, 1.5], wood)
    f.tri([1.85, 3.1, -1.5], [-1.85, 3.1, -1.5], [0, 4.4, -1.5], wood)
    gable(f, 2.85, 5, 4.2, 1.7, 0.32)
  }),
  wayside: detail(1.5, [[0, 0, 0.5]], (f) => {
    post(f, 0, 0, 2.6, 0.3)
    box(f, [0, 2, 0.12], [1.1, 0.26, 0.2], bark)
    gable(f, 2.55, 1.7, 0.9, 0.6, 0.16)
    box(f, [0.35, 0.3, 0.5], [0.4, 0.5, 0.4], flagRed)
  }),
  milk: detail(1.7, [[0, 0, 1]], (f) => {
    for (const s of [-1, 1]) post(f, s * 1, 0, 0.8)
    box(f, [0, 0.85, 0], [2.7, 0.18, 1], wood)
    for (const [x, h] of [[-0.8, 0.95], [0, 0.95], [0.75, 0.8]]) {
      box(f, [x, 0.94 + h / 2, 0], [0.52, h, 0.52], mountain)
      box(f, [x, 1.05 + h, 0], [0.34, 0.24, 0.34], cap)
    }
  }),
  lantern: detail(1.4, [[0, 0, 0.6]], (f) => {
    box(f, [0, 0.1, 0], [1, 0.8, 1], mountain)
    box(f, [0, 0.95, 0], [0.42, 1, 0.42], mountain)
    box(f, [0, 1.75, 0], [0.86, 0.66, 0.86], lamp)
    box(f, [0, 2.12, 0], [1.3, 0.2, 1.3], mountain)
    f.skirt(2.2, 0.6, 1, 4, cap, 0, Math.PI / 4)
  }),
  jizo: detail(2.2, [[0, 0, 1.2]], (f) => {
    // Three small stone figures. Somebody knitted them bibs and caps.
    box(f, [0, 0, 0], [3.4, 0.7, 1], mountain)
    for (const [x, s] of [[-1.05, 0.9], [0, 1.1], [1.05, 0.8]]) {
      box(f, [x, 0.35 + 0.5 * s, 0], [0.62 * s, s, 0.5 * s], mountain)
      box(f, [x, 0.35 + 0.68 * s, 0.27 * s], [0.6 * s, 0.4 * s, 0.12], flagRed)
      box(f, [x, 0.35 + 1.22 * s, 0], [0.5 * s, 0.46 * s, 0.48 * s], mountain)
      box(f, [x, 0.35 + 1.52 * s, 0], [0.58 * s, 0.24 * s, 0.56 * s], flagRed)
    }
  }),
  bamboo: detail(4, [-3, -1.5, 0, 1.5, 3].map((z): P => [0, z, 0.45]), (f) => {
    for (let i = 0; i < 9; i++) box(f, [0, 0.6 + (i % 3) * 0.1, -3.2 + i * 0.8], [0.18, 1.8 + (i % 3) * 0.2, 0.34], wood)
    for (const y of [0.55, 1.15]) box(f, [0.14, y, 0], [0.12, 0.16, 7], bark)
  }, true),
  ropes: detail(2.8, [[0, 0, 0.7]], (f) => {
    // A garden tree tied up for the winter: ropes from the top of a pole hold the branches when it snows.
    post(f, 0, 0, 5.4, 0.2)
    f.skirt(0.5, 2.2, 1.7, 5, foliage, 0.2, 0)
    f.skirt(1.7, 1.7, 1.2, 5, cap, 0.3, 0.5)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      const [x, z, u, v] = [Math.cos(a) * 2.3, Math.sin(a) * 2.3, -Math.sin(a) * 0.08, Math.cos(a) * 0.08]
      f.tri([0, 5.2, 0], [x + u, 0.2, z + v], [x - u, 0.2, z - v], bark)
    }
  }),
  barrels: detail(1.9, [[0, 0, 1.1]], (f) => {
    for (const [x, y] of [[-0.95, 0], [0, 0], [0.95, 0], [-0.47, 0.88], [0.47, 0.88]]) {
      box(f, [x, y + 0.38, 0], [0.86, 0.86, 0.86], cap)
      box(f, [x, y + 0.4, 0.44], [0.42, 0.42, 0.06], y ? flagBlue : flagRed)
    }
    box(f, [0, 1.85, 0], [1.9, 0.22, 0.95], cap)
  }),
  ramen: detail(6, [[-1.6, -0.4, 1.9], [1.6, -0.4, 1.9], [5.2, 0.9, 0.9]], (f) => {
    drinks(f, 5.2, 0.9)
    // The hut everybody stops at. The curtain is out, so they're open.
    box(f, [0, 1.3, -1.6], [6.4, 3.6, 0.3], wood)
    for (const s of [-1, 1]) { box(f, [s * 3.1, 1.3, -0.6], [0.3, 3.6, 2.2], wood); post(f, s * 3.1, 1.5, 3.1, 0.3) }
    box(f, [0, 0.55, 0.5], [5.9, 1.6, 0.55], wood)
    box(f, [0, 1.42, 0.62], [6.2, 0.18, 0.95], light)
    box(f, [0, 2.1, -1.4], [5.6, 1.1, 0.1], lamp)
    for (let i = 0; i < 5; i++) box(f, [-2.3 + i * 1.15, 2.55, 1.56], [1.02, 0.85, 0.08], i % 2 ? cap : flagRed)
    for (let i = 0; i < 4; i++) { box(f, [-2.1 + i * 1.4, 0.25, 1.7], [0.14, 0.9, 0.14], bark); box(f, [-2.1 + i * 1.4, 0.75, 1.7], [0.6, 0.16, 0.6], flagRed) }
    for (const [x, kind] of [[-1.6, flagRed], [0.3, flagBlue], [1.7, flagRed]]) box(f, [x, 1.62, 0.6], [0.5, 0.26, 0.5], kind)
    for (const s of [-1, 1]) { box(f, [s * 3.45, 2.2, 1.75], [0.62, 0.86, 0.62], lamp); box(f, [s * 3.45, 2.7, 1.75], [0.4, 0.16, 0.4], bark); box(f, [s * 3.45, 1.7, 1.75], [0.4, 0.16, 0.4], bark) }
    gable(f, 3.1, 8, 5.2, 1.9, 0.4)
    box(f, [2, 5, -0.9], [0.45, 2, 0.45], mountain)
    box(f, [0, 4.1, 2.75], [2.4, 0.95, 0.16], flagRed)
    for (const x of [-0.6, 0, 0.6]) box(f, [x, 4.1, 2.86], [0.34, 0.5, 0.06], cap)
  }),
  cairn: detail(1.4, [[0, 0, 0.8]], (f) => {
    for (const [y, r, h, t] of [[0, 1, 0.75, 0], [0.6, 0.76, 0.6, 1], [1.1, 0.56, 0.52, 2], [1.55, 0.36, 0.45, 3]]) lump(f, [t % 2 ? 0.1 : 0, y, 0], r, h, mountain, t)
    box(f, [0.1, 2, 0], [0.42, 0.16, 0.42], cap)
  }),
  crooked: detail(4.8, FENCE.map((z): P => [0, z, 0.4]), (f) => {
    // Posts the wind has had its way with, and two wires.
    FENCE.forEach((z, i) => { const [a, b] = [0.12 * (i % 3), 0.5 - 0.14 * (i % 2)]; f.tri([a - 0.14, -0.3, z], [a + 0.14, -0.3, z], [b + 0.12, 1.5, z], bark); f.tri([a - 0.14, -0.3, z], [b + 0.12, 1.5, z], [b - 0.12, 1.5, z], bark); f.tri([a, -0.3, z - 0.14], [a, -0.3, z + 0.14], [b, 1.5, z], bark) })
    for (const y of [0.65, 1.15]) box(f, [0.26 + y * 0.12, y, 0], [0.08, 0.08, 8.8], bark)
    for (const z of [-3.3, 1.1]) box(f, [0.4, 0.95, z], [0.1, 0.5, 0.34], z < 0 ? flagRed : light)
  }, true),
  blocks: detail(2.8, [[0, 0, 1.6]], (f) => {
    lump(f, [0, 0, 0], 1.6, 2.4, ice)
    lump(f, [1.7, 0, 0.7], 0.9, 1.3, ice, 1)
    lump(f, [-1.5, 0, 0.9], 0.8, 0.85, ice, 2)
  }),
  sock: detail(1.4, [[0, 0, 0.4]], (f) => {
    // Which way is the wind? Yes.
    post(f, 0, 0, 4.2, 0.22)
    for (let i = 0; i < 4; i++) box(f, [0.55 + i * 0.68, 4 - i * 0.07, 0], [0.68, 0.72 - i * 0.12, 0.72 - i * 0.12], i % 2 ? cap : flagRed)
  }),
  sheep: detail(3.4, [[-1.7, 0.4, 0.8], [1.6, 0.6, 0.8], [0.1, -1.7, 0.8]], (f) => {
    // Nobody told them it's winter.
    for (const [x, z, way] of [[-1.7, 0.4, 1], [1.6, 0.6, 1], [0.1, -1.7, -1]]) {
      for (const a of [-0.4, 0.4]) for (const b of [-0.2, 0.2]) box(f, [x + a, 0.35, z + b], [0.18, 1.1, 0.18], bark)
      lump(f, [x - way * 0.28, 1.05, z], 0.56, 0.8, cap, x)
      lump(f, [x + way * 0.28, 1.1, z], 0.54, 0.82, cap, z)
      box(f, [x + way * 0.9, 1.5, z], [0.46, 0.5, 0.42], bark)
      box(f, [x + way * 0.76, 1.8, z], [0.4, 0.18, 0.48], cap)
      for (const b of [-0.3, 0.3]) box(f, [x + way * 0.8, 1.55, z + b], [0.16, 0.12, 0.24], bark)
    }
  }),
  tent: detail(2.6, [[0, 0, 1.5]], (f) => {
    f.skirt(-0.1, 2, 1.9, 4, accent, 0, Math.PI / 4)
    box(f, [0, 0.55, 1.1], [0.7, 1, 0.12], lamp)
    box(f, [2, 0.5, 0.6], [0.6, 1.1, 0.5], flagBlue)
    box(f, [2, 1.12, 0.6], [0.7, 0.2, 0.6], cap)
  }),
  fish: detail(4.2, [-2.6, 0, 2.6].map((z): P => [0, z, 0.9]), (f) => {
    // Cod, drying. You smell it before you see it.
    for (const z of [-3, 3]) for (const s of [-1, 1]) {
      f.tri([s * 1.3 - 0.13, -0.3, z], [s * 1.3 + 0.13, -0.3, z], [-s * 0.12, 3.3, z], bark)
      f.tri([s * 1.3, -0.3, z - 0.13], [s * 1.3, -0.3, z + 0.13], [-s * 0.12, 3.3, z], bark)
    }
    box(f, [0, 3, 0], [0.2, 0.2, 7], bark)
    box(f, [0, 3.17, 0], [0.3, 0.14, 6.6], cap)
    for (const s of [-1, 1]) { box(f, [s * 0.55, 1.75, 0], [0.16, 0.16, 7], bark); for (let i = 0; i < 7; i++) box(f, [s * 0.55, 1.28, -2.55 + i * 0.85], [0.16, 0.8 + (i % 2) * 0.16, 0.36], i % 3 ? mountain : cap) }
  }, true),
  post: detail(1.8, [[0, 0, 0.9]], (f) => {
    // Four letterboxes. The nearest house is an hour away.
    for (const s of [-1, 1]) post(f, s * 1, 0, 1.1)
    box(f, [0, 1.05, 0], [3, 0.16, 0.4], bark)
    ;[flagRed, flagBlue, light, accent].forEach((kind, i) => { box(f, [-1.12 + i * 0.75, 1.42, 0], [0.6, 0.58, 0.7], kind); box(f, [-1.12 + i * 0.75, 1.52, 0.37], [0.36, 0.1, 0.06], bark) })
    box(f, [0, 1.8, 0], [3, 0.2, 0.85], cap)
  }),
  hull: detail(3.4, [[0, -1.2, 1.2], [0, 1.2, 1.2]], (f) => {
    // A boat turned over for the winter.
    const [low, top] = [1.15, 1.35]
    for (const s of [-1, 1]) {
      const [a, b, c, e]: P[] = [[s * low, 0, 1.7], [s * low, 0, -1.7], [0, top, -1.9], [0, top, 1.9]]
      const [u, v]: P[] = [[0, 0.5, 3], [0, 0.5, -3]]
      f.tri(a, b, c, flagBlue); f.tri(a, c, e, flagBlue); f.tri(a, e, u, flagBlue); f.tri(b, v, c, flagBlue)
      box(f, [s * 1.2, 0.12, 0], [0.12, 0.26, 3.4], cap)
    }
    box(f, [0, top - 0.02, 0], [0.5, 0.16, 3], cap)
    box(f, [1.9, 0.2, 0.3], [0.2, 0.14, 2.6], wood)
  }),
  rune: detail(1.6, [[0, 0, 0.9]], (f) => {
    // It says: snow again.
    box(f, [0, 1.3, 0], [1.5, 3.2, 0.6], mountain)
    f.tri([-0.75, 2.9, 0.3], [0.75, 2.9, 0.3], [0.1, 3.6, 0], mountain)
    for (const [x, y, w, h] of [[-0.4, 2.2, 0.13, 0.8], [-0.22, 2.4, 0.3, 0.13], [0.1, 2.2, 0.13, 0.8], [0.42, 2.1, 0.13, 0.6], [-0.1, 1.45, 0.9, 0.13], [-0.35, 1.05, 0.13, 0.6], [0.25, 1.05, 0.13, 0.6]]) box(f, [x, y, 0.32], [w, h, 0.06], flagRed)
    box(f, [0.05, 0, 0.2], [2.1, 0.6, 1.2], cap)
  }),
  troll: detail(2.6, [[0, 0, 1.5]], (f) => {
    // Only a rock. Don't wake it.
    lump(f, [0, 0, 0], 1.7, 2.5, mountain)
    lump(f, [0, 1.75, -0.1], 1.25, 0.95, foliage, 0.6)
    lump(f, [0, 0.75, 1.5], 0.42, 0.75, mountain, 1)
    for (const s of [-1, 1]) { box(f, [s * 0.55, 1.72, 1.36], [0.5, 0.15, 0.3], foliage); box(f, [s * 0.52, 1.46, 1.4], [0.26, 0.26, 0.3], cap); box(f, [s * 0.47, 1.43, 1.56], [0.12, 0.14, 0.06], bark); lump(f, [s * 1.75, 0.6, 0.1], 0.36, 0.8, mountain, s) }
    box(f, [0, 0.55, 1.62], [1.3, 0.14, 0.4], bark)
  }),
} satisfies Record<string, Detail>
export type DetailKind = keyof typeof DETAILS
export interface Standing { kind: DetailKind; x: number; z: number; turn: number }

/** The hard spots of something standing there. */
export const hardOf = ({ kind, x, z, turn }: Standing) => (DETAILS[kind].hard as P[]).map(([a, b, r]) => ({ x: x + a * Math.cos(turn) + b * Math.sin(turn), z: z + b * Math.cos(turn) - a * Math.sin(turn), r }))
export function buildDetail(f: Facets, { kind, x, z, turn }: Standing) {
  const it: Detail = DETAILS[kind]
  it.draw(new Placed(f, x, z, turn, !!it.follow))
}

/** What you pass on each mountain: how often, and between which metres below the summit. The village begins at 3200. */
export const WAYSIDE: Record<PlaceId, [kind: DetailKind, often: number, from: number, to: number][]> = {
  alps: [['rocks', 3, 0, 2700], ['fence', 5, 520, 9999], ['woodpile', 3, 560, 9999], ['bench', 3, 200, 9999], ['gear', 2, 60, 9999], ['sledge', 2, 900, 9999], ['stump', 3, 620, 3150], ['friends', 1, 1300, 9999], ['hay', 3, 560, 3150], ['wayside', 2, 120, 3150], ['milk', 2, 1500, 9999]],
  japan: [['rocks', 2, 0, 2700], ['lantern', 5, 60, 9999], ['jizo', 3, 250, 9999], ['bamboo', 4, 560, 9999], ['ropes', 4, 620, 9999], ['barrels', 2, 1300, 9999], ['bench', 1.5, 200, 9999], ['gear', 1, 60, 9999], ['friends', 1, 1300, 9999], ['stump', 1, 620, 3150]],
  patagonia: [['rocks', 3, 0, 2700], ['cairn', 4, 0, 3150], ['crooked', 5, 300, 9999], ['blocks', 4, 40, 2700], ['sock', 1.6, 60, 9999], ['sheep', 3, 1300, 9999], ['tent', 1.4, 200, 3150], ['woodpile', 2, 700, 9999], ['gear', 1, 60, 9999], ['bench', 1, 700, 9999]],
  norway: [['rocks', 2, 0, 2700], ['fish', 4, 1500, 9999], ['post', 2, 560, 9999], ['hull', 3, 900, 9999], ['rune', 2, 60, 3150], ['troll', 2, 400, 3150], ['cairn', 2, 0, 700], ['fence', 3, 560, 9999], ['woodpile', 3, 560, 9999], ['sledge', 2, 560, 9999], ['stump', 1, 620, 3150], ['gear', 1, 60, 9999], ['friends', 1, 1300, 9999]],
}
/** Where one thing always stands, by metres below the summit. */
export const ALWAYS: Partial<Record<PlaceId, [DetailKind, number][]>> = { japan: [['ramen', 760], ['ramen', 2660], ['ramen', 3270]] }
