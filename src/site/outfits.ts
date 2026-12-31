import { dealt } from '../rider/blank'
import { BOARDS, type BoardId, type Ride } from '../rider/board'
import { OUTFITS } from '../rider/outfits'
import { actPose, Preview, type Act } from '../rider/preview'
import type { Outfit } from '../rider/rider'
import { surprise, type Look } from '../rider/wardrobe'
import { outfitKeys } from '../game/prices'
import { purse } from '../game/purse'
import { setLabel } from './buttons'
import { short } from './shop'
import { calm } from './steps'
import { Thumbs } from './thumbs'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
/** What the rider does over and over: jumps, so wings, capes and scarves have something to do. */
const ACTS: Record<Ride, Act[]> = {
  board: [{ moves: ['indy'] }, { half: 2 }, { moves: ['nose'] }],
  skis: [{ moves: ['daffy'] }, { half: 2 }, { moves: ['truck'] }],
}
const LOOP = 3.4

/** The row of ready outfits. Pick one and it is what you ride in; "Yours" is always the way back. */
export function outfits(worn: Required<Outfit>, wear: (next: Outfit) => void, graphic: (id: BoardId) => void) {
  const canvas = $<HTMLCanvasElement>('fits')
  const list = $('fit-row')
  const thumbs = new Thumbs()
  const view = new Preview(canvas, 200, 200)
  view.wear(worn)
  /** What you had on before trying things. */
  let mine = { look: worn.look, board: worn.board }
  let on = 'mine'
  let own = false
  let seen = false
  const buy = $<HTMLButtonElement>('fits-buy')
  const cost = (id: string) => purse.cost(outfitKeys(id))

  list.innerHTML = [['mine', { name: 'Yours' }] as const, ...Object.entries(OUTFITS)].map(([id, o]) => `<button data-fit="${id}"><img alt="" width="72" height="72">${id === 'mine' ? '' : '<em class="purse" hidden></em>'}<strong>${o.name}</strong></button>`).join('')
  const say = (text: string) => ($('fit-says').textContent = text)
  const mark = () => {
    // Yours first, then what is paid for, then from cheap to dear. Only moved when something changed: moving loses the focus.
    const rows = [...list.querySelectorAll<HTMLElement>('[data-fit]')]
    const price = (b: HTMLElement) => (b.dataset.fit === 'mine' ? -1 : cost(b.dataset.fit!))
    const sorted = [...rows].sort((a, b) => price(a) - price(b))
    if (sorted.some((b, i) => b !== rows[i])) list.append(...sorted)
    list.querySelectorAll<HTMLElement>('[data-fit]').forEach((b) => {
      const id = b.dataset.fit!
      b.setAttribute('aria-pressed', String(id === on))
      const price = b.querySelector('em')
      if (!price) return
      price.hidden = !cost(id)
      price.innerHTML = `${cost(id)}<span class="sr"> coins, </span>`
    })
    const open = Object.hasOwn(OUTFITS, on) ? cost(on) : 0
    buy.hidden = !open
    $('fits-random').hidden = !!open
    buy.disabled = purse.coins < open
    setLabel(buy, `Buy it all for ${open}`)
    if (!seen) return
    thumbs.fill([...list.querySelectorAll<HTMLElement>('[data-fit]')].map((b) => ({
      img: b.querySelector('img')!, view: [0.5, 3.1, 1.24], wear: { ride: 'skis', look: b.dataset.fit === 'mine' ? mine.look : OUTFITS[b.dataset.fit!].look },
    })))
  }
  const put = (id: string, look: Look, board: BoardId, words: string) => {
    on = id
    own = true
    wear({ look })
    graphic(board)
    own = false
    say(words)
    mark()
    if (calm.matches) paint(0)
  }
  /** On this rider only, until it is paid for. */
  const attempt = (id: string) => {
    on = id
    view.wear({ look: OUTFITS[id].look, board: OUTFITS[id].board })
    say(`${OUTFITS[id].note} ${short(cost(id))}`)
    mark()
    if (calm.matches) paint(0)
  }
  buy.addEventListener('click', () => {
    if (purse.buy(outfitKeys(on))) put(on, OUTFITS[on].look, OUTFITS[on].board, 'All yours. You’re wearing it.')
  })
  purse.watch(mark)
  list.addEventListener('click', (e) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-fit]')?.dataset.fit
    if (!id) return
    if (id === 'mine') put(id, mine.look, mine.board, 'Back in your own clothes.')
    else if (cost(id)) attempt(id)
    else put(id, OUTFITS[id].look, OUTFITS[id].board, OUTFITS[id].note)
  })
  $('fits-random').addEventListener('click', () => {
    const ids = (Object.keys(BOARDS) as BoardId[]).filter((id) => purse.has(`art:${id}`))
    const id = ids[Math.floor(Math.random() * ids.length)]
    put('chance', surprise(Math.random, purse.has), id === 'plain' ? dealt() : id, 'Nobody planned this one. Press again for another.')
  })

  /* The picture: whole pixels, turned by dragging. */
  let angle = 0.5
  let finger: number | null = null
  let held = -1e9
  let far = 5
  const paint = (t: number) => {
    const acts = ACTS[worn.ride]
    view.draw(t, actPose(calm.matches ? {} : acts[Math.floor(t / LOOP) % acts.length], calm.matches ? 3.3 : t), angle, far, 1.42)
  }
  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement!
    if (!w || !h) return
    const s = Math.max(2, Math.round(Math.min(h / 190, w / 130)))
    const [cols, rows] = [Math.ceil(w / s), Math.ceil(h / s)]
    view.size(cols, rows)
    canvas.style.width = `${cols * s}px`
    canvas.style.height = `${rows * s}px`
    far = 6.8 * Math.min(1.3, Math.max(1, (0.8 * h) / w))
    paint(calm.matches ? 0 : performance.now() / 1000)
  }).observe(canvas.parentElement!)
  const turn = (by: number) => {
    angle -= by
    canvas.ariaValueNow = String(Math.round((((angle * 180) / Math.PI) % 360 + 360) % 360))
    held = performance.now()
    if (calm.matches) paint(0)
  }
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId)
    finger = e.clientX
  })
  canvas.addEventListener('pointermove', (e) => {
    if (finger === null) return
    turn((e.clientX - finger) * 0.01)
    finger = e.clientX
  })
  for (const kind of ['pointerup', 'pointercancel']) canvas.addEventListener(kind, () => (finger = null))
  canvas.addEventListener('keydown', (e) => {
    const way = { ArrowLeft: -0.3, ArrowRight: 0.3 }[e.key]
    if (!way) return
    e.preventDefault()
    turn(way)
  })

  let running = false
  let last = 0
  /** The rider's clock. Freeze stops it. */
  let t = 0
  const loop = (now: number) => {
    if (!running) return
    // Slowly round by itself, until you take over.
    const frozen = document.body.classList.contains('frozen')
    if (!frozen) t = now / 1000
    if (!frozen && finger === null && now - held > 2500) angle += Math.min(50, now - last) * 0.0003
    last = now
    if (!document.querySelector('dialog[open]')) paint(t)
    requestAnimationFrame(loop)
  }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !seen) {
      seen = true
      mark()
    }
    const go = e.isIntersecting && !calm.matches
    if (go && !running) requestAnimationFrame(loop)
    running = go
    if (e.isIntersecting && calm.matches) paint(0)
  }).observe(canvas)
  mark()

  /** Something changed, here or somewhere else on the page. What you change elsewhere becomes yours. */
  return (next: Outfit) => {
    Object.assign(worn, next)
    view.wear(worn)
    // Whatever was only being tried on goes back on the shelf.
    if (!own && Object.hasOwn(OUTFITS, on) && cost(on)) {
      on = 'mine'
      mark()
    }
    if (!own && (next.look || (next.board && on === 'mine'))) {
      mine = { look: worn.look, board: worn.board }
      if (next.look) on = 'mine'
      mark()
    }
    if (calm.matches) paint(0)
  }
}
