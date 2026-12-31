import { Color, Group, Matrix4, Mesh, Quaternion, Vector3, type ShaderMaterial } from 'three'
import type { Ride } from '../rider/board'
import { BUILDS } from '../rider/builds'
import { cloth, dye, Piece } from '../rider/cloth'
import { Gear } from '../rider/gear'
import { deeds } from '../rider/live'
import type { Outfit } from '../rider/rider'
import { PLAIN, shapeOf, type Shapes } from '../rider/shapes'
import { foot, shaft } from '../rider/tailor/feet'
import { ANKLE, boneOf, paints } from '../rider/tailor/tailor'

const { PI } = Math
/** Standing up with the picture towards you. Boards are modelled the other way round, so their nose is the other end. */
const UP: Record<Ride, Matrix4> = {
  skis: new Matrix4().makeBasis(new Vector3(0, 1, 0), new Vector3(0, 0, 1), new Vector3(1, 0, 0)),
  board: new Matrix4().makeBasis(new Vector3(0, -1, 0), new Vector3(0, 0, 1), new Vector3(-1, 0, 0)),
}

/** Light from inside the cabin. Out on the mountain it comes from behind them, which leaves every design dark in here. */
const INDOORS = { uLight: { value: new Vector3(-0.35, 0.5, 0.79) }, uLightTint: { value: new Color('#fff3dd') }, uShadeTint: { value: new Color('#3a2a5a') }, uGain: { value: 1 }, uDark: { value: 0.4 } }

/** What the player rides on and their boots, off their feet: the same shapes, graphics and colours as in the ride. */
export class Kit {
  readonly root = new Group()
  private cloth = cloth()
  private gear = new Gear(this.cloth)
  private stand = new Group()
  private boots = [0, 1].map(() => new Mesh(undefined, this.cloth))
  private worn = ''
  private ride: Ride = 'board'
  private shapes: Shapes = PLAIN
  private wall = true

  constructor() {
    this.stand.add(this.gear.deck, ...this.gear.blades)
    this.root.add(this.stand, ...this.boots)
    // As the camera of a preview sees the rider.
    this.root.traverse((o) => {
      o.layers.enable(1)
      if (o instanceof Mesh) Object.assign((o.material as ShaderMaterial).uniforms, INDOORS)
    })
  }

  wear({ look, board, ride, shapes }: Outfit) {
    if (board) this.gear.graphic(board)
    if (shapes) this.gear.shape((this.shapes = shapes))
    if (ride) this.ride = ride
    if (look) {
      const [item] = look.boots
      if (item !== this.worn) {
        this.worn = item
        const { slim } = BUILDS
        const bone = boneOf(slim)
        const pair = new Piece(0)
        const leg = new Piece(0)
        foot(pair, slim.boot, item, [0, 0, 0])
        // Shins are one long and stretched when worn. Here only the boot stands, so it gets its own height back.
        shaft(leg, slim.boot, item, bone)
        pair.join(leg, new Matrix4().makeTranslation(0, ANKLE + bone / 2, 0).scale(new Vector3(1, bone, 1)))
        const shape = pair.cut()
        this.boots[0].geometry.dispose()
        this.boots.forEach((b) => (b.geometry = shape))
      }
      dye(this.cloth, ...paints(look), deeds(look))
    }
    this.place(this.wall)
  }

  /** Standing against the wall beside the cabinet, or lying at the foot of it where there is no wall to spare. */
  place(wall: boolean) {
    this.wall = wall
    const { ride, gear: { deck, blades } } = this
    const { half, waist, flare } = shapeOf(ride, this.shapes[ride])
    const wide = waist + Math.max(0, flare)
    deck.visible = ride === 'board'
    blades.forEach((b, i) => {
      b.visible = ride === 'skis'
      b.position.set(0, 0, 0)
      b.rotation.set(0, 0, 0)
      // A little wider than they are, or their design is lost.
      b.scale.set(1, 1, 1.35)
      b.position.z = (i ? 1 : -1) * wide * 1.6
    })
    deck.position.set(0, 0, 0)
    const { stand, boots } = this
    stand.quaternion.setFromRotationMatrix(UP[ride])
    const small = wall ? 1 : Math.min(1, 0.6 / half)
    stand.scale.setScalar(small)
    if (wall) {
      stand.quaternion.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.03))
      stand.position.set(1.52, half, -0.5)
    } else {
      stand.quaternion.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), PI / 2))
      stand.position.set(-0.45, wide * small * (ride === 'skis' ? 2.7 : 1), 0.45)
    }
    const [x, z, size, apart] = wall ? [1.44, 0.1, 1, 0.27] : [0.45, 0.5, 0.8, 0.27]
    boots.forEach((b, i) => {
      b.scale.setScalar(size)
      b.position.set(x + i * apart, -0.08 * size, z + i * 0.05)
      b.rotation.y = PI + (i ? -0.55 : -0.25)
    })
  }
}
