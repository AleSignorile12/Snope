import { MathUtils, type Group } from 'three'
import { demoPose } from '../game/demo'
import { boardOf } from '../rider/board'
import type { Pose } from '../rider/pose'
import type { Outfit } from '../rider/rider'
import { PLAIN } from '../rider/shapes'
import { HOUSE, tidy } from '../rider/wardrobe'
import { height, surface } from '../world/terrain'

/** Who sits where on the wallpaper: metres to the rider's side, and behind. */
export const BESIDE: Record<'chicco' | 'aki', [number, number]> = { chicco: [-1.15, 0.05], aki: [1.3, 0.1] }

/** Puts one of them on the snow beside the rider, the way it slopes there. Returns which way the rider is. */
export function settleBy(root: Group, pose: Pose, side: number, back: number) {
  const [x, z] = [pose.x + side, pose.z + back]
  root.rotation.order = 'YXZ'
  root.position.set(x, surface(x, z) - 0.018, z)
  root.rotation.set(Math.atan((surface(x, z - 0.4) - surface(x, z + 0.4)) / 0.8), 0, Math.atan((surface(x + 0.3, z) - surface(x - 0.3, z)) / 0.6))
  return MathUtils.clamp(Math.atan2(side, back + 0.35), -1.25, 1.25)
}

/** Sitting in the snow here. The camera stays put. */
export const seated = (x: number, z: number): Pose => ({
  ...demoPose(12.1), x, z, y: height(x, z), speed: 0, carve: 0, heading: 0, pitch: Math.atan((height(x, z + 0.8) - height(x, z - 0.8)) / 1.6), crouch: 0, sit: 1, free: 0, trailX: () => 1e6,
})

/** What is worn on the website in this browser, or the house outfit. */
export function worn(): Outfit {
  const get = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
  const read = (k: string) => { try { return JSON.parse(get(k) ?? 'null') } catch { return null } }
  const look = read('snope-look')
  return { ride: get('snope-ride') === 'skis' ? 'skis' : 'board', board: boardOf(get('snope-board')), look: look ? tidy(look) : HOUSE, shapes: { ...PLAIN, ...read('snope-shapes') } }
}

/** What another browser wrote down with /lab?sheet=wall&tell. */
export const wornBefore = async () => (await (await fetch('/sheets/wall-worn.json')).json()) as Outfit
