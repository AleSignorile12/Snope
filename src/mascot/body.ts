import { BufferAttribute, Bone, DetachedBindMode, Matrix4, Skeleton, SkinnedMesh, Sphere, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { cloth, dye, Piece, SLOTS, type Dyes } from '../rider/cloth'
import type { Act } from './acts'
import { JOINTS } from './dog'
import { place, type Stand } from './joints'
import { PETS, stand, type PetId } from './pets'

const WHITE = Object.fromEntries(SLOTS.map((s) => [s, '#f4f8f8'])) as Dyes
const made = new Map<PetId, BufferGeometry>()

/** All its pieces in one shape, every corner tied to one joint: still rigid parts, but drawn in one go instead of twenty-five. */
function shape(pet: PetId) {
  const had = made.get(pet)
  if (had) return had
  const pieces = PETS[pet].build()
  // Not everybody has a tail in three pieces.
  const cut = mergeGeometries(JOINTS.flatMap((j, i) => {
    if (pieces[j].empty) return []
    const g = pieces[j].cut()
    const n = g.getAttribute('position').count
    const [index, weight] = [new Uint16Array(n * 4), new Float32Array(n * 4)]
    for (let k = 0; k < n; k++) { index[k * 4] = i; weight[k * 4] = 1 }
    return g.setAttribute('skinIndex', new BufferAttribute(index, 4)).setAttribute('skinWeight', new BufferAttribute(weight, 4))
  }))
  made.set(pet, cut)
  return cut
}

/** Every joint of a stand, for somebody of their size. */
const placed = (s: Stand, pet: PetId) => { const { size, frame } = PETS[pet]; const by = new Matrix4().makeScale(size, size, size); return place(s, frame).map((m) => m.premultiply(by)) }

/** One of them, ready to be put in any stand. */
export class Body {
  readonly mesh: SkinnedMesh
  private bones = JOINTS.map(() => new Bone())

  constructor(private pet: PetId = 'chicco') {
    const material = cloth()
    dye(material, { ...WHITE, ...PETS[pet].dyes }, {})
    this.mesh = new SkinnedMesh(shape(pet), material)
    // The joints are placed around the animal, not in the world, so nothing gets lost far down the mountain.
    this.mesh.bindMode = DetachedBindMode
    this.mesh.bind(new Skeleton(this.bones, JOINTS.map(() => new Matrix4())), new Matrix4())
    this.mesh.boundingSphere = new Sphere(new Vector3(0, 0.4, 0), 1.6)
    // 1 is drawn with the rider's big pixels, 2 throws a shadow.
    this.mesh.layers.set(1)
    this.mesh.layers.enable(2)
  }

  /** Where in the world a place on one of the joints is right now. */
  spot(joint: (typeof JOINTS)[number], x: number, y: number, z: number) {
    this.mesh.updateWorldMatrix(true, false)
    return new Vector3(x, y, z).applyMatrix4(this.bones[JOINTS.indexOf(joint)].matrixWorld).applyMatrix4(this.mesh.matrixWorld)
  }

  pose(s: Stand) { placed(s, this.pet).forEach((m, i) => this.bones[i].matrixWorld.copy(m)) }
}

/** One moment of an act as a single still piece. */
export function still(act: Act, k: number, pet: PetId = 'chicco') {
  const s = stand(act, k, {}, pet)
  const [all, pieces, at] = [new Piece(1), PETS[pet].build(), placed(s, pet)]
  JOINTS.forEach((j, i) => { if (j !== 'lids' && j !== 'voice' && (j !== 'board' || s.board)) all.join(pieces[j], at[i]) })
  return all
}
