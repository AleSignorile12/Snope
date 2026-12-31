import { artOf, boardOf, BOARDS, type BoardId, type Graphic, type Ride } from '../rider/board'
import { priceOf, shelved } from '../game/prices'
import { purse } from '../game/purse'
import { setLabel } from './buttons'
import { glide } from './glide'
import { gearView } from './gearView'
import { saved } from './wardrobe'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const all = <T extends HTMLElement = HTMLElement>(q: string) => [...document.querySelectorAll<T>(q)]
const store = {
  get: (k: string) => { try { return localStorage.getItem(k) } catch { return null } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* private window */ } },
}

/** Board or skis, and which design. What you pick on the page is what you ride. */
/** Hands back a way to choose the design from elsewhere. */
export function gear(wear: (outfit: { board: BoardId; ride: Ride }) => void) {
  const ids = Object.keys(BOARDS) as Graphic[]
  let board: BoardId = boardOf(store.get('snope-board'))
  let { ride } = saved()
  wear({ board, ride })
  const view = gearView($<HTMLCanvasElement>('gear'), all('.tags span'), board, ride)

  /* In from the side, turned to you, taken apart, back together. Then you pick yours. */
  const box = $('boards')
  const steps = all('.step')
  const follow = () => {
    const r = box.getBoundingClientRect()
    if (r.top > innerHeight || r.bottom < 0) return
    const u = (glide.y - scrollY - r.top) / innerHeight
    const part = (v: number) => Math.max(0, Math.min(1, v))
    view.scroll(u < 0 ? part(1 + u * 1.1) : 1 + part((u - 0.25) / 0.75) + part((u - 1.45) / 0.65))
    steps.forEach((s, i) => s.classList.toggle('on', i === (u < 1.75 ? 0 : 1)))
  }
  glide.on(follow)
  addEventListener('resize', follow)
  follow()

  const rides = all('[data-ride]')
  const markRide = () => rides.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ride === ride)))
  rides.forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.ride === ride) return
    ride = b.dataset.ride as Ride
    markRide()
    view.ride(ride)
    wear({ board, ride })
    store.set('snope-ride', ride)
  }))
  markRide()

  $('turn').addEventListener('click', view.turn)
  const picks = $('picks')
  // The rest hang in the wardrobe.
  const few = (shelved(ids, 'art', purse.has) as Graphic[]).slice(0, 6)
  picks.innerHTML = few.map((id) => `<button role="radio" data-board="${id}"><strong>${BOARDS[id].name}</strong><em class="purse"></em><span>${BOARDS[id].note}</span></button>`).join('')
  /** A design that is only being looked at. */
  let trying: BoardId | null = null
  const buy = $<HTMLButtonElement>('gear-buy')
  const mark = () => {
    const now = artOf(trying ?? board)
    buy.hidden = !trying
    $('turn').hidden = !!trying
    if (trying) {
      const cost = priceOf(`art:${trying}`)
      buy.disabled = purse.coins < cost
      setLabel(buy, purse.coins < cost ? `${cost - purse.coins} coins to go` : `Buy for ${cost}`)
    }
    all('[data-board]').forEach((b) => {
      const on = b.dataset.board === now
      const price = b.querySelector<HTMLElement>('em')!
      price.hidden = purse.has(`art:${b.dataset.board}`)
      price.innerHTML = `${priceOf(`art:${b.dataset.board}`)}<span class="sr"> coins. </span>`
      b.setAttribute('aria-checked', String(on))
      b.tabIndex = on || (!few.includes(now) && b.dataset.board === few[0]) ? 0 : -1
    })
  }
  const choose = (id: BoardId) => {
    // Already painted: that is the plain one you have.
    if (id === 'plain' && artOf(board) === 'plain') id = board
    if (!purse.has(`art:${artOf(id)}`)) {
      trying = id
      mark()
      view.design(id)
      return
    }
    if (id === board && !trying) return
    trying = null
    board = id
    mark()
    view.design(id)
    wear({ board, ride })
    store.set('snope-board', id)
  }
  picks.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-board]')
    if (b) choose(b.dataset.board as BoardId)
  })
  picks.addEventListener('keydown', (e) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    choose(few[(Math.max(0, few.indexOf(artOf(trying ?? board))) + step + few.length) % few.length])
    picks.querySelector<HTMLElement>('[tabindex="0"]')!.focus()
  })
  buy.addEventListener('click', () => {
    if (trying && purse.buy([`art:${trying}`])) choose(trying)
  })
  purse.watch(mark)
  return choose
}
