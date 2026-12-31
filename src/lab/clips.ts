import { demoPose } from '../game/demo'
import type { TimeId } from '../look/palettes'
import type { PlaceId } from '../look/places'
import type { Ride } from '../rider/board'
import { OUTFITS, type Ready } from '../rider/outfits'
import type { Pose } from '../rider/pose'
import { HOUSE } from '../rider/wardrobe'
import { INTERNAL_HEIGHT, Stage } from '../world/stage'
import { saveSheet } from './lookSheet'

const SCALE = 2
const FPS = 16

/** One part of a clip. Between shots, the next one arrives behind a stepped slope. */
interface Shot { place: PlaceId; light: TimeId; ride: Ride; fit?: Ready }
interface Clip { name: string; width: number; seconds: number; shots: Shot[]; at: (t: number) => [number, Pose] }

const seated = (): Pose => ({ ...demoPose(12.1), speed: 0, carve: 0, heading: 0, crouch: 0, sit: 1 })
const day = (place: PlaceId, ride: Ride = 'board'): Shot[] => (['day', 'golden', 'night'] as const).map((light) => ({ place, light, ride }))
const riding = (from: number) => (t: number): [number, Pose] => [t + from, demoPose(t + from)]
const place = (id: PlaceId, ride: Ride, from: number): Clip => ({ name: id, width: 480, seconds: 4.5, shots: day(id, ride), at: riding(from) })

// In each loop the last wipe leads back into the first shot.
const CLIPS: Clip[] = [
  {
    name: 'ride', width: 600, seconds: 8.8, at: riding(10),
    shots: [
      { place: 'alps', light: 'day', ride: 'board' }, { place: 'japan', light: 'golden', ride: 'skis' },
      { place: 'norway', light: 'night', ride: 'board' }, { place: 'patagonia', light: 'day', ride: 'skis' },
    ],
  },
  { name: 'trick', width: 300, seconds: 2.5, shots: day('alps').slice(0, 1), at: (t) => { const from = jumpAt() - 0.6; return riding(from)(t) } },
  { name: 'sit', width: 440, seconds: 7.5, shots: day('alps'), at: (t) => [t, seated()] },
  {
    name: 'outfits', width: 480, seconds: 10, at: (t) => riding(jumpAt() - 0.35)(t % 2),
    shots: Object.values(OUTFITS).map((fit, i) => ({ place: (['norway', 'alps', 'patagonia', 'japan', 'alps'] as const)[i % 5], light: (['day', 'night', 'day', 'golden', 'day'] as const)[i % 5], ride: i % 2 ? 'skis' : 'board', fit })),
  },
  place('alps', 'board', 11), place('japan', 'skis', 11), place('norway', 'board', 11), place('patagonia', 'skis', 11),
]

/** When the self-riding run leaves its first jump. */
function jumpAt() {
  let t = 1
  while (!demoPose(t).air) t += 0.05
  return t
}

/** /lab?sheet=clips&only=ride,trick: frames for moving pictures. */
export async function clips(app: HTMLElement, params: URLSearchParams) {
  const only = params.get('only')?.split(',')
  const source = document.createElement('canvas')
  const stage = new Stage(source)
  const out = document.createElement('canvas')
  const g = out.getContext('2d')!
  app.append(out)
  for (const c of CLIPS.filter((k) => !only || only.includes(k.name))) {
    stage.setSize(c.width, INTERNAL_HEIGHT, SCALE)
    out.width = source.width
    out.height = source.height
    const total = Math.round(c.seconds * FPS)
    const shot = c.seconds / c.shots.length
    let now: PlaceId | null = null
    const show = (i: number, t: number) => {
      const { place, light, ride, fit } = c.shots[i % c.shots.length]
      if (place !== now) stage.setPlace((now = place))
      stage.rider.wear({ board: fit?.board ?? 'gates', ride, look: fit?.look ?? HOUSE })
      stage.setTime(light)
      stage.render(...c.at(t))
      g.drawImage(source, 0, 0)
    }
    for (let f = 0; f < total; f++) {
      const t = f / FPS
      const i = Math.min(c.shots.length - 1, Math.floor(t / shot))
      show(i, t)
      const p = c.shots.length > 1 ? (t - i * shot - (shot - 0.75)) / 0.75 : 0
      if (p > 0) {
        const rows = 14
        g.save()
        g.beginPath()
        for (let r = 0; r < rows; r++) {
          const x = Math.round(Math.max(0, Math.min(1, p * 1.4 - ((r + 1) / rows) * 0.4)) * 50) / 50
          g.rect(0, Math.floor((r * out.height) / rows), x * out.width, Math.ceil(out.height / rows) + 1)
        }
        g.clip()
        show(i + 1, i === c.shots.length - 1 ? t - c.seconds : t)
        g.restore()
      }
      await saveSheet(out, `clip-${c.name}-${String(f).padStart(3, '0')}`)
    }
  }
  document.title = 'done'
}
