import { Arrival, LOCALS, READY } from '../mascot/arrival'
import { CREATURES } from '../mascot/creatures'
import { purse } from '../game/purse'
import { met, remember } from '../game/yours'
import { PLACES, type PlaceId } from '../look/places'
import type { PetId } from '../mascot/pets'
import { actPose, Preview } from '../rider/preview'
import { setLabel } from './buttons'
import { cross } from './cards'
import './joined.css'
import { calm } from './steps'

/** The picture in its own pixels, and where it is seen from: in front, a little to the side. */
const [W, H] = [140, 100]
export const FROM = [2.45, 2.75, 0.66] as const
export const SIZE = [W, H] as const

let box: HTMLDialogElement | null = null
function make() {
  box = document.createElement('dialog')
  box.id = 'joined'
  box.setAttribute('aria-labelledby', 'joined-h')
  box.innerHTML = `<canvas width="${W}" height="${H}" aria-hidden="true"></canvas><div><h2 id="joined-h"></h2><p></p><div class="row"><button class="go"><span class="t"></span></button><button class="quiet"><span class="t">Not now</span></button></div></div>`
  box.querySelector('.quiet')!.addEventListener('click', () => box!.close())
  document.body.append(box)
  cross(box)
  return box
}

/** The pet that comes with a mountain, the first time: it climbs out of the snow and gets on its board. pick: it rides along from here. App only. */
export function meet(place: PlaceId, pick: (id: PetId) => void) {
  const id = LOCALS[place]
  if (!purse.has(`place:${place}`) || met().includes(id) || document.querySelector('dialog[open]')) return
  remember(id)
  const card = box ?? make()
  const { name, what, habit } = CREATURES[id]
  card.querySelector('h2')!.textContent = `${name} comes with ${PLACES[place].ride}`
  card.querySelector('p')!.textContent = `${what} ${habit}`
  const yes = card.querySelector<HTMLElement>('.go')!
  setLabel(yes, `Ride with ${name}`)
  yes.onclick = () => { card.close(); pick(id) }
  const old = card.querySelector('canvas')!
  const canvas = old.cloneNode() as HTMLCanvasElement
  old.replaceWith(canvas)
  card.showModal()
  let view: Preview
  // Without a picture there are still the words.
  try { view = new Preview(canvas, W, H, new Arrival(id)) } catch { return }
  const nobody = actPose({}, 3.3)
  const from = performance.now()
  const draw = (now: number) => {
    view.draw(calm.matches ? READY : Math.max(0, now - from) / 1000, nobody, ...FROM)
    if (card.open && !calm.matches) requestAnimationFrame(draw)
  }
  draw(from)
  card.addEventListener('close', () => view.end(), { once: true })
}
