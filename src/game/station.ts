import { pathX } from '../world/terrain'
import { solidsNear } from '../world/layout'
import { groundAt } from '../world/props'
import { PICKUP } from './rescue'

/** What the cabin, the cannon and the pictures of them need free around the rider: metres to each side, ahead and behind.
    The cabin comes in from ahead, the camera stands behind, and both ways up leave over your head. */
const ROOM = { side: 5, ahead: 19, behind: 14 }
/** The cabin's cable runs straight up and down the mountain, over a narrow strip on its side. Further out than this it is above the roofs. */
const CABLE = { left: 4, right: 0, ahead: 25, behind: 30 }
/** Roofs reach out over the walls. */
const EAVES = 1.3

/** Nothing in the way of the lift and the cannon for someone standing here. */
export function clear(x: number, z: number) {
  for (let along = -CABLE.behind; along <= CABLE.ahead; along += 11) for (const s of solidsNear(x, z - along)) {
    const r = s.r * EAVES
    const ahead = z - s.z
    if (Math.abs(s.x - x) < ROOM.side + r && ahead < ROOM.ahead + r && ahead > -ROOM.behind - r) return false
    if (s.x > x - CABLE.left - r && s.x < x + CABLE.right + r && ahead < CABLE.ahead + r && ahead > -CABLE.behind - r) return false
  }
  return true
}

/** Metres further down or back up the street to try, where the houses stand too close. */
const SHIFTS = [0, -5, 5, -10, 10, -15, 15, -20, 20]

/** The nearest place with room for the lift and the cannon: right here, or some way towards the street. */
export function station(x: number, z: number): { x: number; z: number; moved: boolean } {
  if (clear(x, z)) return { x, z, moved: false }
  for (const by of SHIFTS) {
    const street = pathX(z + by)
    const way = Math.sign(street - x) || 1
    for (let to = x; (street - to) * way > 0; to += way * 1.5) if (clear(to, z + by)) return { x: to, z: z + by, moved: true }
    if (clear(street, z + by)) return { x: street, z: z + by, moved: true }
  }
  return { x: pathX(z), z, moved: true }
}

/** So far from the street that nobody would find you: at the end of a ride, and halfway down the mountain. */
const [ASTRAY, GONE] = [150, 700]
/** Whether a rider who stopped here made it to the village, or is lost. */
export const astray = (x: number, z: number) => Math.abs(x - pathX(z)) > ASTRAY
/** Far enough out that somebody comes to get you, wherever you are on the mountain. */
export const gone = (x: number, z: number) => Math.abs(x - pathX(z)) > GONE

/** What the helicopter needs free: it picks you up ahead of you, and you watch it from behind. */
const WILD = { side: 7, ahead: 34, behind: 13 }
const open = (x: number, z: number) => {
  for (let along = -WILD.behind; along <= WILD.ahead; along += 12) for (const s of solidsNear(x, z - along)) {
    const r = s.r * EAVES
    if (Math.abs(s.x - x) < WILD.side + r && z - s.z < WILD.ahead + r && z - s.z > -WILD.behind - r) return false
  }
  return true
}
/** You see the snow it picks you up from: no bump in between. */
const inView = (x: number, z: number) => {
  const [yx, yz] = [x + PICKUP.aside, z - PICKUP.ahead]
  const feet = groundAt(yx, yz)
  return ([[x, z + 5.9, groundAt(x, z + 5.9) + 2.1], [yx, yz - 15, feet + 3]] as const).every(([ex, ez, ey]) => {
    if (groundAt(ex, ez) > ey - 0.8) return false
    for (let k = 0.1; k < 0.95; k += 0.1) if (groundAt(ex + (yx - ex) * k, ez + (yz - ez) * k) > ey + (feet + 0.5 - ey) * k) return false
    return true
  })
}
/** Room for the helicopter: right here, or the nearest gap between the trees. */
export function wilds(x: number, z: number): { x: number; z: number } {
  for (let far = 0; far <= 160; far += 5) for (let i = 0; i < (far ? 12 : 1); i++) {
    const [to, down] = [x + Math.cos(i * 0.5236) * far, z + Math.sin(i * 0.5236) * far]
    if (inView(to, down) && open(to, down)) return { x: to, z: down }
  }
  return { x, z }
}
