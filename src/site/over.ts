import { purse } from '../game/purse'
import { many } from './shop'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
/** How you hold your phone, whether things move and what the radio plays are settings, not progress. */
const KEPT = ['snope-lefty', 'snope-motion', 'snope-radio']
const wipe = (from: () => Storage) => {
  try {
    const box = from()
    Object.keys(box).filter((k) => k.startsWith('snope-') && !KEPT.includes(k)).forEach((k) => box.removeItem(k))
  } catch { /* private window: nothing was saved */ }
}

/** The way back to a first visit, at the very bottom of the page. Always asks first. */
export function over() {
  const box = $<HTMLDialogElement>('over')
  $('over-ask').addEventListener('click', () => {
    $('over-line').textContent = `This wipes ${purse.coins ? `your ${many(purse.coins)}` : 'your coins'}, the clothes and mountains you bought, everything you found, the tricks you learned, your best score, your outfit and the ones you saved. It can’t be undone.`
    box.showModal()
  })
  $('over-no').addEventListener('click', () => box.close())
  $('over-yes').addEventListener('click', () => {
    wipe(() => localStorage)
    wipe(() => sessionStorage)
    // Back in at the top, like the first time.
    history.scrollRestoration = 'manual'
    scrollTo({ top: 0, behavior: 'instant' })
    location.reload()
  })
}
