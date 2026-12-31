import { BoxGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry } from 'three'
import type { PlaceId } from '../look/places'
import type { Actor, Pose, Print } from '../rider/pose'
import { snowy } from '../rider/preview'
import type { CreatureId } from './creatures'
import { Critter } from './critter'
import { PET_IDS, PETS, type PetId } from './pets'

/** Who lives where. Whoever owns the mountain has its pet: there is nothing else to buy (owner, 2026-12-27). */
export const LOCALS = Object.fromEntries(PET_IDS.flatMap((id) => (PETS[id].lives ? [[PETS[id].lives, id]] : []))) as Record<PlaceId, PetId & CreatureId>

/** y above the snow, turn to its left, lean to the side, nod forward, tall 1 as it is. */
interface Spot { y: number; turn: number; lean: number; nod: number; tall: number }
const still: Spot = { y: 0, turn: 0, lean: 0, nod: 0, tall: 1 }
const part = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)))
const ease = (t: number, a: number, b: number) => { const k = part(t, a, b); return k * k * (3 - 2 * k) }
const hop = (t: number, a: number, b: number, high: number) => { const k = part(t, a, b); return 4 * k * (1 - k) * high }
/** Flat for a moment after coming down at a. */
const flat = (t: number, a: number) => -0.24 * part(t, a, a + 0.06) * (1 - ease(t, a + 0.06, a + 0.32))
const TURN = Math.PI * 2
const DEEP = -1.05

/** When each one is out of the snow, and its own way of getting out. From LEAP on they all do the same: up, and down on the board. */
interface Entry { pops: number; spins: number; high: number; out: (t: number) => Partial<Spot> }
const [LEAP, DOWN] = [2.7, 3.45]
export const READY = DOWN + 0.5
const ENTRIES: Partial<Record<CreatureId, Entry>> = {
  // Out like a cork. Then nods off, and wakes up because it has to jump.
  tappo: { pops: 0.9, spins: 2, high: 0.46, out: (t) => ({
    y: t < 0.9 ? DEEP : DEEP * (1 - part(t, 0.9, 1.04)) + hop(t, 0.9, 1.65, 0.52), turn: TURN * 2 * part(t, 0.9, 1.6), tall: 1 + 0.25 * hop(t, 0.9, 1.3, 1) + flat(t, 1.65),
    lean: 0.5 * ease(t, 1.95, 2.45) * (1 - part(t, 2.52, 2.6)), nod: 0.32 * ease(t, 1.95, 2.45) * (1 - part(t, 2.52, 2.6)),
  }) },
  // Comes up like out of a bath. No hurry at all, and the towel stays level.
  sento: { pops: 0.6, spins: 0, high: 0.3, out: (t) => ({ y: DEEP * (1 - ease(t, 0.5, 2)), turn: 0.5 * Math.sin(part(t, 1.2, 2.6) * TURN) * 0.6 }) },
  // The head first: one look left, one look right, down again, and then all of it.
  viento: { pops: 1.95, spins: 1, high: 0.36, out: (t) => ({
    y: t < 1.95 ? DEEP + 0.5 * ease(t, 0.5, 0.75) * (1 - ease(t, 1.7, 1.86)) : DEEP * (1 - part(t, 1.95, 2.06)) + hop(t, 1.95, 2.5, 0.3),
    turn: 0.75 * ease(t, 0.85, 1) * (1 - ease(t, 1.2, 1.35)) - 0.75 * ease(t, 1.2, 1.35) * (1 - ease(t, 1.6, 1.72)), tall: 1 + flat(t, 2.5),
  }) },
  // Out the wrong way round, legs everywhere, then two small jumps to face you.
  brunost: { pops: 0.8, spins: 1, high: 0.4, out: (t) => ({
    y: (t < 0.8 ? DEEP : DEEP * (1 - part(t, 0.8, 0.92))) + hop(t, 0.8, 1.35, 0.34) + hop(t, 1.85, 2.1, 0.14) + hop(t, 2.15, 2.4, 0.14),
    turn: Math.PI * (1 - 0.5 * ease(t, 1.85, 2.1) - 0.5 * ease(t, 2.15, 2.4)), lean: 0.3 * Math.sin((t - 1.35) * 17) * part(t, 1.35, 1.4) * (1 - ease(t, 1.4, 1.85)), tall: 1 + flat(t, 1.35),
  }) },
}
const PLAIN: Entry = { pops: 0.8, spins: 1, high: 0.5, out: (t) => ({ y: t < 0.8 ? DEEP : DEEP * (1 - part(t, 0.8, 0.92)) + hop(t, 0.8, 1.4, 0.5), tall: 1 + flat(t, 1.4) }) }

const EACH = 12
/** The first moments of a pet that comes with a mountain, as a pure function of time: a heap of snow, somebody in it, and a board. */
export class Arrival implements Actor {
  readonly root = new Group()
  readonly ride = 'board'
  private body = new Group()
  private forms: Critter[]
  private entry: Entry
  private snow = snowy('#ffffff', '#cddbea')
  private heap = new Group()
  private bits = Array.from({ length: EACH * 3 }, () => new Mesh(new BoxGeometry(0.05, 0.05, 0.05), this.snow))

  constructor(id: CreatureId) {
    this.entry = ENTRIES[id] ?? PLAIN
    this.forms = [new Critter(id, 'stand'), new Critter(id, 'ride')]
    this.body.add(...this.forms.map((f) => f.root))
    // Only there to be in the way of whatever is still under the snow.
    const ground = new Mesh(new PlaneGeometry(16, 16).rotateX(-Math.PI / 2), new MeshBasicMaterial({ colorWrite: false }))
    ground.renderOrder = -1
    const round = new SphereGeometry(1, 14, 8)
    for (const [x, z, r, h] of [[0, 0, 0.36, 0.33], [-0.27, 0.05, 0.22, 0.2], [0.28, -0.04, 0.23, 0.18], [0.05, -0.2, 0.2, 0.15]]) {
      const m = new Mesh(round, this.snow)
      m.position.set(x, 0, z)
      m.scale.set(r, h, r)
      this.heap.add(m)
    }
    this.root.add(ground, this.heap, this.body, ...this.bits)
  }

  wear() {}
  prints(): Print[] { return [] }
  /** The pose is nobody's: only the time counts. */
  update(t: number, _pose: Pose) {
    const { pops, spins, high, out } = this.entry
    const riding = t >= (LEAP + DOWN) / 2
    const s: Spot = { ...still, ...out(Math.min(t, LEAP)) }
    if (t > LEAP - 0.18) {
      // Down, up, round, and on the board. After that it only sways a little.
      const sway = part(t, DOWN + 0.3, DOWN + 1)
      s.tall += -0.16 * hop(t, LEAP - 0.18, LEAP, 1) + flat(t, DOWN)
      s.y += hop(t, LEAP, DOWN, high)
      s.turn += TURN * spins * ease(t, LEAP, DOWN - 0.05)
      s.lean += 0.06 * Math.sin((t - DOWN) * 2.6) * sway
      s.turn += 0.1 * Math.sin((t - DOWN) * 1.3) * sway
    }
    this.forms[0].root.visible = !riding
    this.forms[1].root.visible = riding
    this.body.position.y = s.y
    this.body.rotation.set(-s.nod, s.turn, s.lean)
    this.body.scale.set(1 / Math.sqrt(s.tall), s.tall, 1 / Math.sqrt(s.tall))

    // The heap trembles, bursts, and is gone.
    const alive = t < pops ? 1 + 0.09 * Math.sin(t * 34) * part(t, 0.25, pops) : 1 - ease(t, pops, pops + 0.3)
    this.heap.visible = alive > 0.02
    this.heap.scale.set(0.6 + 0.4 * Math.min(1, alive), Math.max(0.02, alive), 0.6 + 0.4 * Math.min(1, alive))

    // Snow in the air: out of the heap, at the leap, and at the landing.
    this.bits.forEach((b, i) => {
      const n = Math.floor(i / EACH)
      const since = t - [pops, LEAP, DOWN][n]
      const a = i * 2.39996
      const push = (n ? 0.8 : 1.15) * (0.75 + 0.25 * Math.sin(i * 7.3))
      const y = 0.06 + (n ? 1.5 : 2.5) * (0.7 + 0.3 * Math.cos(i * 4.1)) * since - 4.4 * since * since
      b.visible = since > 0 && y > 0
      b.position.set(Math.cos(a) * push * since + Math.cos(a) * 0.16, y, Math.sin(a) * push * since)
    })
  }
}
