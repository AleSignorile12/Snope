import type { Pose } from '../rider/pose'
import { layout } from '../world/layout'
import { LEAD, SIZES, type Jump, type Rail } from '../world/park'
import { CHUNK, mountain, pathX, sideX } from '../world/terrain'
import { wildAt } from '../world/wild'

/** A jump or a rail he could take: where the snow leading up to it begins, where it ends, and how far beside its middle still counts. */
export interface Goal { x: number; z: number; dx: number; lip: number; half: number; rail?: Rail; jump?: Jump }

/** Beside a run by more than this, the rider is out on the open hill. */
const ON_RUN = 16

/** The middle of the run someone is on, or null on the open hill. */
export function runAt(x: number, z: number): ((z: number) => number) | null {
  let [line, off]: [(z: number) => number, number] = [pathX, Math.abs(pathX(z) - x)]
  for (const run of mountain.runs) {
    const mid = sideX(run, z)
    if (mid !== null && Math.abs(mid - x) < off) [line, off] = [(at) => sideX(run, at) ?? pathX(at), Math.abs(mid - x)]
  }
  return off < ON_RUN ? line : null
}

/** Where the rider will be when they pass z, near enough: along their run as they ride it now, or straight on. */
export function riderAt(pose: Pose, line: ReturnType<typeof runAt>, z: number) {
  if (line) return pose.x + line(z) - line(pose.z)
  return pose.x - Math.tan(Math.max(-1, Math.min(1, pose.heading))) * (pose.z - z)
}

/** Every jump and rail that starts between two distances down from z. */
export function goalsFrom(x: number, z: number, near: number, far: number): Goal[] {
  const list: Goal[] = []
  const within = (at: number) => z - at > near && z - at < far
  const jump = (j: Jump) => { if (within(j.z)) list.push({ x: j.x, z: j.z, dx: 0, lip: j.z - SIZES[j.size].long, half: SIZES[j.size].half - 0.7, jump: j }) }
  layout.ramps.forEach(jump)
  for (const r of layout.rails) if (within(r.z + LEAD)) list.push({ x: r.x, z: r.z + LEAD, dx: r.dx, lip: r.z - r.long, half: 0.5, rail: r })
  const cx = Math.floor(x / CHUNK)
  const rows = new Set([Math.floor(-z / CHUNK), Math.floor((far - z) / CHUNK)])
  for (const cz of rows) wildAt(cx, cz).ramps.forEach(jump)
  return list
}

/** The run ahead doesn't swing round: its small weaving doesn't count. */
export function straightAhead(line: ReturnType<typeof runAt>, z: number) {
  if (!line) return true
  const slope = (at: number) => (line(at) - line(at - 62)) / 62
  return Math.abs(slope(z) - slope(z - 31)) < 0.075
}
