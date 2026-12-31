import { Group } from 'three'
import type { TimeId } from '../look/palettes'
import { paletteFor } from '../look/places'
import { Body } from '../mascot/body'
import type { Actor, Look, Pose } from '../rider/pose'
import { Rider } from '../rider/rider'
import { worldUniforms } from '../world/materials'
import { Stage } from '../world/stage'
import { pathX, setMountain } from '../world/terrain'
import { saveSheet } from './lookSheet'
import { FILMS, FPS, framesOf, gazing, hand, isPetting, PETTING, TILTS, WAYS, wayOf, type Petting } from './kitPoses'
import { seated, settleBy, wornBefore } from './wallCast'

/** Game pixels, screen pixels for each, and how far down the run you sit: the same picture as /lab?sheet=wall. */
const [W, H, SCALE, SEAT] = [480, 311, 6, 1700]
/** Characters sit on a grid of whole 3 x 3 screen pixels, everything else that moves on whole game pixels. Their shadows have round dots in them. */
const FINE = 3
/** Seconds until every cabin is where the next one was, and pictures of that a second. */
const [LIFT, LIFT_FPS] = [26, 12]
/** Close enough to be petted: metres to your side, and behind. */
const CLOSE = { chicco: [-0.98, 0.05], aki: [1.1, 0.1] } as const
/** Where the three of them and their shadows can be, in screen pixels: left, top, width, height. */
const NEAR = [780, 1158, 1500, 708] as const
/** The size of a patch of the ground, in game pixels. */
const PATCH = 24
type Who = 'rider' | 'chicco' | 'aki'
const WHO: Who[] = ['chicco', 'rider', 'aki']
/** The number of a picture, and its left, top, width and height in screen pixels. */
type Piece = [number, number, number, number, number]
interface Frame { body: Piece | null; shade: Piece | null }

/** The three of them, held still in any way, together or one at a time, with or without a body or a shadow. */
class Cast implements Actor {
  readonly root = new Group()
  readonly rider = new Rider()
  private bodies = { chicco: new Body('chicco'), aki: new Body('aki') }
  private roots: Record<Who, Group> = { rider: new Group(), chicco: new Group(), aki: new Group() }
  readonly you = { chicco: 0, aki: 0 }
  private clock = 0
  constructor(private pose: Pose) {
    this.roots.rider.add(this.rider.root)
    for (const w of ['chicco', 'aki'] as const) {
      this.roots[w].add(this.bodies[w].mesh)
      this.you[w] = settleBy(this.roots[w], pose, CLOSE[w][0], CLOSE[w][1])
    }
    this.root.add(...WHO.map((w) => this.roots[w]))
  }
  get ride() { return this.rider.ride }
  get glows() { return false }
  wear(o: Parameters<Rider['wear']>[0]) { this.rider.wear(o) }
  update() {}
  prints(pose: Pose) { return this.roots.rider.visible && this.shaded ? this.rider.prints(pose) : [] }
  private shaded = true
  /** Long enough for hair and cords to hang still. */
  sit(look: Look, arm = false) { for (let i = 0; i < 90; i++) this.rider.update((this.clock += 1 / 30), { ...this.pose, look, take: { look: arm ? 2 : look.x > 0 ? 2 : 0 } }) }
  /** Petting one of them, one picture after the other: cords and hair go on moving. */
  reach(who: 'chicco' | 'aki', film: Petting, k: number, steps = 1) {
    const { on, nape, chin, off, rub } = hand(who, film, k)
    this.bodies[who].pose(FILMS[who][film].at(k, this.you[who]))
    const body = this.bodies[who]
    const side = who === 'aki' ? 1 : -1
    const at = body.spot('head', rub[0] + (who === 'chicco' ? 0.11 : 0), who === 'chicco' ? 0.12 : 0.17, 0.03 + rub[1]).lerp(body.spot('head', 0, 0.05, 0.19), nape).lerp(body.spot('head', 0, -0.2, -0.12 + rub[1]), chin)
    // Round the cheek on your side, not through the head.
    at.x -= side * Math.sin(Math.PI * chin) * 0.12
    const look = { x: side * 0.7 * on, y: 0.6 - 0.95 * on }
    for (let i = 0; i < steps; i++) this.rider.update((this.clock += 1 / FPS), { ...this.pose, look, take: { look: side > 0 ? 2 : 0 }, stroke: { hand: side > 0 ? 1 : 0, x: at.x, y: at.y + off * 0.1, z: at.z, k: on } })
  }
  hold(who: 'chicco' | 'aki', film: string | null, a: number, b = 0) { this.bodies[who].pose(film ? FILMS[who][film].at(a / FPS, this.you[who]) : gazing(who, this.you[who], a, b)) }
  show(who: Who[], body = true, shade = true) {
    this.shaded = shade
    for (const w of WHO) {
      this.roots[w].visible = who.includes(w)
      this.roots[w].traverse((o) => {
        const own: number = (o.userData.kit ??= o.layers.mask)
        o.layers.mask = own & ~((body ? 0 : 2) | (shade ? 0 : 4))
      })
    }
  }
}

/** Every picture once, however often it is needed. */
class Pack {
  private parts: Blob[] = []
  private known = new Map<string, number>()
  readonly index: [number, number][] = []
  private at = 0
  async add(blob: Blob) {
    const bytes = await blob.arrayBuffer()
    const key = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].join()
    const had = this.known.get(key)
    if (had !== undefined) return had
    this.known.set(key, this.index.length)
    this.index.push([this.at, blob.size])
    this.parts.push(blob)
    this.at += blob.size
    return this.index.length - 1
  }
  /** The length of the list, the list, and then all pictures one after the other. */
  done(list: object) {
    const head = new TextEncoder().encode(JSON.stringify({ ...list, blobs: this.index }))
    return new Blob([new Uint32Array([head.length]), head, ...this.parts])
  }
}

const canvasOf = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
const png = (c: HTMLCanvasElement) => new Promise<Blob>((r) => c.toBlob((b) => r(b!)))

/** /lab?sheet=kit: everything the interactive wallpaper needs, as pictures in one file for each light, sheets/wall-night.kit and so on. &only=night for one,
    so three tabs can share the work.
    The app only ever swaps small pictures, so nothing has to be drawn in 3D while it runs. */
export async function kitSheet(app: HTMLElement, params: URLSearchParams) {
  // The ground is Norway's only once a stage has gone there, and the seats go by the ground.
  setMountain('norway')
  const pose = { ...seated(pathX(-SEAT), -SEAT), look: { x: 0, y: 0 } }
  // A pack for every light.
  let pack = new Pack()
  const own = canvasOf(1, 1)
  const cast = new Cast(pose)
  cast.wear(await wornBefore())
  const stage = new Stage(own, 1, cast)
  stage.loop = LIFT
  stage.setPlace('norway')
  stage.setSize(W, H, SCALE)
  stage.shift(0, -0.09)
  app.append(own)
  own.style.width = '100%'
  const work = canvasOf(NEAR[2], NEAR[3])
  const g = work.getContext('2d', { willReadFrequently: true })!
  const small = canvasOf(W, H)
  const s = small.getContext('2d', { willReadFrequently: true })!
  s.imageSmoothingEnabled = false
  /** The part with the characters, at full size; and everything, one pixel for each game pixel. */
  const near = () => { g.drawImage(own, -NEAR[0], -NEAR[1]); return g.getImageData(0, 0, NEAR[2], NEAR[3]) }
  const far = () => { s.drawImage(own, 0, 0, W * SCALE, H * SCALE, 0, 0, W, H); return s.getImageData(0, 0, W, H) }

  /** What is different from the empty place, cut out as small as it goes. Every cell by its middle. */
  async function cut(now: ImageData, empty: ImageData, cell: number, [left, top]: readonly number[], scale = 1): Promise<Piece | null> {
    const [w, h] = [Math.floor(now.width / cell), Math.floor(now.height / cell)]
    const [a, b] = [new Uint32Array(now.data.buffer), new Uint32Array(empty.data.buffer)]
    const out = new Uint32Array(w * h)
    let [x0, y0, x1, y1] = [w, h, -1, -1]
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * cell + (cell >> 1)) * now.width + x * cell + (cell >> 1)
      if (a[i] === b[i]) continue
      out[y * w + x] = a[i]
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
    }
    if (x1 < 0) return null
    const c = canvasOf(x1 - x0 + 1, y1 - y0 + 1)
    c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(out.buffer), w, h), -x0, -y0)
    const k = cell * scale
    return [await pack.add(await png(c)), left + x0 * k, top + y0 * k, c.width * k, c.height * k]
  }

  /** The empty place: one small picture of whole game pixels, and on top only the patches with round dots. Unpacked, that is a quarter of one big picture. */
  async function split(): Promise<Piece[]> {
    const [w, h] = [W * SCALE, H * SCALE]
    const whole = canvasOf(w, h)
    const f = whole.getContext('2d', { willReadFrequently: true })!
    f.drawImage(own, 0, 0)
    const a = new Uint32Array(f.getImageData(0, 0, w, h).data.buffer)
    const plain = new Uint32Array(W * H)
    for (let i = 0; i < plain.length; i++) plain[i] = a[Math.floor(i / W) * SCALE * w + (i % W) * SCALE]
    const base = canvasOf(W, H)
    base.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(plain.buffer), W, H), 0, 0)
    const out: Piece[] = [[await pack.add(await png(base)), 0, 0, w, h]]
    for (let top = 0; top < H; top += PATCH) for (let left = 0; left < W; left += PATCH) {
      let [x0, y0, x1, y1] = [W, H, -1, -1]
      for (let y = top * SCALE; y < Math.min(H, top + PATCH) * SCALE; y++) for (let x = left * SCALE; x < Math.min(W, left + PATCH) * SCALE; x++) {
        const [gx, gy] = [Math.floor(x / SCALE), Math.floor(y / SCALE)]
        if (a[y * w + x] === plain[gy * W + gx]) continue
        x0 = Math.min(x0, gx); x1 = Math.max(x1, gx); y0 = Math.min(y0, gy); y1 = Math.max(y1, gy)
      }
      if (x1 < 0) continue
      const c = canvasOf((x1 - x0 + 1) * SCALE, (y1 - y0 + 1) * SCALE)
      c.getContext('2d')!.drawImage(whole, -x0 * SCALE, -y0 * SCALE)
      out.push([await pack.add(await png(c)), x0 * SCALE, y0 * SCALE, c.width, c.height])
    }
    return out
  }

  const draw = (t = 0) => stage.render(t, pose)
  // The far ground, the trees and the towers come bit by bit.
  for (let i = 0; i < 60; i++) draw(i / 30)
  // The real thing, to hold the app's own picture against.
  if (params.has('full')) {
    for (const [i, one] of params.get('full')!.split(';').entries()) {
      const [time, a, b, t, aurora, chicco, aki] = one.split(',')
      stage.setTime(time as TimeId)
      if (!Number(aurora)) worldUniforms.uAurora.value = 0
      stage.loop = 0
      cast.sit({ x: wayOf(Number(a)), y: [0.6, 0.05, -0.45][Number(b)] })
      for (const [who, film] of [['chicco', chicco], ['aki', aki]] as const) { const [name, n] = (film ?? '').split('.'); cast.hold(who, name || null, n ? Number(n) : Number(a), Number(b)); if (isPetting(name)) cast.reach(who, name, Number(n) / FPS, 60) }
      cast.show(WHO)
      stage.loop = LIFT
      for (let n = 0; n < 3; n++) draw(Number(t))
      await saveSheet(own, `kit-full-${i}`)
    }
    document.title = 'done'
    return
  }
  const only = params.get('only')
  let told = ''
  for (const time of ['day', 'golden', 'night'] as TimeId[]) {
    if (only && only !== time) continue
    pack = new Pack()
    stage.setTime(time)
    worldUniforms.uAurora.value = 0
    stage.cabins = false
    cast.show([])
    for (let i = 0; i < 3; i++) draw()
    const [empty, all] = [near(), far()]
    const back = await split()

    // Drawn at once, packed later: packing one by one takes a hidden tab for ever.
    const frame = async (who: Who, shade = true): Promise<Frame> => {
      cast.show([who], true, false); draw()
      const body = cut(near(), empty, FINE, NEAR)
      if (!shade) return { body: await body, shade: null }
      cast.show([who], false, true); draw()
      const dark = cut(near(), empty, 1, NEAR)
      return { body: await body, shade: await dark }
    }
    const people: Record<string, Record<string, Frame[]>> = {}
    for (const who of WHO) {
      document.title = `drawing ${who}, ${time}`
      const films: Record<string, Frame[]> = {}
      let row: Promise<Frame>[] = []
      const done = async (name: string) => { films[name] = await Promise.all(row); row = [] }
      for (let b = 0; b < TILTS; b++) for (let a = 0; a < WAYS; a++) {
        if (who === 'rider') cast.sit({ x: wayOf(a), y: [0.6, 0.05, -0.45][b] })
        else cast.hold(who, null, a, b)
        row.push(frame(who, a === WAYS >> 1 && b === 0))
      }
      await done('look')
      // A turning head hardly changes the shadow, so there is one for all.
      const shade = films.look.find((f) => f.shade)!.shade
      for (const f of films.look) f.shade = shade
      if (who === 'rider') {
        for (let i = 0; i < 16; i++) { cast.sit({ x: (-0.75 * i) / 15, y: 0.6 }, true); row.push(frame(who)) }
        await done('point')
        for (const pet of ['chicco', 'aki'] as const) {
          cast.sit({ x: 0, y: 0.6 })
          for (const film of ['hello', 'stroke', 'bye'] as const) {
            const n = framesOf({ seconds: PETTING[pet][film] })
            // The second round, so that one ends where the next begins.
            if (film === 'stroke') for (let i = 0; i < n; i++) cast.reach(pet, film, i / FPS)
            for (let i = 0; i < n; i++) { cast.reach(pet, film, i / FPS); row.push(frame(who)) }
            await done(`${film} ${pet}`)
          }
        }
      } else for (const [name, film] of Object.entries(FILMS[who])) {
        for (let i = 0; i < framesOf(film); i++) { cast.hold(who, name, i); row.push(frame(who)) }
        await done(name)
      }
      people[who] = films
    }

    document.title = `drawing the lift, ${time}`
    cast.show([])
    stage.cabins = true
    const cabins: Promise<Piece | null>[] = []
    for (let i = 0; i < LIFT * LIFT_FPS; i++) { draw(i / LIFT_FPS); cabins.push(cut(far(), all, 1, [0, 0], SCALE)) }
    const lift = await Promise.all(cabins)
    stage.cabins = false

    // Where there is sky, and which way that is. A sun as big as the sky colours exactly that.
    let sky: object | null = null
    if (time === 'night') {
      const size = worldUniforms.uDiscSize.value
      worldUniforms.uDiscSize.value = -2
      draw()
      const full = new Uint32Array(far().data.buffer)
      worldUniforms.uDiscSize.value = size
      const sun = full[W * 2 + W / 2]
      let rows = 0
      for (let i = 0; i < full.length; i++) if (full[i] === sun) rows = Math.floor(i / W) + 1
      const [mask, ways] = [new Uint8Array(W * rows), new Float32Array(W * rows * 2)]
      for (let y = 0; y < rows; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x
        mask[i] = full[i] === sun ? 1 : 0
        const [dx, dy, dz] = stage.ray((x + 0.5) / W, (y + 0.5) / H)
        ways[i * 2] = Math.atan2(dx, -dz)
        ways[i * 2 + 1] = dy
      }
      const [veil, edge] = paletteFor('norway', 'night').surfaces.accent
      sky = { rows, mask: await pack.add(new Blob([mask])), ways: await pack.add(new Blob([ways])), veil, edge }
    }
    const kit = pack.done({ width: W * SCALE, height: H * SCALE, scale: SCALE, fps: FPS, ways: WAYS, tilts: TILTS, liftFps: LIFT_FPS, light: { back, people, lift, sky } })
    await fetch(`/__sheet?name=wall-${time}&as=kit`, { method: 'POST', body: kit })
    told += ` ${time} ${pack.index.length} pictures, ${(kit.size / 1e6).toFixed(1)} MB;`
  }
  document.title = `done,${told}`
}
