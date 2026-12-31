import { guide, landed, type Entry, type Key } from '../game/guide'
import { hand } from '../game/hand'
import { lesson, type Lesson } from '../game/thumbs'
import { actPose, Preview } from '../rider/preview'
import type { Outfit } from '../rider/rider'
import { rove } from './keyboard'
import { calm } from './steps'

type Worn = Required<Outfit>
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
/** Shown for keys or for two thumbs on a phone. Starts with what you have in front of you. */
let phone = matchMedia('(pointer: coarse)').matches
/** Slower with thumbs, so there is time to see what they do. actPose starts again after LOOP. */
const SLOW = 0.6, LOOP = 3.4
const ARROW = (turn: string) => `<svg class="${turn}" aria-hidden="true"><use href="#arrow"/></svg>`
const WORDS: Record<Key, [key: string, thumb: string, said: string]> = {
  left: [ARROW('l'), ARROW('l'), 'left'],
  right: [ARROW('r'), ARROW('r'), 'right'],
  up: [ARROW(''), ARROW(''), 'up'],
  down: [ARROW('d'), ARROW('d'), 'down'],
  grab: ['Shift', 'Low', 'grab'],
  style: ['Space', 'High', 'style'],
  then: ['then', 'then', 'then'],
  jump: ['Space', 'Hold', 'jump'],
  hold: ['and keep holding', 'and keep holding', 'and keep holding'],
}
const keys = (list: Key[]) => list.map((k) => {
  const [key, thumb, said] = WORDS[k]
  return k === 'then' || k === 'hold' ? `<i>${key}</i>` : `<kbd><span aria-hidden="true">${phone ? thumb : key}</span><span class="sr">${phone ? said : k === 'grab' || k === 'style' ? key : said} </span></kbd>`
}).join('')

/** The trick guide: a list to choose from and the rider acting out the one you chose. */
export function tricks(outfit: Worn) {
  const box = $<HTMLDialogElement>('tricks')
  const list = $('trick-list')
  let view: Preview | null = null
  let shown: Entry
  let from = 0
  let learn: Lesson
  const [zone, lt, rt] = ['.zone', '.lt', '.rt'].map((q) => box.querySelector<HTMLElement>(q)!)

  const show = (entry: Entry) => {
    shown = entry
    from = performance.now()
    list.querySelectorAll<HTMLElement>('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === entry.id)))
    $('trick-name').textContent = entry.name
    $('trick-keys').innerHTML = keys(entry.keys)
    $('trick-how').textContent = entry.how
    learn = lesson(entry)
    $('trick-steps').innerHTML = learn.steps.map((s) => `<li>${s.say}</li>`).join('')
    draw(1, calm.matches ? 1.6 : 0)
    hands(calm.matches ? 1.6 : 0)
  }
  const pose = (t: number) => actPose(shown.act, t)
  /** The wide picture stands further back, so nobody jumps out of it. */
  const draw = (now: number, t: number) => (view?.over(shown.act, t), view?.draw(now, pose(t), outfit.ride === 'board' ? 0.75 : 0.5, ...(phone ? [6.6, 1.4] : [])))

  /** Both thumbs, the part of the screen they are on, and the line that says so. */
  const hands = (t: number) => {
    if (!phone) return
    const { left, right, step } = learn.at(t % LOOP)
    lt.classList.toggle('on', !!left)
    lt.style.translate = left ? `${left.x * 60}% ${left.y * 60}%` : ''
    rt.classList.toggle('on', !!right)
    rt.dataset.at = zone.dataset.at = right ?? ''
    ;[...$('trick-steps').children].forEach((li, i) => li.classList.toggle('on', i === step))
  }

  const mode = () => {
    box.classList.toggle('phone-mode', phone)
    box.querySelectorAll<HTMLElement>('[data-with]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.with === 'phone') === phone)))
    // The picture is a phone held sideways, or just a picture.
    view!.size(phone ? 230 : 144, 112)
    fill()
  }
  box.querySelectorAll<HTMLElement>('[data-with]').forEach((b) => b.addEventListener('click', () => {
    phone = b.dataset.with === 'phone'
    mode()
  }))

  const fill = () => {
    const parts = guide(outfit.ride)
    const all = parts.flatMap((p) => p.entries)
    list.innerHTML = parts.map((p) => `<section><h3>${p.title}</h3><p>${p.note}</p>${p.entries.map((e) => {
      const done = landed.has(outfit.ride, e.id)
      return `<button data-id="${e.id}"${done ? ' class="done"' : ''}><strong>${e.name}</strong><span class="keys">${keys(e.keys)}</span>${done ? '<small>Landed</small>' : ''}</button>`
    }).join('')}</section>`).join('')
    const count = all.filter((e) => landed.has(outfit.ride, e.id)).length
    $('trick-count').textContent = count ? `${count} of ${all.length} landed` : `${all.length} to learn.${phone ? ` Arrows are your ${hand.lefty ? 'right' : 'left'} thumb.` : ''}`
    show(all.find((e) => e.id === shown?.id) ?? all[0])
    rove(list)
  }
  // The rider does whichever trick the keyboard is on.
  for (const kind of ['click', 'focusin']) list.addEventListener(kind, (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-id]')
    const entry = b && guide(outfit.ride).flatMap((p) => p.entries).find((x) => x.id === b.dataset.id)
    if (entry && (e.type === 'click' || entry.id !== shown.id)) show(entry)
  })

  const loop = (now: number) => {
    if (!box.open) return
    if (!calm.matches) {
      const t = Math.max(0, ((now - from) / 1000) * (phone ? SLOW : 1))
      draw(now / 1000, t)
      hands(t)
    }
    requestAnimationFrame(loop)
  }
  const open = () => {
    view ??= new Preview($<HTMLCanvasElement>('trick-view'), 144, 112)
    view.wear(outfit)
    box.showModal()
    mode()
    list.scrollTop = 0
    requestAnimationFrame(loop)
  }
  document.querySelectorAll('[data-tricks]').forEach((b) => b.addEventListener('click', open))

  hand.watch(() => box.open && fill())

  /** The board or skis changed, maybe with the guide's own switch. */
  return (next: Outfit) => {
    Object.assign(outfit, next)
    view?.wear(next)
    if (box.open) fill()
  }
}
