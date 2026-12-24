import { NO_TRACK, type Pose } from '../rider/pose'
import { layout } from '../world/layout'
import { rampAt, RAMP_LENGTH } from '../world/props'
import { height, pathSlope, pathX, surface } from '../world/terrain'

export const SPEED = 16
const FLIGHT = 20
/** The ride behind the website starts among the trees and goes round again before the lift. */
const FROM = 640
const RIDE = 3380

/** The moment the self-riding run passes z. */
export const clockAt = (z: number) => (-z - FROM) / SPEED

const part = (v: number) => Math.max(0, Math.min(1, v))

/** The self-riding run behind the website. A pure function of time, so sheets repeat exactly. */
export function demoPose(t: number): Pose {
  const z = -((((t * SPEED + FROM) % RIDE) + RIDE) % RIDE)
  const x = pathX(z)
  const turn = (pathSlope(z - 3) - pathSlope(z + 3)) * 3.4
  // Metres since the last jump's edge, while still flying.
  const flown = layout.ramps.filter((r) => r.main).map((r) => r.z - RAMP_LENGTH - z).find((d) => d >= 0 && d < FLIGHT + 14)
  // Another way of doing things after every jump. Turns are flat out at that moment, so nothing jumps.
  const n = layout.ramps.filter((r) => r.main && r.z - RAMP_LENGTH > z).length
  const k = flown === undefined ? 0 : Math.min(1, flown / FLIGHT)
  const air = flown !== undefined && flown < FLIGHT
  const landed = flown === undefined ? 0 : flown - FLIGHT
  const lift = air ? 1.35 * (1 - k) + 6.6 * k * (1 - k) : rampAt(x, z)
  const ease = k * k * (3 - 2 * k)
  return {
    x, z, y: surface(x, z) + lift, speed: SPEED,
    heading: Math.atan(pathSlope(z)),
    pitch: Math.atan((height(pathX(z + 1), z + 1) - height(pathX(z - 1), z - 1)) / 2),
    carve: air ? 0 : Math.max(-1, Math.min(1, turn)) * (landed ? part(landed / 8) : 1),
    brake: 0, crouch: Math.abs(turn) * 0.3 * (landed > 0 ? part(landed / 8) : 1 - part(k * 9)),
    lift: part(k * 9) * part((1 - k) * 9),
    land: landed > 0 ? part(landed / 1.6) * part((14 - landed) / 12) : 0,
    grab: air ? part(k * 5 - 0.4) * part((1 - k) * 5 - 0.6) : 0, take: { left: n, right: n + 1, tuck: n, air: n, spin: n, flip: n, land: n + 1 }, spin: air ? ease * Math.PI * 2 : 0, flip: 0, sit: 0, air,
    trailX: (behind) => (flown !== undefined && behind < flown && behind >= flown - FLIGHT ? NO_TRACK : pathX(z + behind)),
  }
}
