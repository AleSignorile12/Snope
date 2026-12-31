import { priceOf } from '../game/prices'
import { purse } from '../game/purse'
import { PLACES, type PlaceId } from '../look/places'
import { setLabel } from './buttons'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export const many = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'coin' : 'coins'}`
/** What is in the purse, in words, against a price. */
export const short = (cost: number) => (purse.coins >= cost ? `You have ${many(purse.coins)}.` : `You have ${many(purse.coins)}. ${many(cost - purse.coins)} to go.`)

/** Keeps every coin count and every padlock on the page up to date. */
export function counters() {
  purse.watch(() => {
    document.querySelectorAll('[data-coins]').forEach((e) => (e.textContent = purse.coins.toLocaleString('en-US')))
    document.querySelectorAll<HTMLElement>('[data-place], [data-next]').forEach((b) => {
      const id = b.dataset.place ?? b.dataset.next!
      const locked = !purse.has(`place:${id}`)
      b.classList.toggle('locked', locked)
      if (locked) b.title = `Opens for ${many(priceOf(`place:${id}`))}`
      else b.removeAttribute('title')
    })
  })
}

/** A mountain that is still closed: open it, or do something else. then runs once it is yours. */
export function unlock(place: PlaceId, then: () => void, instead?: { label: string; go: () => void }) {
  const box = $<HTMLDialogElement>('shop')
  const key = `place:${place}`
  const cost = priceOf(key)
  $('shop-h').textContent = `${PLACES[place].name} is still closed`
  $('shop-line').textContent = `${PLACES[place].note} ${PLACES[place].news} It opens for ${many(cost)}. ${short(cost)}${purse.coins < cost ? ' Land tricks to earn more.' : ''}`
  const [buy, no] = [$<HTMLButtonElement>('shop-buy'), $('shop-no')]
  buy.disabled = purse.coins < cost
  setLabel(buy, `Open for ${cost.toLocaleString('en-US')}`)
  setLabel(no, instead?.label ?? 'Not now')
  buy.onclick = () => {
    if (!purse.buy([key])) return
    box.close()
    then()
  }
  no.onclick = () => {
    box.close()
    instead?.go()
  }
  box.showModal()
}
