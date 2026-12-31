import type { TimeId } from '../look/palettes'
import { BOARDS, type BoardId, type Ride } from '../rider/board'
import { OUTFITS } from '../rider/outfits'
import type { Outfit } from '../rider/rider'
import { SHAPES } from '../rider/shapes'
import { surprise } from '../rider/wardrobe'
import { INTERNAL_HEIGHT, Stage } from '../world/stage'
import type { Ask } from './acts'
import { saveSheet } from './lookSheet'
import { FROM, poseAt } from './poses'

/** The same numbers for the same seed, every time. */
export const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const POSES: [string, Ask, number][] = [['Riding', {}, 0], ['Carving', { carve: 1 }, 0], ['Grab', { grab: 1, lift: 1, high: 1.1 }, 1], ['Tuck', { crouch: 1 }, 0], ['Sitting', { sit: 1, go: 0 }, 0]]

/** /lab?sheet=outfits&seed=1: twelve random outfits at game size, riding, carving, grabbing, tucked and sitting.
    Takes &ride=skis and &time=night; &ready=1 shows the ready outfits instead. */
export function outfitSheet(app: HTMLElement, params: URLSearchParams) {
  const ride: Ride = params.get('ride') === 'skis' ? 'skis' : 'board'
  const [W, H, S] = [92, 124, 2]
  const rows: { name: string; wear: Outfit; ask: Ask; n: number }[][] = []
  const shapes = (id: string) => ({ board: id, skis: id })
  const rnd = seeded(Number(params.get('seed') ?? 1))
  const one = <T>(list: T[]) => list[Math.floor(rnd() * list.length)]
  const ready = Object.values(OUTFITS)
  const outfits = params.has('ready') ? ready.map((o): Outfit => ({ look: o.look, board: o.board })) : Array.from({ length: 12 }, (): Outfit => ({ look: surprise(rnd), board: one(Object.keys(BOARDS)) as BoardId, shapes: shapes(one(Object.keys(SHAPES[ride]))) }))
  for (const [name, ask, n] of POSES) rows.push(outfits.map((wear, i) => ({ name: params.has('ready') ? ready[i].name : i ? String(i + 1) : name, wear, ask, n })))

  const source = document.createElement('canvas')
  const stage = new Stage(source)
  stage.setTime((params.get('time') ?? 'day') as TimeId)
  stage.setSize(480, INTERNAL_HEIGHT, S)
  const all = document.createElement('canvas')
  const cols = Math.max(...rows.map((r) => r.length))
  all.width = W * S * cols
  all.height = H * S * rows.length
  all.style.cssText = 'width:100%;image-rendering:pixelated'
  const g = all.getContext('2d')!
  g.imageSmoothingEnabled = false
  g.font = '700 18px sans-serif'
  let worst = 0
  rows.forEach((row, r) => row.forEach((shot, i) => {
    stage.rider.wear({ board: 'gates', shapes: shapes('classic'), ...shot.wear, ride })
    for (let k = 0; k < 60; k++) stage.rider.update(i * 40 + r * 700 + k / 60, poseAt(FROM, shot.ask, shot.n, ride))
    stage.render(i * 40 + r * 700 + 1, poseAt(FROM, shot.ask, shot.n, ride))
    worst = Math.max(worst, stage.stats.calls)
    const [x, y] = [i * W * S, r * H * S]
    g.drawImage(source, (240 - W / 2 + (shot.ask.carve ?? 0) * 26) * S, (INTERNAL_HEIGHT - H - 26) * S, W * S, H * S, x, y, W * S, H * S)
    g.fillStyle = '#1c1533'
    g.fillText(shot.name, x + 6, y + 20)
  }))
  app.append(all)
  void saveSheet(all, `outfits-${params.has('ready') ? 'ready-' : ''}${ride}`).then(() => (document.title = `done, ${worst} draw calls at most, ${stage.stats.triangles ?? '?'} triangles`))
}
