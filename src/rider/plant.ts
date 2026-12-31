import * as THREE from 'three'
import type { Ride } from './board'
import type { Pose } from './pose'
import type { Drive } from './physics'
import { smooth } from './settle'

type V = THREE.Vector3
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** How deep a sole lies in the snow, and how much deeper an edge cuts in a full turn. Skis are thin: any deeper and they are gone. */
const DEEP: Record<Ride, [flat: number, edge: number]> = { board: [0.022, 0.034], skis: [0.01, 0.022] }
/** A ski sticking out over a drop doesn't follow it further down than this, and a wall beside the rider is no ground to stand on. */
const [OVER, WALL] = [0.1, 0.45]
/** The most legs stretch down to reach the snow: someone still tucked up lands a little above it. */
const STRETCH = 0.25
/** Seconds the snow takes to get hold of a sole after a landing, or to let go of it. */
const HOLD = 0.13
/** The fastest a pole turns in the hand, in radians a second. */
const FLICK = 8
/** How deep the tip of an upright pole goes, how high one lying flat stays, and how high a hand does. */
const [TIP, LYING, HAND] = [0.05, 0.07, 0.05]
/** In a crash: how deep a ski can stick in the snow, and the most it is pushed up out of it. */
const [STUCK, PUSH] = [0.16, 0.25]
const ONE = new THREE.Quaternion()

/** The part of a sole that lies on the snow. */
export interface Sole { long: number; wide: number; sole: number; mid: number }

/** Keeps everything that touches the snow on top of it: skis and board lie on their soles or cut in with one edge, whatever the body above them does. */
export class Plant {
  private held = 0
  private ways = [v(), v()]
  private snow: (x: number, z: number) => number = () => 0

  /** Finds the snow under this pose. Without a mountain it is the plane the rider stands on. */
  under(pose: Pose, root: THREE.Object3D) {
    const up = v(0, 1, 0).applyQuaternion(root.quaternion)
    const plane = (x: number, z: number) => pose.y - (up.x * (x - pose.x) + up.z * (z - pose.z)) / up.y
    const { ground } = pose
    this.snow = !pose.rail && ground ? (x, z) => Math.min(ground(x, z), plane(x, z) + WALL) : plane
    return up
  }

  /** Lays the board or each ski on the snow. Straight after they were put where the stance wants them. */
  gear(d: Drive, pose: Pose, root: THREE.Object3D, lean: THREE.Object3D, gears: THREE.Object3D[], { long, wide, sole, mid }: Sole, ride: Ride) {
    const { tumble = 0, fall = 0 } = pose
    // A crash lets go of the snow bit by bit, and getting up finds it again.
    const crash = tumble > 0 && tumble < 1 ? smooth(Math.min(1, tumble / 0.16)) : smooth(Math.min(1, fall * 1.6))
    const want = pose.air ? 0 : 1
    this.held = d.fresh ? want : Math.max(0, Math.min(1, this.held + (want ? d.dt : -d.dt) / HOLD))
    // Skis still in someone's hands aren't on the snow yet.
    const hold = smooth(this.held) * (1 - pose.grab)
    root.updateMatrixWorld(true)
    const up = this.under(pose, root)
    const back = lean.matrixWorld.clone().invert()
    const turned = new THREE.Quaternion().setFromRotationMatrix(lean.matrixWorld)
    const cut = DEEP[ride][0] + DEEP[ride][1] * Math.min(1, Math.abs(pose.carve) + pose.brake)
    const skis = ride === 'skis'
    const [along, across] = skis ? [v(0, 0, 1), v(1, 0, 0)] : [v(1, 0, 0), v(0, 0, 1)]
    for (const g of gears) {
      const q = turned.clone().multiply(g.quaternion)
      const at = g.position.clone().applyMatrix4(lean.matrixWorld)
      // The stance may lift a tip or a tail on purpose. Only the lean of the body doesn't count.
      const tilt = Math.max(-1, Math.min(1, along.clone().applyQuaternion(g.quaternion).y))
      const a = along.clone().applyQuaternion(q)
      const flat = Math.hypot(a.x, a.z)
      if (flat > 0.2) {
        const [fx, fz] = [a.x / flat, a.z / flat]
        const plane = pose.y - (up.x * (at.x - pose.x) + up.z * (at.z - pose.z)) / up.y
        const snow = (l: number, w: number) => {
          const [x, z] = [fx * l - fz * w, fz * l + fx * w]
          return Math.max(this.snow(at.x + x, at.z + z), plane - (up.x * x + up.z * z) / up.y - OVER)
        }
        const slope = (snow(long, 0) - snow(-long, 0)) / (2 * long)
        const side = (snow(0, 0.2) - snow(0, -0.2)) / 0.4
        const top = v(fx, slope, fz).cross(v(-fz, side, fx)).normalize()
        if (top.y < 0) top.negate()
        const lay = new THREE.Quaternion().setFromUnitVectors(up, top)
        const now = a.applyQuaternion(lay)
        const hinge = now.clone().cross(top)
        if (hinge.lengthSq() > 0.05) lay.premultiply(new THREE.Quaternion().setFromAxisAngle(hinge.normalize(), Math.asin(tilt) - Math.asin(Math.max(-1, Math.min(1, now.dot(top))))))
        q.premultiply(ONE.clone().slerp(lay, hold * (1 - crash) * smooth(Math.min(1, (flat - 0.2) / 0.4))))
      }
      let deep = -Infinity
      for (const l of [-1, 0, 1]) for (const w of [-1, 1]) {
        const p = along.clone().multiplyScalar(mid + l * long).addScaledVector(across, w * wide).setY(sole).applyQuaternion(q).add(at)
        deep = Math.max(deep, this.snow(p.x, p.z) - p.y)
      }
      // Out of the snow at once, down to it only while riding on it.
      const lift = deep - cut - crash * STUCK * (1 - flat)
      at.y += lift > 0 ? Math.min(lift, lift + (PUSH - lift) * crash) : Math.max(lift, -STRETCH) * hold * (1 - crash)
      g.position.copy(at.applyMatrix4(back))
      g.quaternion.copy(turned.clone().invert().multiply(q))
      g.updateMatrix()
    }
  }

  /** Lifts a hand that would be in the snow. down: how far the fingers reach below the wrist. */
  hand(at: V, down: number) {
    at.y = Math.max(at.y, this.snow(at.x, at.z) + HAND + down)
  }

  /** Turns a pole towards where the stance has it, but never in a snap. */
  flick(d: Drive, i: number, to: V) {
    const way = this.ways[i]
    const far = way.angleTo(to)
    if (d.fresh || far < 1e-3 || way.lengthSq() < 0.5) return way.copy(to)
    const hinge = way.clone().cross(to)
    if (hinge.lengthSq() < 1e-4) hinge.set(way.y, -way.x, 0.01)
    return way.applyAxisAngle(hinge.normalize(), Math.min(far, FLICK * d.dt)).normalize()
  }

  /** Turns a pole up until only its tip is in the snow. hand and way in world space, long: from the hand to the tip. */
  pole(hand: V, way: V, long: number) {
    for (let i = 0; i < 4; i++) {
      const least = Math.min(0.9, (this.snow(hand.x + way.x * long, hand.z + way.z * long) + LYING - (TIP + LYING) * Math.max(0, -way.y) - hand.y) / long)
      if (way.y >= least) return
      const flat = Math.hypot(way.x, way.z) || 1
      const k = Math.sqrt(1 - least * least) / flat
      way.set(way.x * k, least, way.z * k)
    }
  }
}
