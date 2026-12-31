import { boardOf, type Ride } from '../rider/board'
import type { Outfit } from '../rider/rider'
import { PLAIN, SHAPES, type Shapes } from '../rider/shapes'
import { tidy } from '../rider/wardrobe'

type Worn = Required<Outfit>
export interface Kept extends Worn { id: string; name: string }
const KEY = 'snope-outfits'
/** Enough for a season, and the list stays quick to look through. */
export const ROOM = 30

/** Whatever was saved, made whole again: things that no longer exist become the plain ones. */
const mend = (from: unknown, i: number): Kept => {
  const o = (from && typeof from === 'object' ? from : {}) as Record<string, unknown>
  const s = (o.shapes ?? {}) as Record<string, unknown>
  const shape = (ride: Ride) => (Object.hasOwn(SHAPES[ride], String(s[ride])) ? String(s[ride]) : PLAIN[ride])
  return {
    id: String(o.id ?? `s${i}`), name: String(o.name || `Outfit ${i + 1}`).slice(0, 18), look: tidy(o.look), ride: o.ride === 'skis' ? 'skis' : 'board',
    board: boardOf(o.board), shapes: { board: shape('board'), skis: shape('skis') } satisfies Shapes,
  }
}
let list: Kept[] = []
try {
  const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
  if (Array.isArray(saved)) list = saved.slice(0, ROOM).map(mend)
} catch { /* private window, or something odd: start empty */ }
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(list)); return true } catch { return false }
}
const sign = ({ look, ride, board, shapes }: Worn) => JSON.stringify([Object.entries(look).filter(([k]) => k !== 'poles' || ride === 'skis').sort().map(([k, v]) => [k, ...v]), ride, board, shapes[ride]])

/** Outfits you put away, on this device. */
export const closet = {
  get all(): readonly Kept[] { return list },
  /** The saved one that is exactly this, if there is one. */
  same: (worn: Worn) => list.find((o) => sign(o) === sign(worn)),
  /** Puts it away. ok: whether it will still be there next time. */
  add({ look, ride, board, shapes }: Worn) {
    // The first number nobody uses.
    let n = 1
    while (list.some((o) => o.name === `Outfit ${n}`)) n++
    const one: Kept = { id: `s${Date.now()}`, name: `Outfit ${n}`, look: structuredClone(look), ride, board, shapes: { ...shapes } }
    list = [one, ...list]
    return { one, ok: save() }
  },
  rename(id: string, name: string) {
    const one = list.find((o) => o.id === id)
    if (one && name.trim()) one.name = name.trim().slice(0, 18)
    save()
  },
  drop(id: string) {
    list = list.filter((o) => o.id !== id)
    save()
  },
}

/** Names are typed by people: never let them become part of the page. */
export const plain = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
