import * as THREE from 'three'
import { RAMP } from '../look/palettes'
import type { Pose } from '../rider/pose'
import { BARREL, HANG } from '../game/ascent'
import type { HeliShown } from '../game/rescue'
import { barrel, carriage } from './cannon'
import { cable, cableCar } from './cablecar'
import { heap, pile } from './heap'
import { Helicopter } from './helicopter'
import { closeMaterial } from './materials'
import { points } from './particles'
import { seeded } from './random'

interface Spot { x: number; y: number; z: number }
/** The two ways back up the mountain. boom: seconds since the cannon went off. */
export interface WaysShown { cabin: (Spot & { sway: number; climb?: number; turned?: boolean }) | null; cannon: (Spot & { swell: number }) | null; boom: number | null; /** Instead of both, far from everything. */ heli?: HeliShown }

const PUFFS = 90

/** The cabin and the cannon at the end of a ride, the smoke, and the snow on top of a fallen rider. */
export class Ways {
  readonly root = new THREE.Group()
  private cabin = new THREE.Group()
  private car = new THREE.Mesh(cableCar(), closeMaterial)
  private cable = new THREE.Mesh(cable(), closeMaterial)
  private cannon = new THREE.Group()
  private barrel = new THREE.Mesh(barrel(), closeMaterial)
  private heli: Helicopter | null = null
  /** How many pets come along. */
  pets = 0
  private heap = new THREE.Mesh(heap(), closeMaterial)
  private smoke = points(PUFFS, RAMP.spray)

  constructor() {
    this.cannon.add(new THREE.Mesh(carriage(), closeMaterial), this.barrel)
    this.barrel.position.y = BARREL.pivot
    this.barrel.rotation.x = BARREL.tilt
    this.cabin.add(this.car, this.cable)
    this.root.add(this.cabin, this.cannon, this.heap, this.smoke)
    this.root.traverse((o) => { if (o !== this.smoke) o.layers.enable(2) })
    ;(this.smoke.material as THREE.Material).depthWrite = false
    this.smoke.renderOrder = 10
    this.show(null)
  }

  show(shown: WaysShown | null) {
    const { cabin = null, cannon = null, boom = null, heli = null } = shown ?? {}
    this.cabin.visible = !!cabin
    this.cannon.visible = !!cannon
    this.smoke.visible = boom !== null && boom < 1.3
    if (cabin) {
      this.cabin.position.set(cabin.x, cabin.y + HANG, cabin.z)
      // Looking up the mountain, the open end is still the one towards the camera.
      this.car.rotation.set(0, cabin.turned ? Math.PI : 0, cabin.turned ? -cabin.sway : cabin.sway)
      // Uphill is behind you, so that end of the cable goes up.
      this.cable.rotation.x = -Math.atan(cabin.climb ?? 0)
    }
    if (heli && !this.heli) this.root.add((this.heli = new Helicopter()).root)
    if (this.heli) this.heli.root.visible = !!heli
    if (heli) {
      this.heli!.show(heli, this.pets)
      this.wash(heli)
    }
    if (!cannon) return
    this.cannon.position.set(cannon.x, cannon.y, cannon.z)
    // Longer means thinner: it squeezes before the shot and stretches with it.
    this.barrel.scale.set(1 - cannon.swell * 0.5, 1 + cannon.swell, 1 - cannon.swell * 0.5)
    if (!this.smoke.visible) return
    const { position, size } = this.smoke.geometry.attributes as Record<string, THREE.BufferAttribute>
    for (let i = 0; i < PUFFS; i++) {
      const rand = seeded(i * 7919 + 3)
      const a = rand() * Math.PI * 2
      const out = (0.5 + rand() * 4.2) * (1 - Math.exp(-4 * boom!))
      const up = (1 + rand() * 6) * (1 - Math.exp(-3 * boom!)) - 1.6 * boom! * boom!
      // Out of the mouth: along the barrel, and to all sides of it.
      const [cos, sin] = [Math.cos(BARREL.tilt), Math.sin(BARREL.tilt)]
      const [far, off] = [BARREL.long + up, Math.sin(a) * out]
      position.setXYZ(i, cannon.x + Math.cos(a) * out, cannon.y + BARREL.pivot + cos * far - sin * off, cannon.z + sin * far + cos * off)
      size.setX(i, boom! < 0.5 ? 3 : boom! < 0.9 ? 2 : 1)
    }
    position.needsUpdate = size.needsUpdate = true
  }

  /** The wind under the rotor: snow running outwards over the ground, in a ring. */
  private wash({ x, z, spin, wash, ground }: HeliShown) {
    this.smoke.visible = wash > 0.03
    if (!this.smoke.visible) return
    const { position, size } = this.smoke.geometry.attributes as Record<string, THREE.BufferAttribute>
    for (let i = 0; i < PUFFS; i++) {
      const rand = seeded(i * 7919 + 5)
      const a = rand() * Math.PI * 2
      const k = (spin * (0.045 + rand() * 0.03) + rand()) % 1
      const out = 1.6 + 4.2 * k
      // Grains that aren't needed yet stay under the snow.
      position.setXYZ(i, x + Math.cos(a) * out, ground + (rand() < wash ? 0.05 + (0.3 + rand() * 0.8) * Math.sin(k * Math.PI) : -3), z + Math.sin(a) * out)
      size.setX(i, k < 0.55 ? 2 : 1)
    }
    position.needsUpdate = size.needsUpdate = true
  }

  /** The snow on someone who fell. */
  bury(pose: Pose) {
    pile(this.heap, pose)
    if (this.heap.visible) this.heap.position.set(pose.x, pose.y - 0.05, pose.z)
  }
}
