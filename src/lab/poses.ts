import type { TimeId } from '../look/palettes'
import type { Ride } from '../rider/board'
import { moves } from '../rider/moves'
import { NO_TRACK, type Pose, type Take } from '../rider/pose'
import { FALLS } from '../rider/stances/falls'
import { ACTIONS } from '../rider/stances/stance'
import { groundAt, rampAt } from '../world/props'
import { INTERNAL_HEIGHT, Stage } from '../world/stage'
import { height, pathSlope, pathX } from '../world/terrain'
import { ACTS, fallAt, type Ask } from './acts'
import { saveSheet } from './lookSheet'

export const SPEED = 14
export const FROM = -760
export const NONE: Required<Ask> = { carve: 0, brake: 0, crouch: 0, grab: 0, sit: 0, spin: 0, flip: 0, lift: 0, curl: 0, land: 0, tumble: 0, fall: 0, high: 0, go: 1, lookX: 0, lookY: 0 }

/** Every action in its nth version. */
const takeOf = (n: number): Take => Object.fromEntries([...ACTIONS, 'fall', 'look'].map((a) => [a, n]))
const grabs = (ride: Ride) => moves.filter(([, m]) => m.ride === ride && !m.tweak).map(([id]) => id)

/** How many ways there are to do this one. */
export const takesOf = (act: number, ride: Ride) => (ACTS[act].name === 'Grab' ? grabs(ride).length : ACTS[act].takes ?? 3)

/** The rider at z on the main run, doing what is asked in its nth version. */
export function poseAt(z: number, ask: Ask, n: number, ride: Ride): Pose {
  const { high, go, lookX, lookY, ...body } = { ...NONE, ...ask }
  const x = pathX(z)
  return {
    ...body, x, z, y: height(x, z) + rampAt(x, z) + high, speed: SPEED * go, air: high > 0.05, look: { x: lookX, y: lookY },
    take: takeOf(n), move: grabs(ride)[n % grabs(ride).length],
    heading: Math.atan(pathSlope(z)) - body.carve * 0.22,
    pitch: Math.atan((height(pathX(z + 1), z + 1) - height(pathX(z - 1), z - 1)) / 2),
    ground: groundAt,
    trailX: (behind) => (high > 0.05 && behind < 9 ? NO_TRACK : pathX(z + behind)),
  }
}

/** One picture on a sheet: its label, and the pose at that moment. */
interface Shot { name: string; t: number; pose: Pose; before?: (render: (t: number, pose: Pose) => void) => void }

/** Pictures from one take in motion, a fixed time apart, with every frame in between acted out so the springs are real. */
function film(name: string, ask: (t: number) => Ask, take: number, ride: Ride, count: number, gap: number, from = 0): Shot[] {
  let z = FROM
  let t = from - 0.5
  const step = () => {
    t += 1 / 60
    z -= (SPEED * (ask(t).go ?? 1)) / 60
    return poseAt(z, ask(t), take, ride)
  }
  return Array.from({ length: count }, (_, i): Shot => {
    const shot: Shot = { name: i ? `${(i * gap).toFixed(2)} s` : name, t: 0, pose: poseAt(z, {}, take, ride) }
    shot.before = (act) => {
      while (t < from + i * gap - 1e-6) act(20 + t, (shot.pose = step()))
      shot.t = 20 + t
    }
    return shot
  })
}

/** /lab?sheet=poses: every version of every pose, as the game camera sees it. /lab?sheet=fall: the five falls, moment by moment.
    /lab?sheet=motion: turns, a jump, a spin and a bump, moment by moment. All take &ride=skis. */
export function poseSheet(app: HTMLElement, params: URLSearchParams) {
  const sheet = params.get('sheet')!
  const ride: Ride = params.get('ride') === 'skis' ? 'skis' : 'board'
  const act = (name: string) => ACTS.find((a) => a.name === name)!.ask
  const still = (n: number) => ACTS.map((a): Shot => ({ name: a.name === 'Grab' ? 'Grab' : `${a.name} ${n + 1}`, t: 12, pose: poseAt(FROM, a.ask(a.at), n, ride) }))
  const rows: Shot[][] =
    sheet === 'fall' ? FALLS[ride].map((f, n) => film(f.name, fallAt, n, ride, 12, 0.19))
    : sheet === 'motion' ? [
      film('Turns', (t) => ({ carve: Math.max(-1, Math.min(1, Math.sin(t * 3.4) * 3)) }), 0, ride, 12, 0.16),
      film('Jump', act('Land'), 0, ride, 12, 0.13, 0.4), film('Landing', act('Land'), 2, ride, 12, 0.05, 1.86),
      film('Spin', act('Spin'), 0, ride, 12, 0.13, 0.5), film('Flip', act('Flip'), 1, ride, 12, 0.13, 0.5),
    ]
    // Two rows of seven are easier to look at than one of fourteen.
    : [0, 7].flatMap((from) => [0, 1, 2].map((n) => still(n).slice(from, from + 7)))
  const [W, H, S] = [sheet === 'poses' ? 150 : 124, 146, 2]
  const source = document.createElement('canvas')
  const stage = new Stage(source)
  stage.setTime((params.get('time') ?? 'day') as TimeId)
  stage.setSize(480, INTERNAL_HEIGHT, S)
  stage.rider.wear({ board: 'gates', ride })
  const all = document.createElement('canvas')
  all.width = W * S * rows[0].length
  all.height = H * S * rows.length
  all.style.cssText = 'width:100%;image-rendering:pixelated'
  const g = all.getContext('2d')!
  g.imageSmoothingEnabled = false
  g.font = '700 22px sans-serif'
  let worst = 0
  rows.forEach((row, r) => row.forEach((shot, i) => {
    shot.before?.((t, pose) => stage.rider.update(t, pose))
    stage.render(shot.t, shot.pose)
    worst = Math.max(worst, stage.stats.calls)
    const [x, y] = [i * W * S, r * H * S]
    g.drawImage(source, (240 - W / 2) * S, (INTERNAL_HEIGHT - H - 20) * S, W * S, H * S, x, y, W * S, H * S)
    g.fillStyle = '#1c1533'
    g.fillText(shot.name, x + 10, y + 26)
  }))
  app.append(all)
  void saveSheet(all, `${sheet}-${ride}`).then(() => (document.title = `done, ${worst} draw calls at most`))
}
