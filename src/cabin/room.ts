import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3, type BufferGeometry, type Material } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { TimeId } from '../look/palettes'
import type { PlaceId } from '../look/places'
import type { Act } from '../mascot/acts'
import { Body } from '../mascot/body'
import { mix, type Stand } from '../mascot/joints'
import { stand } from '../mascot/pets'
import { Preview, snowy } from '../rider/preview'
import type { Outfit } from '../rider/rider'
import type { Mood } from '../sound/tracks'
import { boxes, Cabinet, picture, SCALE, solid, TOP } from './cabinet'
import { Kit } from './kit'
import { Pane } from './pane'
import { ACROSS, DOWN } from './size'
import { Wall, type Hang } from './wall'

const TAN = Math.tan((17 * Math.PI) / 180)
const { sin, PI, max, min, round } = Math
/** How high you look from, and where the wall is. */
const [EYE, WALL] = [2.35, -0.62]
const BLEND = 0.4

/** What goes on in the room right now. */
export interface Scene { plays: string | null; song: Mood; suits: (id: string) => boolean; heard: number; still: boolean }

/** The inside of a cabin: the record cabinet, a window on the mountain, and Chicco. Pure drawing. */
export class Room {
  readonly cabinet = new Cabinet()
  private world = new Group()
  private view: Preview
  private pane = new Pane()
  private glass: Mesh<BufferGeometry, MeshBasicMaterial>
  private frame: Mesh<BufferGeometry, Material>
  private window = new Group()
  private wall = new Wall()
  private kit = new Kit()
  private body = new Body('chicco')
  private dog = new Group()
  private act: Act = 'sit'
  private since = -20
  private was: Stand | null = null
  private now: Stand | null = null
  private last = 0
  private eye = new Vector3()
  private shift = 0

  constructor(canvas: HTMLCanvasElement) {
    this.view = new Preview(canvas, 2, 2, { root: this.world, ride: 'board', wear() {}, update() {}, prints: () => [] })
    const add = (g: BufferGeometry, m: Material, to: Group = this.world) => { const mesh = new Mesh(g, m); to.add(mesh); return mesh }
    const flat = (c: string) => snowy(c, c)
    // Planks: three browns in turn, a dark line between them.
    const planks = (n: number, make: (i: number) => BufferGeometry) => [0, 1, 2].map((k) => mergeGeometries([...Array(n).keys()].filter((i) => (i * 7) % 3 === k).map(make)))
    planks(15, (i) => new PlaneGeometry(14, 0.26).translate(0, 0.14 + i * 0.28, WALL)).forEach((g, k) => add(g, flat(['#8a5344', '#824c40', '#915a48'][k])))
    add(new PlaneGeometry(14, 5).translate(0, 2, WALL - 0.02), flat('#6a3b36'))
    planks(24, (i) => new PlaneGeometry(0.53, 8).rotateX(-PI / 2).translate((i - 12) * 0.56, 0, 3)).forEach((g, k) => add(g, flat(['#b87850', '#b0704b', '#c08056'][k])))
    add(new PlaneGeometry(16, 9).rotateX(-PI / 2).translate(0, -0.02, 3), flat('#8d5640'))
    add(new BoxGeometry(14, 0.16, 0.05).translate(0, 0.08, WALL + 0.03), flat('#5a3330'))
    const rug = (r: number, c: string, y: number) => add(new CylinderGeometry(r, r, 0.01, 32).scale(1.5, 1, 0.62).translate(0, y, 0), flat(c), this.dog)
    rug(0.62, '#474b8c', 0.006); rug(0.52, '#fff3dd', 0.012); rug(0.42, '#474b8c', 0.018)
    // Under the cabinet it is darker.
    add(new PlaneGeometry(2.5, 0.62).rotateX(-PI / 2).translate(0, 0.004, -0.26), flat('#7b4a3a'))

    this.glass = new Mesh<BufferGeometry, MeshBasicMaterial>(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: picture(this.pane.canvas) }))
    this.frame = new Mesh<BufferGeometry, Material>(undefined, solid('#e2a06a', '#c07a4c'))
    this.window.add(this.glass, this.frame)
    this.world.add(this.window, this.wall.root)
    this.world.add(this.cabinet.root, this.kit.root)

    this.dog.add(this.body.mesh)
    this.body.mesh.rotation.y = PI + 0.35
    this.world.add(this.dog)
  }

  /** bar: how much of the top the menu covers. Returns where each place on the shelves is, and the player, in game pixels: left, top, width, height. */
  size(w: number, h: number, bar: number) {
    this.view.size(w, h)
    // Theirs has to fit somewhere: by the wall, else along the foot of the cabinet.
    const wall = w >= 200
    this.kit.place(wall)
    const far = h / (2 * TAN * SCALE)
    const floor = round(h * 0.16)
    // The cabinet stands as far right as it can, so the window has the rest of the wall to itself.
    const right = wall ? 1.98 : 1.22
    const left = right - w / SCALE
    this.eye.set((left + right) / 2, EYE, 0.02 + far)
    const top = (h - floor - bar) / SCALE
    const free = -1.18 - left
    // Things on the wall are further away, so a little larger: their pixels stay whole too.
    const k = (this.eye.z - WALL - 0.03) / far
    const hang: Hang = (o, x, y, wide, high, size = true) => {
      const [px, py] = [round((x - left) * SCALE - wide / 2) + wide / 2, round(y * SCALE - high / 2) + high / 2]
      o.position.set(this.eye.x + (left + px / SCALE - this.eye.x) * k, EYE + (py / SCALE - EYE) * k, WALL + 0.03)
      if (size) o.scale.set((wide / SCALE) * k, (high / SCALE) * k, k)
    }
    // Above Chicco, below the lights.
    const wide = max(26, min(56, round((free - 0.34) * SCALE)))
    const high = max(30, min(50, round((top - 1.7) * SCALE)))
    const low = max(1.36, (1.66 + top - 0.4 - high / SCALE) / 2)
    if (this.pane.size(wide, high)) { this.glass.material.map!.dispose(); this.glass.material.map!.needsUpdate = true; this.build(wide / SCALE, high / SCALE) }
    hang(this.window, left + free / 2, low + high / SCALE / 2, wide, high, false)
    this.window.scale.setScalar(k)
    this.wall.place(hang, left, -1.1, right, 2.26, top, w)
    this.dog.position.set(min(-1.62, left + free / 2), 0, 0.35)
    // Looking straight ahead keeps every cover a true square. The picture is moved instead of the head.
    this.shift = round(EYE * SCALE - h / 2 + floor)
    const px = (x: number, y: number) => [w / 2 + (x - this.eye.x) * SCALE, h / 2 - (y - EYE) * SCALE - this.shift]
    const box = (x: number, y: number, wide: number, high: number) => { const [a, b] = px(x, y); return [round(a - (wide * SCALE) / 2), round(b - (high * SCALE) / 2), round(wide * SCALE), round(high * SCALE)] }
    return { places: [...Array(ACROSS * DOWN).keys()].map((i) => box(...this.cabinet.slot(i), 0.54, 0.56)), player: box(-0.22, TOP + 0.34, 0.76, 0.68) }
  }

  private build(w: number, h: number) {
    this.glass.geometry.dispose(); this.frame.geometry.dispose()
    this.glass.geometry = new PlaneGeometry(w, h)
    this.frame.geometry = boxes([[w + 0.16, 0.08, 0.06, 0, h / 2 + 0.04, 0], [w + 0.22, 0.08, 0.12, 0, -h / 2 - 0.04, 0.02], [0.08, h, 0.06, -w / 2 - 0.04, 0, 0], [0.08, h, 0.06, w / 2 + 0.04, 0, 0], [0.04, h, 0.04, round(w * -0.16 * SCALE) / SCALE, 0, 0.01]])
  }

  /** What you see through the window: the mountain the player is on. */
  look(place: PlaceId, time: TimeId, snowing: boolean) { this.pane.look(place, time, snowing) }
  /** What stands by the wall is theirs. */
  wear(outfit: Outfit) { this.kit.wear(outfit) }

  draw(t: number, { plays, song, suits, heard, still }: Scene) {
    const dt = min(0.1, max(0, t - this.last))
    this.last = t
    if (this.pane.step(still ? 1 : t)) this.glass.material.map!.needsUpdate = true
    this.cabinet.step(dt, plays, suits, heard, still)
    // Every other bulb, changing places slowly.
    this.wall.step(plays ? (still ? 0 : Math.floor(t / 0.9) % 2) : -1, still)
    // Asleep to the slow ones, all ears for the loud ones.
    const act: Act = plays && song === 'calm' ? 'sleep' : plays && song === 'ride' && t % 11 < 6.5 ? 'ask' : 'sit'
    if (act !== this.act) Object.assign(this, { act, since: t, was: this.now })
    const next = stand(this.act, still ? 3 : t - this.since, { t, you: 0.5 })
    this.now = this.was && !still ? mix(this.was, next, min(1, (t - this.since) / BLEND)) : next
    if (plays && this.act === 'sit') this.now = { ...this.now, tilt: this.now.tilt + sin(t * 3.4) * 0.12 }
    this.body.pose(this.now)
    const { width, height } = this.view.canvas
    if (width && height) this.view.stage(this.eye, new Vector3(this.eye.x, EYE, -10), 0, this.shift / height)
  }
}
