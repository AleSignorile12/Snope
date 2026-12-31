import type { Company } from '../game/company'
import { purse } from '../game/purse'
import { yours } from '../game/yours'
import { PLACES, type PlaceId } from '../look/places'
import type { Buried } from '../mascot/buried'
import { Gathering } from '../mascot/gathering'
import { APP, PETS, type PetId } from '../mascot/pets'
import { setLabel } from './buttons'
import { cross } from './cards'
import './friends.css'
import { calm } from './steps'

let box: HTMLDialogElement | null = null
const $ = <T extends HTMLElement = HTMLElement>(q: string) => box!.querySelector<T>(q)!
function make() {
  box = document.createElement('dialog')
  box.id = 'friends'
  box.setAttribute('aria-labelledby', 'friends-h')
  box.innerHTML = `<div class="snow"></div><div class="hello"><h2 id="friends-h">Who comes along?</h2><p>Two at most. The rest will wait.</p></div><div class="who" role="group" aria-labelledby="friends-h"></div>
<section class="tells" aria-live="polite" hidden><h3></h3><div></div><p class="how"></p><div class="row"><button class="go"><span class="t"></span></button><button class="quiet" data-all><span class="t">Everybody</span></button></div></section>`
  document.body.append(box)
  cross(box)
  // A mountain was just opened from here: its film is about to start.
  purse.watch(() => { if (box!.open && opening && purse.has(`place:${opening}`)) box!.close() })
}
let opening: PlaceId | null = null

/** Your pets, all in one place out in the snow. Choose one and you go up to it: who it is, and whether it comes along. unlock: opens the card of a mountain that is still closed. first: go straight up to this one. */
export async function friends(company: Company, unlock: (place: PlaceId) => void, first?: string) {
  const have = yours()
  let hidden: Buried[] = []
  /** Who is under the snow, and what brings them out. The website has nothing of this. */
  let snow: typeof import('../mascot/buried') | null = null
  if (import.meta.env.MODE === 'app' || (import.meta.env.DEV && APP)) hidden = (snow = await import('../mascot/buried')).buried(have)
  if (box?.open) return
  if (!box) make()
  const card = box!
  opening = null
  // On the website there is one pet, and you go straight up to him.
  const only = have.length + hidden.length === 1 ? have[0] : null
  const [who, tells] = [$('.who'), $('.tells')]
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  $('.snow').replaceChildren(canvas)
  card.showModal()

  let scene: Gathering | null = null
  try { scene = new Gathering(canvas, have, [...hidden]) } catch { /* No picture: the names and the words are still there. */ }
  const born = performance.now()
  const now = () => (calm.matches ? 4 : (performance.now() - born) / 1000 + 4)
  const redraw = () => { if (calm.matches) scene?.draw(now()) }

  const names = () => who.innerHTML = [...have.map((id) => `<button data-id="${id}"><span>${PETS[id].name}</span></button>`), ...hidden.map((h) => `<button data-id="${h.id}" class="snowed"><span>${h.sees}</span></button>`)].join('')
  names()
  const marks = () => who.querySelectorAll<HTMLElement>('[data-id]').forEach((b) => b.classList.toggle('along', company.mine.includes(b.dataset.id as PetId)))
  const layout = () => {
    const [w, h] = [card.clientWidth, card.clientHeight]
    // Whole steps, so every pixel is as large as the next one.
    const step = Math.min(w, h) >= 560 ? 4 : 3
    const [cw, ch] = [Math.ceil(w / step), Math.ceil(h / step)]
    canvas.style.cssText = `width:${cw * step}px;height:${ch * step}px`
    scene?.size(cw, ch)
    for (const b of scene?.boxes() ?? []) {
      const e = who.querySelector<HTMLElement>(`[data-id="${b.id}"]`)
      if (e) e.style.cssText = `left:${((b.x - b.half) * cw * step).toFixed()}px;width:${(b.half * 2 * cw * step).toFixed()}px;top:${(b.top * ch * step).toFixed()}px;height:${((b.y - b.top) * ch * step + 24).toFixed()}px;z-index:${Math.round(b.y * 100)}`
    }
    redraw()
  }

  let near: string | null = null
  const [go, back] = [$<HTMLButtonElement>('.go'), $('[data-all]')]
  const fill = (said = '') => {
    const pet = have.includes(near as PetId) ? PETS[near as PetId] : null
    const heap = hidden.find((h) => h.id === near)
    const sale = heap ? snow!.offer(heap.id) : null
    const along = company.mine.includes(near as PetId)
    tells.querySelector('h3')!.textContent = pet?.name ?? heap!.sees
    tells.querySelector('div')!.innerHTML = (pet?.about ?? [heap!.says]).map((line) => `<p>${line}</p>`).join('')
    tells.querySelector('.how')!.textContent = said || (along ? 'Rides with you.' : pet ? '' : sale ? sale.how : heap!.place ? `Comes with ${PLACES[heap!.place].name}.` : near === 'tappo' ? 'Comes with the Alps.' : 'Not out yet.')
    go.hidden = !pet && !heap?.place && !sale?.label
    go.disabled = !!sale && !sale.enough
    if (!go.hidden) setLabel(go, sale?.label ? sale.label : pet ? (along ? `Send ${pet.name} home` : `Take ${pet.name} along`) : `Open ${PLACES[heap!.place!].name}`)
  }
  const choose = (id: string | null) => {
    const old = near
    near = id
    card.classList.toggle('near', !!id)
    tells.hidden = !id
    who.inert = !!id
    scene?.look(id, now(), calm.matches)
    if (id) {
      fill()
      ;(go.hidden || go.disabled ? back : go).focus({ preventScroll: true })
    } else who.querySelector<HTMLElement>(`[data-id="${old}"]`)?.focus({ preventScroll: true })
    redraw()
  }

  who.onclick = (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-id]'); if (b) choose(b.dataset.id!) }
  back.hidden = !!only
  back.onclick = () => choose(null)
  go.onclick = () => {
    const place = hidden.find((h) => h.id === near)?.place
    if (place) { opening = place; return unlock(place) }
    const id = near as PetId
    const sale = have.includes(id) ? null : snow?.offer(id)
    if (sale) {
      if (!sale.buy?.()) return
      // Yours from now on: out of the snow, with a name.
      have.push(id)
      hidden = hidden.filter((h) => h.id !== id)
      scene?.dig(id, calm.matches ? -9 : now())
      names(); marks(); layout()
      fill(`${PETS[id].name} is yours now.`)
      return go.focus({ preventScroll: true })
    }
    const before = [...company.mine]
    if (before.includes(id)) company.home(id)
    else company.pick(id)
    const out = before.find((p) => p !== id && !company.mine.includes(p))
    scene?.aboard(company.mine, now())
    marks()
    fill(out ? `Rides with you. ${PETS[out].name} makes room.` : before.includes(id) ? 'Went home.' : '')
    redraw()
  }
  // Escape goes back to everybody first, and leaves after that.
  card.oncancel = (e) => { if (near && !only) { e.preventDefault(); choose(null) } }

  scene?.aboard(company.mine, null)
  marks()
  card.classList.toggle('single', !!only)
  near = null
  const sizes = new ResizeObserver(layout)
  sizes.observe(card)
  layout()
  if (only) { choose(only); scene?.look(only, now(), true); redraw() }
  else { card.classList.remove('near'); tells.hidden = true; who.inert = false; scene?.look(null, now(), true); redraw(); if (first && hidden.some((h) => h.id === first)) choose(first) }
  const frame = () => {
    if (!card.open || calm.matches) return
    scene?.draw(now())
    requestAnimationFrame(frame)
  }
  frame()
  card.addEventListener('close', () => { sizes.disconnect(); scene?.end(); canvas.remove() }, { once: true })
}
