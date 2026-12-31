import { Group } from 'three'
import { demoPose } from '../game/demo'
import type { TimeId } from '../look/palettes'
import { CREATURES, type Creature, type CreatureId, type Mode } from '../mascot/creatures'
import { Critter } from '../mascot/critter'
import { NATIVES } from '../mascot/natives'
import type { Actor, Pose } from '../rider/pose'
import { actPose, Preview } from '../rider/preview'
import { OUTFITS } from '../rider/outfits'
import { Rider, type Outfit } from '../rider/rider'
import { Stage } from '../world/stage'
import { surface } from '../world/terrain'
import { saveSheet } from './lookSheet'

/** The rider with a creature next to them. */
class Pair implements Actor {
  readonly root = new Group()
  readonly rider = new Rider()
  private friend: Critter | null = null
  private at: [number, number] = [0, 0]
  constructor() { this.root.add(this.rider.root) }
  get ride() { return this.rider.ride }
  wear(o: Outfit) { this.rider.wear(o) }
  prints(pose: Pose) { return this.rider.prints(pose) }
  bring(friend: Critter, at: [number, number]) {
    if (this.friend) this.root.remove(this.friend.root)
    this.root.add(friend.root)
    ;[this.friend, this.at] = [friend, at]
  }
  update(t: number, pose: Pose) {
    this.rider.update(t, pose)
    if (!this.friend) return
    const [x, z] = [pose.x + this.at[0], pose.z + this.at[1]]
    this.friend.root.position.set(x, surface(x, z), z)
    this.friend.root.rotation.x = Math.atan((surface(x, z - 0.4) - surface(x, z + 0.4)) / 0.8)
  }
}

/** The twelve pets of 2026-12-27, those for the mountains first. */
const NEW = Object.keys(NATIVES) as CreatureId[]

/** /lab?sheet=mascots: every creature from the front, from behind, on its way down, and at game size riding and sitting with the rider.
    Six in a row. &set=new: only the twelve pets of 2026-12-27; &set=first: the ones before them; &set=sento,viento: just those.
    &only=chicco: just that one, larger, from four sides; &fit=dino puts the rider in a ready outfit. */
export function mascotSheet(app: HTMLElement, params: URLSearchParams) {
  const only = params.get('only') as CreatureId | null
  const set = params.get('set')
  const ids = only ? [only] : (Object.keys(CREATURES) as CreatureId[]).filter((id) => !set || (set === 'new' || set === 'first' ? NEW.includes(id) === (set === 'new') : set.split(',').includes(id)))
  const fit = OUTFITS[params.get('fit') ?? '']
  const [COL, N, HEAD, WORLD, ROW] = [320, 100, 44, 230, 6]
  const TALL = HEAD + N * 9 + WORLD * 2 + 16
  const all = document.createElement('canvas')
  ;[all.width, all.height] = only ? [N * 12, HEAD + N * 3 + 400] : [COL * Math.min(ROW, ids.length), TALL * Math.ceil(ids.length / ROW)]
  all.style.width = '100%'
  const g = all.getContext('2d')!
  g.imageSmoothingEnabled = false
  g.fillStyle = '#14132b'
  g.fillRect(0, 0, all.width, all.height)

  const source = document.createElement('canvas')
  const pair = new Pair()
  if (fit) pair.wear({ look: fit.look, board: fit.board })
  const stage = new Stage(source, 1, pair)
  stage.setSize(480, 270, 2)
  stage.setTime('day')
  // Each picture has a renderer of its own, so one per creature and way of standing is thrown away after use.
  const portrait = (id: CreatureId, mode: Mode, around: number, x: number, y: number) => {
    const { root } = new Critter(id, mode)
    if (mode === 'ride' && id === 'nim') root.position.y = -1.05
    holder.root.clear()
    holder.root.add(root)
    view.draw(1, actPose({}, 3.3), around, only ? 2 : 2.15, 0.42)
    g.drawImage(view.canvas, x, y, N * 3, N * 3)
  }
  const holder: Actor = { root: new Group(), ride: 'board', wear() {}, update() {}, prints: () => [] }
  const view = new Preview(document.createElement('canvas'), N, N, holder)
  const world = (time: TimeId, pose: Pose, x: number, y: number, w = COL - 8, h = WORLD - 8) => {
    stage.setTime(time)
    for (let i = 0; i < 24; i++) stage.render(10 + i / 60, pose)
    const [u, v] = stage.at(pose.x, pose.y + 0.8, pose.z)
    // Two screen pixels for every game pixel, as on a small laptop.
    g.drawImage(source, Math.round(u * 960 - COL / 2 + 4), Math.round(v * 540 - WORLD * 0.55), COL - 8, WORLD - 8, x, y, w, h)
  }
  ids.forEach((id, i) => {
    const it: Creature = CREATURES[id]
    const [riding, sitting] = [demoPose(13.1), { ...demoPose(12.1), speed: 0, carve: 0, heading: 0, crouch: 0, sit: 1 }]
    const [x, top] = [(i % ROW) * COL + 4, Math.floor(i / ROW) * TALL]
    g.fillStyle = '#fff3dd'
    g.font = '24px Tektur, monospace'
    g.fillText(it.name, x + 6, top + 31)
    stage.setTime('day')
    if (only) {
      ;([['stand', 2.55], ['stand', 0.45], ['ride', 2.55], ['ride', 0.45]] as const).forEach(([mode, around], k) => portrait(id, mode, around, k * N * 3, HEAD))
      pair.bring(new Critter(id, 'ride'), it.beside ?? [-1.25, 0.1])
      world('day', riding, 0, HEAD + N * 3 + 4, 596, 396)
      pair.bring(new Critter(id, 'stand'), [-0.95, 0])
      world('golden', sitting, 604, HEAD + N * 3 + 4, 596, 396)
      return
    }
    portrait(id, 'stand', 2.55, x + 6, top + HEAD)
    portrait(id, 'stand', 0.45, x + 6, top + HEAD + N * 3)
    portrait(id, 'ride', 2.1, x + 6, top + HEAD + N * 6)
    const y = top + HEAD + N * 9 + 8
    pair.bring(new Critter(id, 'ride'), it.beside ?? [-1.25, 0.1])
    world('day', riding, x, y)
    pair.bring(new Critter(id, 'stand'), [-0.95, 0])
    world('golden', sitting, x, y + WORLD)
  })
  app.append(all)
  void saveSheet(all, only ? `mascot-${only}` : set ? `mascots-${set.replaceAll(',', '-')}` : 'mascots').then(() => (document.title = 'done'))
}
