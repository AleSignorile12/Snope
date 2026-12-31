import { dealt, repaint } from '../rider/blank'
import { artOf, BOARDS, type BoardId, type Ride } from '../rider/board'
import { fit, opens } from '../rider/clash'
import { picture } from '../rider/flags'
import { LEGS } from '../rider/legs'
import { nationOf, NATIONS } from '../rider/nations'
import { actPose, Preview } from '../rider/preview'
import type { Outfit } from '../rider/rider'
import { PLAIN, SHAPES, type GearShape, type Shapes } from '../rider/shapes'
import { bare, faces } from '../rider/solo'
import { HOUSE, kin, PATTERNS, RAILS, surprise, take, tidy, undone, type Garment, type Look, type PatternId, type Pick3, type RailId, type Swatches } from '../rider/wardrobe'
import { priceOf } from '../game/prices'
import { purse } from '../game/purse'
import { closet, plain, ROOM } from './closet'
import { rove } from './keyboard'
import { billed, unpaid } from './draft'
import { deck } from './decks'
import { flags, guide } from './countries'
import { CLOSE, dyes, GROUPS, NAMES, paintOf, railOf, sides, stock, tiles, type Tab } from './shelves'
import { many } from './shop'
import { calm } from './steps'
import { Thumbs } from './thumbs'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const read = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') } catch { return null } }
/** Saved as a bare word, not as JSON. */
const rode = () => { try { return localStorage.getItem('snope-ride') } catch { return null } }
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false } }
const one = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)]
type Worn = Required<Outfit>
/** What was saved on this device, or the house outfit on a snowboard: the owner's choice for new visitors. */
export function saved(): { look: Look; shapes: Shapes; ride: Ride } {
  const s = read('snope-shapes') as Partial<Shapes> | null
  const known = (ride: keyof Shapes) => (s && Object.hasOwn(SHAPES[ride], String(s[ride])) ? String(s[ride]) : PLAIN[ride])
  const look = read('snope-look')
  return { ride: rode() === 'skis' ? 'skis' : 'board', look: look ? tidy(look) : HOUSE, shapes: { board: known('board'), skis: known('skis') } }
}

/** The wardrobe: a rider you can turn, everything they can wear, and it is all kept on this device. */
export function wardrobe(worn: Worn, wear: (next: Outfit) => void, graphic: (id: BoardId) => void) {
  const box = $<HTMLDialogElement>('wardrobe')
  const canvas = $<HTMLCanvasElement>('fit-view')
  const [rails, parts, panel, title, note, act] = [$('rails'), $('fit-parts'), $('fit-panel'), $('fit-name'), $('fit-note'), $('fit-do')]
  const bill = $('fit-bill')
  const thumbs = new Thumbs()
  let view: Preview | null = null
  let group = 'body'
  let tab: Tab = 'jacket'
  /** The shelf shows colours and patterns instead of things. */
  let painting = false
  /** Delete was pressed once. */
  let dropping = false
  let angle = 0.55
  /** Still to turn, after going to another part. */
  let turn = 0
  let held = 0
  /** What the rider in here has on, as soon as some of it isn't paid for. It stays on from shelf to shelf, so things can be matched.
      worn is always what is really yours. */
  let draft: Worn | null = null
  /** The paint on the plain board, kept while other graphics are being tried. */
  let brush: BoardId = 'plain'
  const shown = () => draft ?? worn
  const owing = () => (draft ? unpaid(draft) : [])
  /** A change made in here, not somewhere else on the page. */
  let own = false
  const back = () => {
    if (draft) view?.wear(worn)
    draft = null
  }

  /** Said once instead of the item's own words. */
  let word = ''
  const keep = (next: Outfit) => {
    own = true
    wear(next)
    if (next.board) graphic(next.board)
    own = false
    const ok = (!next.look || write('snope-look', next.look)) && (!next.shapes || write('snope-shapes', next.shapes))
    word = ok ? '' : 'This window can’t save. The outfit lasts until you close it.'
  }

  /** Everything on this shelf, and which one is on. */
  const shelf = (): { items: Record<string, { name: string; note: string }>; on: string; prices: string } => {
    if (tab === 'saved') return { items: Object.fromEntries(closet.all.map((o) => [o.id, { name: o.name, note: 'You’re wearing it.' }])), on: closet.same(worn)?.id ?? '', prices: '' }
    if (tab === 'shape') return { items: SHAPES[shown().ride] as Record<string, GearShape>, on: shown().shapes[shown().ride], prices: shown().ride }
    if (tab === 'art') return { items: BOARDS, on: artOf(shown().board), prices: 'art' }
    const rail = railOf(tab)!
    return { items: stock(tab), on: shown().look[rail][0], prices: rail }
  }

  const paints = (id: RailId) => {
    const [item, main, second, pattern = 'own'] = shown().look[id]
    const rail = RAILS[id] as { patterned?: true; items: Record<string, Garment>; main: Swatches; second: Swatches }
    const nation = nationOf(shown().look[id])
    // The country brings the colours, so there is only one thing to choose.
    if (nation) return { main: rail.main[main], second: null, page: () => flags(nation) }
    const two = rail.items[item].two ?? (['own', 'plain'].includes(pattern) ? '' : 'Pattern colour')
    return { main: rail.main[main], second: two ? rail.second[second] : null, page: () => (rail.items[item].sided ? sides(shown().look[id][4]) : '') + dyes(two ? 'Main' : 'Colour', 1, rail.main, main) + (two ? dyes(two, 2, rail.second, second) : '')
      + (rail.patterned ? `<fieldset><legend>Pattern<em>${PATTERNS[pattern as PatternId]}</em></legend>${tiles('pattern', '', pattern, Object.fromEntries(Object.entries(PATTERNS).map(([k, name]) => [k, { name }])))}</fieldset>` : '') }
  }

  /** Under the shelf: what it is, and the one thing to do with it. */
  const say = (id = shelf().on) => {
    // With shorts on, the shelf of long trousers still says what you're wearing.
    const item = shelf().items[id] ?? (railOf(tab) === 'trousers' ? (RAILS.trousers.items as Record<string, Garment>)[id] : undefined)
    if (!item) {
      title.textContent = closet.all.length ? 'Your outfits' : 'Nothing saved yet'
      note.textContent = word || (closet.all.length ? 'Pick one to change into it.' : 'Dress up, then press Save outfit.')
      word = ''
      return
    }
    const rail = id === 'team' && railOf(tab)
    const nation = rail && nationOf(shown().look[rail])
    title.textContent = nation ? `Team ${NATIONS[nation].name}` : item.name
    // With one thing on trial the bar above already says the price.
    const due = owing().length > 1 && tab !== 'saved' && shelf().prices && id === shelf().on && !purse.has(`${shelf().prices}:${id}`) ? priceOf(`${shelf().prices}:${id}`) : 0
    note.textContent = word || (due ? `It costs ${many(due)}.` : tab === 'saved' && id !== shelf().on ? 'Press to change into it.' : nation ? ((rail === 'trousers' ? LEGS : NATIONS)[nation].guess ? 'Our own idea, from the flag.' : 'Like the one from 2026.') : item.note)
    word = ''
  }
  const foot = () => {
    const { on } = shelf()
    say()
    bill.innerHTML = billed(owing())
    if (tab === 'saved') act.innerHTML = on ? `<button class="quiet" data-key="rename"><span class="t">Rename</span></button><button class="quiet" data-key="drop"><span class="t">${dropping ? 'Really delete?' : 'Delete'}</span></button>` : ''
    else if (painting) act.innerHTML = '<button class="quiet" data-key="paint"><span class="t">Back</span></button>'
    else if (tab === 'art' ? on === 'plain' : railOf(tab) && on !== 'none') {
      const { main, second } = tab === 'art' ? deck(shown().board) : paints(paintOf(tab)!)
      const nation = railOf(tab) && nationOf(shown().look[railOf(tab)!])
      const zip = tab === 'jacket' && opens(on) ? `<button class="quiet" data-key="open" aria-label="${shown().look.jacket[4] ? 'Close the jacket' : 'Open the jacket'}"><span class="t">${shown().look.jacket[4] ? 'Close' : 'Open'}</span></button>` : ''
      act.innerHTML = zip + `<button class="quiet dip" data-key="paint"><span class="t">Customize</span>${nation ? `<img alt="" src="${picture(nation)}">` : `<i style="--c:${main.hex}"></i>`}${second && !nation ? `<i style="--c:${second.hex}"></i>` : ''}</button>`
    } else act.innerHTML = ''
  }

  /** Saves what is on, as it is. Things only being tried on stay in the shop. */
  const store = $('fit-save')
  const stash = () => {
    const old = closet.same(worn)
    if (old) word = `Already saved as ${old.name}.`
    else if (closet.all.length >= ROOM) word = 'The closet is full. Delete one first.'
    else {
      const { one, ok } = closet.add(worn)
      word = ok ? `Saved as ${one.name}${draft ? ', without what you haven’t bought' : ''}.` : 'This window can’t save. It lasts until you close it.'
    }
    group = tab = 'saved'
    painting = dropping = false
    show()
  }
  store.addEventListener('click', stash)
  /** A box for the name, above the pictures. */
  const rename = (id: string) => {
    // Up here, where a phone's keyboard doesn't cover it.
    parts.innerHTML = `<input tabindex="0" maxlength="18" aria-label="Name of this outfit" value="${plain(shelf().items[id].name)}">`
    const field = parts.querySelector('input')!
    field.select()
    field.addEventListener('blur', () => {
      closet.rename(id, field.value)
      show()
    }, { once: true })
    field.addEventListener('keydown', (e) => {
      e.stopPropagation()
      if (e.key === 'Enter') field.blur()
    })
  }

  const show = () => {
    // There is nothing to hold on a snowboard.
    if (tab === 'poles' && worn.ride !== 'skis') { tab = 'shape'; painting = false }
    const focus = box.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.key : undefined
    rails.innerHTML = Object.keys(GROUPS).map((id) => `<button data-key="group:${id}" aria-pressed="${id === group}">${NAMES[id] ?? (worn.ride === 'skis' ? 'Skis' : 'Board')}</button>`).join('')
    const about = (id: Tab): string => (id === 'shape' ? 'Shape' : id === 'art' ? 'Graphic' : id === 'saved' ? 'Saved outfits' : id === 'shorts' ? 'Shorts' : RAILS[id].name)
    parts.innerHTML = group === 'saved' ? '' : GROUPS[group].filter((id) => id !== 'poles' || worn.ride === 'skis').map((id) => `<button data-key="tab:${id}" aria-pressed="${id === tab}">${about(id)}</button>`).join('')
    $('fit-ride').hidden = group !== 'gear'
    panel.ariaLabel = about(tab)
    const { items, on, prices } = shelf()
    const rail = railOf(tab)
    panel.innerHTML = painting && tab === 'art' ? deck(shown().board).page() : painting && rail ? paints(paintOf(tab)!).page() : tiles('item', prices, on, tab === 'saved' ? Object.fromEntries(Object.entries(items).map(([id, o]) => [id, { name: plain(o.name) }])) : items)
    thumbs.fill([...panel.querySelectorAll<HTMLImageElement>('[data-thumb]')].map((img) => {
      const id = img.dataset.thumb!
      const { ride, board, look, shapes } = shown()
      if (tab === 'saved') {
        const { look, ride, board, shapes } = closet.all.find((o) => o.id === id)!
        return { img, view: [0.5, 3.7, 0.95], wear: { look, ride, board, shapes } }
      }
      if (!rail) return { img, view: 'gear', wear: { ride, look, board: tab !== 'art' ? board : painting ? repaint(board, 3, id) : id === artOf(board) ? board : (id as BoardId), shapes: tab === 'shape' ? { ...shapes, [ride]: id } : shapes } }
      const [item, main, second] = look[paintOf(tab)!]
      // On a board the legs stand apart, so you see where each one ends.
      return { img, view: rail, wear: { ride: rail === 'trousers' ? 'board' : 'skis', look: bare(rail, painting ? [item, main, second, id] : rail === 'beard' ? [id, main, second] : take(rail, id, look[rail], kin(look, rail))) } }
    }))
    foot()
    rove(panel)
    // The buttons were made again: the keyboard stays where it was, or goes to what is chosen.
    if (focus) (box.querySelector<HTMLElement>(`[data-key="${focus}"]`) ?? act.querySelector<HTMLElement>('button') ?? panel.querySelector<HTMLElement>('[tabindex="0"]'))?.focus({ preventScroll: true })
    if (calm.matches) paint(1)
  }

  /** Puts something on: for good if it's yours, to try if it isn't. change works it out for whoever wears it. */
  const putOn = (key: string, change: (on: Worn) => Outfit) => {
    const trial = { ...shown(), ...change(shown()) }
    if (purse.has(key)) keep(change(worn))
    draft = unpaid(trial).length ? trial : null
    view?.wear(shown())
  }
  /** The same, for colours and zips: they cost nothing, but only count for good on something you have. */
  const alter = (rail: RailId, change: (on: Pick3) => Pick3) => {
    const item = shown().look[rail][0]
    const to = (on: Worn): Outfit => ({ look: { ...on.look, [rail]: change(on.look[rail]) } })
    const trial = draft && { ...draft, ...to(draft) }
    if (worn.look[rail][0] === item) keep(to(worn))
    if (trial) draft = trial
    view?.wear(shown())
  }

  /** Turns the rider that way, the short way round. */
  const face = (to: number) => {
    turn = Math.atan2(Math.sin(to - angle), Math.cos(to - angle))
    held = performance.now()
  }
  /** One garment on, and off with whatever it would go through. */
  const dress = (id: RailId, item: string) => {
    const change = (on: Worn) => {
      const { look, off } = fit({ ...on.look, [id]: take(id, item, on.look[id], kin(on.look, id)) }, id)
      // A shirt nobody can see is no fun to choose.
      const show = id === 'shirt' && !look.jacket[4] && opens(look.jacket[0])
      if (show) look.jacket = undone(look.jacket, true)
      return { look, off, show }
    }
    const { look, off, show } = change(shown())
    const [over] = look.jacket
    // Round to the side it shows best on.
    if (group === 'body') face(faces(id, item) ? 2.5 : CLOSE.body[2])
    putOn(`${id}:${item}`, (on) => ({ look: change(on).look }))
    if (off.length) word = `No room for both, so this came off: ${off.join(', ')}.`
    else if (show) word = 'Jacket open, so you can see it.'
    else if (id === 'shirt' && over !== 'none' && !look.jacket[4] && !['vest', 'poncho'].includes(over)) word = 'It’s on, under everything else.'
  }

  const press = (key: string) => {
    const [kind, a, b] = key.split(':')
    if (kind === 'rename') return rename(shelf().on)
    // Asks once more, in the same place.
    if (kind === 'drop' && dropping) closet.drop(shelf().on)
    dropping = kind === 'drop' && !dropping
    if (kind === 'drop') return show()
    if (kind === 'group' || kind === 'tab') {
      if (kind === 'group' && group !== a) {
        group = a
        face(CLOSE[a][2])
      }
      tab = kind === 'group' ? GROUPS[a][0] : (a as Tab)
      // Starts at the shelf of what you have on.
      if (kind === 'group' && a === 'legs' && !stock('trousers')[shown().look.trousers[0]]) tab = 'shorts'
      painting = false
      panel.scrollTop = 0
    } else if (kind === 'paint') {
      painting = !painting
      panel.scrollTop = 0
    } else if (kind === 'buy') {
      const [now, keys] = [draft, owing()]
      if (!now || !purse.buy(keys)) return
      draft = null
      keep({ look: now.look, shapes: now.shapes, board: now.board })
      word ||= keys.length > 1 ? 'All yours now. You’re wearing it.' : 'Yours now. It’s on.'
    } else if (kind === 'undo') {
      back()
      word = 'Back in your own clothes.'
    } else if (kind === 'item') {
      if (tab === 'saved') {
        const { look, shapes, ride, board } = closet.all.find((o) => o.id === a)!
        // The page's own switch, so everything else hears about it too.
        if (ride !== worn.ride) document.querySelector<HTMLElement>(`[data-ride="${ride}"]`)!.click()
        back()
        keep({ look: structuredClone(look), shapes: { ...shapes }, board })
      } else if (tab === 'shape') putOn(`${worn.ride}:${a}`, (on) => ({ shapes: { ...on.shapes, [on.ride]: a } }))
      else if (tab === 'art') putOn(`art:${a}`, (on) => {
        if (artOf(on.board) === 'plain') brush = on.board
        return { board: a === 'plain' ? brush : (a as BoardId) }
      })
      else dress(railOf(tab)!, a)
    } else if (kind === 'open') {
      const open = !shown().look.jacket[4]
      alter('jacket', (on) => undone(on, open))
    }
    else if (tab === 'art') {
      const to = (on: Worn) => ({ board: repaint(on.board, kind === 'pattern' ? 3 : Number(a), kind === 'pattern' ? a : b) })
      const trial = draft && { ...draft, ...to(draft) }
      brush = to(shown()).board
      if (artOf(worn.board) === 'plain') keep(to(worn))
      if (trial) draft = trial
      view?.wear(shown())
    }
    else if (railOf(tab)) {
      // Round to the side it is on now.
      if (kind === 'side') face(a === 'back' ? -0.35 : 2.5)
      alter(paintOf(tab)!, (on) => {
        const next = [...on] as Pick3
        if (kind === 'pattern') next[3] = a
        if (kind === 'dye') next[Number(a)] = b
        if (kind === 'side') return a === 'both' ? undone(on, false) : [on[0], on[1], on[2], on[3] ?? 'own', a]
        return next
      })
    }
    show()
    // The bar takes a little of the shelf, and what you buy moves up front: what is chosen stays in sight.
    if (['item', 'buy', 'undo'].includes(kind) && !painting) panel.querySelector('.tiles [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' })
  }
  for (const area of [rails, parts, panel, act, bill]) area.addEventListener('click', (e) => {
    const key = (e.target as HTMLElement).closest<HTMLElement>('[data-key]')?.dataset.key
    if (key) press(key)
  })
  // A mouse can read the names without putting anything on.
  panel.addEventListener('pointerover', (e) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-key^="item:"]')?.dataset.key?.slice(5)
    if (e.pointerType === 'mouse') say(id)
  })
  guide(panel)
  // Nor does the keyboard.
  panel.addEventListener('focusin', (e) => {
    const id = (e.target as HTMLElement).dataset.key?.match(/^item:(.*)/)?.[1]
    if (id && title.textContent !== shelf().items[id]?.name) say(id)
  })
  panel.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && say())

  $('fit-random').addEventListener('click', () => {
    // Only from what is yours.
    back()
    keep({ look: surprise(Math.random, purse.has), shapes: { ...worn.shapes, [worn.ride]: one(Object.keys(SHAPES[worn.ride]).filter((id) => purse.has(`${worn.ride}:${id}`))) } })
    const art = one((Object.keys(BOARDS) as BoardId[]).filter((id) => purse.has(`art:${id}`)))
    graphic(art === 'plain' ? dealt() : art)
    show()
  })

  /* Turning the rider: by itself, until you take over. */
  let finger: number | null = null
  let last = 0
  let wide = 1
  let [far, aim] = CLOSE.gear
  const paint = (t: number, k = 1) => {
    // Walks up to the part you are dressing.
    far += (CLOSE[group][0] * wide - far) * k
    aim += (CLOSE[group][1] - aim) * k
    angle += turn * k
    turn -= turn * k
    view?.draw(t, { ...actPose({}, 3.3), crouch: 0 }, angle, far, aim)
  }
  // The picture takes the shape of its frame; a narrow one steps back so the skis still fit.
  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!view || !w || !h) return
    // Whole screen pixels for every pixel of the picture.
    const s = Math.max(2, Math.round(h / 168))
    view.size(Math.ceil(w / s), Math.ceil(h / s))
    wide = Math.min(1.3, Math.max(1, (0.8 * h) / w))
    if (calm.matches) paint(1)
  }).observe(canvas)
  const spin = (by: number) => {
    angle -= by
    canvas.ariaValueNow = String(Math.round((((angle * 180) / Math.PI) % 360 + 360) % 360))
    turn = 0
    held = performance.now()
    if (calm.matches) paint(1)
  }
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId)
    finger = e.clientX
  })
  canvas.addEventListener('pointermove', (e) => {
    if (finger === null) return
    spin((e.clientX - finger) * 0.012)
    finger = e.clientX
  })
  for (const kind of ['pointerup', 'pointercancel']) canvas.addEventListener(kind, () => (finger = null))
  canvas.addEventListener('keydown', (e) => {
    const way = { ArrowLeft: -0.3, ArrowRight: 0.3 }[e.key]
    if (!way) return
    e.preventDefault()
    spin(way)
  })
  const loop = (now: number) => {
    if (!box.open || calm.matches) return
    if (finger === null && now - held > 2500) angle += Math.min(50, now - last) * 0.0005
    const dt = Math.min(50, now - last)
    last = now
    paint(now / 1000, 1 - Math.exp(-dt * 0.009))
    requestAnimationFrame(loop)
  }

  const open = () => {
    view ??= new Preview(canvas, 144, 168)
    view.wear(shown())
    thumbs.forget()
    angle = CLOSE[group][2]
    turn = 0
    held = performance.now()
    box.showModal()
    painting = dropping = false
    show()
    requestAnimationFrame(loop)
  }
  document.querySelectorAll('[data-wardrobe]').forEach((b) => b.addEventListener('click', open))

  /** Something changed, here or somewhere else on the page. */
  const changed = (next: Outfit) => {
    const dressed = next.look || (next.board && next.board !== worn.board)
    Object.assign(worn, next)
    // Dressed somewhere else on the page: nothing is being tried on any more. On the other ride it all stays on.
    if (!own) draft = draft && !dressed ? { ...draft, ride: worn.ride } : null
    view?.wear(shown())
    if (box.open && !own) show()
  }
  return { show: changed, keep: (next: Outfit) => { back(); keep(next) } }
}
