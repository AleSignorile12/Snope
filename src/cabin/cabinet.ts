import { BoxGeometry, CanvasTexture, CircleGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, NearestFilter, NoColorSpace, PlaneGeometry, type BufferGeometry, type Material, type ShaderMaterial } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { snowy } from '../rider/preview'
import { COVER, coverOf, paintCover } from './covers'
import { ACROSS, DOWN } from './size'

/** Game pixels in one metre, at the front of the cabinet. Covers are drawn there one to one, so they stay sharp. */
export const SCALE = 50
const SIZE = COVER / SCALE
const PITCH = SIZE + 0.08
const ROOM = SIZE + 0.1
const BOARD = 0.08
const LEGS = 0.12
const WIDE = PITCH * ACROSS + 0.12
const DEEP = 0.46
export const TOP = LEGS + BOARD * (DOWN + 1) + ROOM * DOWN
const DISC = 0.27

type Box = [w: number, h: number, d: number, x: number, y: number, z: number]
export const boxes = (list: Box[]) => mergeGeometries(list.map(([w, h, d, x, y, z]) => new BoxGeometry(w, h, d).translate(x, y, z)))
/** Two flat tones and a dark outline, as everything has that you could pick up. */
export const solid = (lit: string, shaded: string) => {
  const m = snowy(lit, shaded) as ShaderMaterial
  m.fragmentShader = m.fragmentShader.replace('4.0 / 255.0', '1.0')
  return m
}
export const picture = (canvas: HTMLCanvasElement) => {
  const map = new CanvasTexture(canvas)
  map.minFilter = map.magFilter = NearestFilter
  map.generateMipmaps = false
  map.colorSpace = NoColorSpace
  return map
}
/** Goes most of the way there, the same at any frame rate. */
const near = (a: number, b: number, dt: number, fast = 9) => (Math.abs(b - a) < 0.004 ? b : a + (b - a) * (1 - Math.exp(-fast * dt)))

interface Sleeve { id: string; card: Mesh; disc: Mesh; art: HTMLCanvasElement }

/** A cabinet full of records with a player on top. Knows nothing of the room it stands in, so any cabin can have one. */
export class Cabinet {
  readonly root = new Group()
  private sleeves: Sleeve[] = []
  private platter = new Group()
  private label: ShaderMaterial
  private arm = new Group()
  private cones: Mesh[] = []
  private level = 0
  /** Peeks out while somebody points at it. */
  held: string | null = null
  /** Somebody points at a mood: the records it plays come up, the others wait in the dark. */
  peek = false

  constructor() {
    const wood = solid('#d08a58', '#a4593a')
    const dark = solid('#5a3330', '#3d2430')
    const ink = solid('#3a3164', '#1c1533')
    const cream = solid('#ffffff', '#fff3dd')
    const add = (g: BufferGeometry, m: Material, to: Group = this.root) => { const mesh = new Mesh(g, m); to.add(mesh); return mesh }
    const back = -DEEP / 2
    const rows = [...Array(DOWN + 1)].map((_, i): Box => [WIDE, BOARD, DEEP, 0, LEGS + BOARD / 2 + i * (ROOM + BOARD), back])
    const tall = TOP - LEGS
    add(boxes([...rows, [0.06, tall, DEEP, -WIDE / 2 + 0.03, LEGS + tall / 2, back], [0.06, tall, DEEP, WIDE / 2 - 0.03, LEGS + tall / 2, back], ...[-1, 1].map((s): Box => [0.1, LEGS, DEEP - 0.1, s * (WIDE / 2 - 0.2), LEGS / 2, back])]), wood)
    add(boxes([[WIDE - 0.08, tall - 0.04, 0.02, 0, LEGS + tall / 2, -DEEP + 0.02]]), dark)

    // The player stands up straight, so you see the record turn. Speakers on both sides.
    add(boxes([[0.76, 0.68, 0.2, -0.22, TOP + 0.34, -0.14]]), wood)
    add(boxes([[0.68, 0.6, 0.02, -0.22, TOP + 0.34, -0.035]]), cream)
    this.platter.position.set(-0.25, TOP + 0.34, -0.01)
    this.root.add(this.platter)
    this.label = solid('#e0483e', '#e0483e')
    const flat = (r: number, z: number, to: string | Material) => add(new CylinderGeometry(r, r, 0.01, 28).rotateX(Math.PI / 2).translate(0, 0, z), typeof to === 'string' ? solid(to, to) : to, this.platter)
    flat(DISC, 0, '#1c1533'); flat(DISC * 0.82, 0.004, '#3a3164'); flat(DISC * 0.72, 0.008, '#1c1533'); flat(DISC * 0.4, 0.012, this.label)
    // Without these you couldn't tell that it turns.
    add(boxes([[0.05, 0.05, 0.01, 0.05, 0.02, 0.02]]), cream, this.platter)
    add(boxes([[0.05, 0.02, 0.01, 0.19, 0, 0.02], [0.05, 0.02, 0.01, -0.19, 0, 0.02]]), solid('#474b8c', '#474b8c'), this.platter)
    this.arm.position.set(0.09, TOP + 0.6, 0.03)
    add(boxes([[0.07, 0.07, 0.04, 0, 0, 0], [0.025, 0.34, 0.02, 0, -0.17, 0], [0.05, 0.07, 0.03, 0, -0.36, 0]]), ink, this.arm)
    this.root.add(this.arm)
    for (const x of [-1, 1]) {
      const at = x * (WIDE / 2 - 0.23)
      add(boxes([[0.38, 0.56, 0.26, at, TOP + 0.28, -0.16]]), dark)
      for (const [y, r] of [[0.19, 0.12], [0.43, 0.065]]) {
        const cone = add(new CylinderGeometry(r * 0.75, r, 0.03, 16).rotateX(Math.PI / 2), cream)
        cone.position.set(at, TOP + y, -0.02)
        // A dark middle, or two pale circles look like a snowman.
        add(new CylinderGeometry(r * 0.42, r * 0.42, 0.02, 12).rotateX(Math.PI / 2).translate(0, 0, 0.02), dark, cone as unknown as Group)
        this.cones.push(cone)
      }
    }
    for (let i = 0; i < ACROSS * DOWN; i++) {
      const art = document.createElement('canvas')
      art.width = art.height = COVER
      const disc = add(new CircleGeometry(SIZE * 0.46, 24), new MeshBasicMaterial({ color: '#1c1533' }))
      const card = add(new PlaneGeometry(SIZE, SIZE), new MeshBasicMaterial({ map: picture(art) }))
      this.sleeves.push({ id: '', card, disc, art })
    }
  }

  /** The middle of a place on the shelves. */
  slot(i: number): [x: number, y: number] {
    const row = Math.floor(i / ACROSS)
    return [(i % ACROSS - (ACROSS - 1) / 2) * PITCH, LEGS + BOARD + (DOWN - 1 - row) * (ROOM + BOARD) + SIZE / 2]
  }
  /** Where the record that plays stands: beside the player. */
  private get stand(): [x: number, y: number] { return [0.46, TOP + SIZE / 2] }

  /** Puts these on the shelves, from the top left. */
  fill(ids: string[]) {
    this.sleeves.forEach((s, i) => {
      const id = ids[i] ?? ''
      s.card.visible = s.disc.visible = !!id
      if (!id || id === s.id) return
      s.id = id
      paintCover(id, s.art)
      ;(s.card.material as MeshBasicMaterial).map!.needsUpdate = true
      const [x, y] = this.slot(i)
      s.card.position.set(x, y, 0.02)
    })
  }

  /** plays: the song on the player, or null. suits: whether a song goes with the mood. */
  step(dt: number, plays: string | null, suits: (id: string) => boolean, heard: number, still: boolean) {
    if (plays) this.label.uniforms.uLit.value.set(coverOf(plays).back), this.label.uniforms.uShaded.value.copy(this.label.uniforms.uLit.value)
    this.sleeves.forEach((s, i) => {
      if (!s.id) return
      const out = s.id === plays
      const [x, y] = out ? this.stand : this.slot(i)
      const { position: p } = s.card
      const up = !out && (s.id === this.held || (this.peek && suits(s.id))) ? 0.06 : 0
      p.x = still ? x : near(p.x, x, dt)
      p.y = still ? y + up : near(p.y, y + up, dt)
      p.z = Math.abs(p.x - x) + Math.abs(p.y - y - up) > 0.1 ? 0.05 : 0.02
      // The record looks out of its sleeve when you point at it.
      s.disc.visible = !out && p.z < 0.03
      s.disc.position.set(p.x, p.y + up * 0.9, 0.01)
      ;(s.card.material as MeshBasicMaterial).color.setScalar((out && !this.peek) || s.id === this.held || suits(s.id) ? 1 : this.peek ? 0.4 : 0.62)
    })
    const on = plays !== null
    if (on && !still) this.platter.rotation.z -= dt * 3.5
    // Rests beside the record, or in its groove.
    const lean = on ? -0.42 : 0.08
    this.arm.rotation.z = still ? lean : near(this.arm.rotation.z, lean, dt, 5)
    // Up at once, down slowly, so every beat is one clear push.
    this.level = still ? 0 : Math.max(heard, this.level - dt * 3)
    const push = Math.max(0, this.level - 0.45) * 1.8
    for (const c of this.cones) c.scale.setScalar(1 + Math.min(1, push) * 0.16)
  }
}
