import { Box3, Group, Mesh } from 'three'
import { cloth, dye, SLOTS, type Dyes } from '../rider/cloth'
import type { Actor, Pose, Print } from '../rider/pose'
import { CREATURES, type Creature, type CreatureId, type Mode } from './creatures'

const WHITE: Dyes = Object.fromEntries(SLOTS.map((s) => [s, '#ffffff'])) as Dyes

/** One creature, in one of its two ways of standing. Rigid so far: joints come with the one that is chosen. */
export class Critter implements Actor {
  readonly root = new Group()
  readonly ride = 'board'
  readonly it: Creature

  constructor(id: CreatureId, mode: Mode) {
    this.it = CREATURES[id]
    const { dyes, weave, turn, floats, build } = this.it
    const material = cloth()
    dye(material, { ...WHITE, ...dyes }, weave ? { jacket: weave } : {})
    const mesh = new Mesh(build(mode).cut(), material)
    if (mode === 'ride' && turn) mesh.rotation.set(...turn)
    // Whatever is lowest rests on the snow.
    mesh.updateMatrixWorld()
    const box = new Box3().setFromObject(mesh, true)
    mesh.position.y = -box.min.y + (floats?.[mode === 'ride' ? 1 : 0] ?? 0)
    if (mode === 'ride' && turn) mesh.position.z = -(box.min.z + box.max.z) / 2
    // 1 is drawn with the rider's big pixels, 2 throws a shadow.
    mesh.layers.set(1)
    mesh.layers.enable(2)
    this.root.add(mesh)
  }

  wear() {}
  update(_t: number, _pose: Pose) {}
  prints(): Print[] { return [] }
}
