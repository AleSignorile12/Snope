import { Vector3 } from 'three'
import { demoPose } from '../game/demo'
import { Run } from '../game/run'
import { PLACES, type PlaceId } from '../look/places'
import { Buddy } from '../mascot/buddy'
import { petOf, type PetId } from '../mascot/pets'
import { riderAt, runAt } from '../mascot/spots'
import type { Pose } from '../rider/pose'
import { Chase } from '../world/chase'
import { solidsNear } from '../world/layout'
import { groundAt } from '../world/props'
import { Stage } from '../world/stage'
import { pathX } from '../world/terrain'

const STEP = 1 / 60
/** Half the picture's width at one metre, on a wide screen. */
const HALF = Math.tan((25 * Math.PI) / 180) * (16 / 9)

/** /lab?sheet=follow&two: his own way down every mountain, twice: beside the self-riding run, and beside someone who steers badly.
    How much he rides together with them, what he took, how often he is in the way, out of the picture, inside something hard or under the snow. */
export function dogCheck(app: HTMLElement, params: URLSearchParams) {
  const who = petOf(params)
  const two = params.has('two')
  const stage = new Stage(document.createElement('canvas'))
  const rows = (Object.keys(PLACES) as PlaceId[]).flatMap((place) => {
    stage.setPlace(place)
    const sit = (pose: Pose): Pose => ({ ...pose, speed: 0, carve: 0, heading: 0, crouch: 0, sit: 1 })
    let run = new Run()
    const steered = (t: number): Pose => {
      if (run.z < -3300) run = new Run()
      // Weaving down the run, and now and then right across the hill and back.
      const p = run.pose()
      const line = runAt(p.x, p.z) ?? pathX
      const across = t % 40 > 34 ? (t % 80 > 40 ? 1.2 : -1.2) : Math.atan((p.x - line(p.z - 14) - 4 * Math.sin(t * 0.45)) / 16)
      run.step(STEP, { steer: Math.max(-1, Math.min(1, (p.heading - across) * 2.5)), push: 0, jump: t % 6 < 0.4, grab: false })
      return run.pose()
    }
    return [ride(who, two, `${place}, by itself`, (t) => (t > 5 ? demoPose(t - 5 + 0.4) : sit(demoPose(0.4)))), ride(who, two, `${place}, by hand`, steered)]
  })
  const pre = document.createElement('pre')
  pre.textContent = JSON.stringify(rows, null, 1)
  app.append(pre)
  document.title = 'done'
}

function ride(who: PetId, two: boolean, name: string, film: (t: number) => Pose) {
  const dog = new Buddy(who)
  // With &two the numbers are those of the second one, who has to make room.
  const first = two ? new Buddy(who === 'oscar' ? 'chicco' : 'oscar') : null
  first?.meet(dog)
  first?.come()
  const chase = new Chase()
  chase.smooth = true
  dog.come()
  const n = { touching: 0, sameSide: 0, frames: 0, together: 0, unseen: 0, inFront: 0, inside: 0, under: 0, own: 0, jumps: 0, slides: 0, same: 0, regroups: 0, jolt: 0, far: 0, ms: 0 }
  const acts: Record<string, number> = {}
  const where: string[] = []
  let was: { dx: number; dz: number; act: string; together: boolean } | null = null
  let last = { x: 0, z: 0 }
  for (let t = 0; t < 200; t += STEP) {
    const pose = film(t)
    if (t > 4 && t < 4.02) { dog.join(); first?.join() }
    first?.update(t, pose)
    const from = performance.now()
    dog.update(t, pose)
    n.ms += performance.now() - from
    chase.update(t, pose)
    const jumped = Math.hypot(pose.x - last.x, pose.z - last.z) > 4
    last = pose
    if (t < 8) continue
    n.frames++
    acts[dog.act] = (acts[dog.act] ?? 0) + 1
    const { x, y, z } = dog.root.position
    const [dx, dz] = [x - pose.x, z - pose.z]
    const { together, rail, goal } = dog.route
    if (first) {
      const o = first.root.position
      if (Math.hypot(o.x - x, o.z - z) < 0.65 && Math.abs(o.y - y) < 0.8) n.touching++
      if (Math.abs(o.x - pose.x) > 0.5 && Math.abs(dx) > 0.5 && Math.sign(o.x - pose.x) === Math.sign(dx)) n.sameSide++
    }
    if (together) n.together++
    n.far = Math.max(n.far, Math.hypot(dx, dz))
    if (dz < -0.6 && dz > -14 && Math.abs(x - riderAt(pose, runAt(pose.x, pose.z), z)) < 0.7) { n.inFront++; if (n.inFront % 20 === 1 && where.length < 8) where.push(`front ${t.toFixed(1)}s ${dx.toFixed(1)} ${dz.toFixed(1)} ${dog.act}`) }
    const floor = (pose.ground ?? groundAt)(x, z)
    if (y < floor - 0.05) n.under++
    for (const s of solidsNear(x, z)) if (Math.hypot(s.x - x, s.z - z) < s.r + 0.1 && y - floor < 1.5) n.inside++
    const look = chase.aim.clone().sub(chase.eye).normalize()
    const right = look.clone().cross(new Vector3(0, 1, 0)).normalize()
    const to = new Vector3(x, y + 0.3, z).sub(chase.eye)
    const deep = to.dot(look)
    if (deep < 0.5 || Math.abs(to.dot(right)) > deep * HALF * 0.97) n.unseen++
    if (was) {
      if (dog.act === 'jump' && was.act !== 'jump') n.jumps++
      if (dog.act === 'slide' && was.act !== 'slide') n.slides++
      if (together && !was.together) n.regroups++
      if (!jumped) n.jolt = Math.max(n.jolt, Math.hypot(dx - was.dx, dz - was.dz))
    }
    if (rail && pose.rail && Math.hypot(dx, dz) < 9 && Math.abs(dx) < 1) n.same++
    if (goal) n.own++
    was = { dx, dz, act: dog.act, together }
  }
  const share = (k: number) => `${Math.round((k / n.frames) * 100)}%`
  return { name, touching: n.touching, sameSide: share(n.sameSide), together: share(n.together), after: share(n.own), unseen: share(n.unseen), jumps: n.jumps, slides: n.slides, regroups: n.regroups, inFront: n.inFront, inside: n.inside, under: n.under, same: n.same, far: +n.far.toFixed(1), jolt: +n.jolt.toFixed(2), ms: +(n.ms / 12000).toFixed(3), acts, where }
}
