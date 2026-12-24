import { guide, landed, type Entry, type Key } from '../game/guide'
import { actPose, Preview } from '../rider/preview'
import type { Outfit } from '../rider/rider'
import { calm } from './steps'

type Worn = Required<Outfit>
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const touch = matchMedia('(pointer: coarse)')
const ARROW = (turn: string) => `<svg class="${turn}" aria-hidden="true"><use href="#arrow"/></svg>`
const WORDS: Record<Key, [key: string, thumb: string, said: string]> = {
  left: [ARROW('l'), ARROW('l'), 'left'],
  right: [ARROW('r'), ARROW('r'), 'right'],
  up: [ARROW(''), ARROW(''), 'up'],
  down: [ARROW('d'), ARROW('d'), 'down'],
  grab: ['Shift', 'Low right', 'grab'],
  style: ['Space', 'High right', 'style'],
  then: ['then', 'then', 'then'],
  hold: ['and keep holding', 'and keep holding', 'and keep holding'],
}
const keys = (list: Key[]) => list.map((k) => {
  const [key, thumb] = WORDS[k]
  return k === 'then' || k === 'hold' ? `<i>${key}</i>` : `<kbd>${touch.matches ? thumb : key}</kbd>`
}).join('')

/** The trick guide: a list to choose from and the rider acting out the one you chose. */
export function tricks(outfit: Worn) {
  const box = $<HTMLDialogElement>('tricks')
  const list = $('trick-list')
  let view: Preview | null = null
  let shown: Entry
  let from = 0

  const show = (entry: Entry) => {
    shown = entry
    from = performance.now()
    list.querySelectorAll<HTMLElement>('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === entry.id)))
    $('trick-name').textContent = entry.name
    $('trick-keys').innerHTML = keys(entry.keys)
    $('trick-how').textContent = entry.how
    view?.draw(1, pose(calm.matches ? 1.6 : 0), angle())
  }
  const pose = (t: number) => actPose(shown.act, t)
  const angle = () => (outfit.ride === 'board' ? 0.75 : 0.5)

  const fill = () => {
    const parts = guide(outfit.ride)
    const all = parts.flatMap((p) => p.entries)
    list.innerHTML = parts.map((p) => `<section><h3>${p.title}</h3><p>${p.note}</p>${p.entries.map((e) => {
      const done = landed.has(outfit.ride, e.id)
      return `<button data-id="${e.id}"${done ? ' class="done"' : ''}><strong>${e.name}</strong><span class="keys">${keys(e.keys)}</span>${done ? '<small>Landed</small>' : ''}</button>`
    }).join('')}</section>`).join('')
    const count = all.filter((e) => landed.has(outfit.ride, e.id)).length
    $('trick-count').textContent = count ? `${count} of ${all.length} landed` : `${all.length} to learn, all in the air.${touch.matches ? ' Arrows are your left thumb.' : ''}`
    show(all.find((e) => e.id === shown?.id) ?? all[0])
  }
  list.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-id]')
    const entry = b && guide(outfit.ride).flatMap((p) => p.entries).find((x) => x.id === b.dataset.id)
    if (entry) show(entry)
  })

  const loop = (now: number) => {
    if (!box.open) return
    if (!calm.matches) view!.draw(now / 1000, pose((now - from) / 1000), angle())
    requestAnimationFrame(loop)
  }
  const open = () => {
    view ??= new Preview($<HTMLCanvasElement>('trick-view'), 144, 112)
    view.wear(outfit)
    box.showModal()
    fill()
    list.scrollTop = 0
    requestAnimationFrame(loop)
  }
  document.querySelectorAll('[data-tricks]').forEach((b) => b.addEventListener('click', open))
  $('tricks-close').addEventListener('click', () => box.close())

  /** The board or skis changed, maybe with the guide's own switch. */
  return (next: Outfit) => {
    Object.assign(outfit, next)
    view?.wear(next)
    if (box.open) fill()
  }
}
