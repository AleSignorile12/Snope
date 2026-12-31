import type { TimeId } from '../look/palettes'
import type { PlaceId } from '../look/places'
import { radio } from '../sound/radio'
import { moodOf } from '../sound/tracks'
import { setLabel } from './buttons'
import { icon, NEXT, PAUSE, PLAY } from './icons'
import { clock, paintSleeve, TURNS } from './sleeve'
import { calm } from './steps'
import { ACROSS, DOWN, steps } from '../cabin/size'
import type { Room } from '../cabin/room'
import type { Outfit } from '../rider/rider'
import { about, PICK_SHORT, showPick } from './tuner'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T

/** The records in the cabin: choose a cover or let a mood decide, and it goes on while you read, and into the ride. */
export function airwaves() {
  const [section, player, go, note] = [$('airwaves'), $('air-set'), $('air-go'), $('air-note')]
  player.innerHTML = `<div class="on-air"><canvas class="sleeve" aria-hidden="true"></canvas><div class="what" role="status"><strong></strong><span></span></div>
    <div class="keys-row"><button data-by="-1" aria-label="Previous song">${icon(NEXT)}</button><button data-hush></button><button data-by="1" aria-label="Next song">${icon(NEXT)}</button></div><div class="far" aria-hidden="true"><i></i><span></span><span></span></div></div><div class="pick">${PICK_SHORT}</div>`
  const pick = player.querySelector<HTMLElement>('.pick')!
  const hush = player.querySelector<HTMLElement>('[data-hush]')!

  player.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button')
    if (!b) return
    const { mood, by } = b.dataset
    if (mood) radio.feel(mood as Parameters<typeof radio.feel>[0])
    else if (by) radio.turn(+by)
    else radio.toggle()
  })
  for (const b of [go, note]) b.addEventListener('click', () => radio.toggle())
  $('air-own').addEventListener('click', () => void import('./radioCard').then((m) => m.radioCard(() => $('air-own').focus({ preventScroll: true }))))

  /** The section is on screen, so the note in the corner has nothing to add. */
  let seen = false
  let used = false
  let redraw = () => {}
  let shelve = () => {}
  /** The mood somebody points at, before they choose it. */
  let peek: string | null = null
  const sleeve = player.querySelector('canvas')!
  const far = player.querySelector<HTMLElement>('.far')!
  let turn = 0
  /** The record beside its cover, and how far it is. */
  const spin = () => {
    const { track } = radio
    if (track) paintSleeve(sleeve, track.id, turn)
    const [now, of] = radio.far
    far.style.setProperty('--far', String(of ? now / of : 0))
    far.children[1].textContent = clock(now)
    far.children[2].textContent = of ? clock(of) : ''
  }
  setInterval(() => {
    if (!seen || !radio.playing) return
    if (!calm.matches) turn = (turn + 1) % TURNS
    spin()
  }, 180)
  const show = () => {
    const { on, track, set } = radio
    used ||= on
    player.querySelector('strong')!.textContent = track?.title ?? 'No songs yet'
    player.querySelector('.what span')!.textContent = track?.by ?? ''
    for (const b of [hush, note]) {
      b.setAttribute('aria-label', on ? 'Pause the music' : 'Play the music')
      if (b.dataset.on !== String(on)) b.querySelector('.state')?.remove()
      if (b.dataset.on !== String(on)) b.insertAdjacentHTML('beforeend', `<span class="state">${icon(on ? PAUSE : PLAY)}</span>`)
      b.dataset.on = String(on)
    }
    note.title = track && on ? `${track.title}, ${track.by}` : ''
    note.classList.toggle('idle', seen || !used)
    spin()
    const says = set.other ? 'Play ours instead' : on ? 'Turn it off' : 'Turn it on'
    if (go.getAttribute('aria-label') !== says) setLabel(go, says)
    showPick(pick)
    about(pick, peek)
    shelve()
    redraw()
  }
  radio.watch(show)

  // The page has a light too, and Chicco picks what goes with it.
  const top = $('top')
  const light = () => { if (!document.body.classList.contains('playing') && top.dataset.light) { radio.follow(moodOf(top.dataset.light as TimeId)); show() } }
  new MutationObserver(light).observe(top, { attributeFilter: ['data-light'] })
  /* The cabin, drawn only while you can see it. */
  const canvas = $<HTMLCanvasElement>('cabin-view')
  const frame = canvas.parentElement!
  const says = $('cabin-says')
  const places = $('records')
  const deck = $('deck')
  let room: Room | null = null
  /** What the player has on: their board or skis and boots are in the cabin too. */
  let worn: Outfit = {}
  let going = false
  /** The records on the shelves: eight at a time, always with the one that plays. */
  let shelf: string[] = []
  let held: string | null = null
  const many = ACROSS * DOWN
  shelve = () => {
    const all = radio.tracks('snope')
    const at = Math.max(0, all.findIndex((t) => t.id === radio.track?.id))
    const now = all.slice(Math.floor(at / many) * many).slice(0, many)
    if (now.map((t) => t.id).join() !== shelf.join()) {
      shelf = now.map((t) => t.id)
      room?.cabinet.fill(shelf)
      places.replaceChildren(...now.map((t) => {
        const b = document.createElement('button')
        b.dataset.song = t.id
        b.setAttribute('aria-label', `${t.title}, ${t.by}`)
        return b
      }))
      size()
    }
    places.querySelectorAll<HTMLElement>('button').forEach((b) => b.setAttribute('aria-pressed', String(radio.on && b.dataset.song === radio.track?.id)))
    deck.setAttribute('aria-label', radio.on ? 'Take the needle off' : 'Put the needle on')
    const t = all.find((o) => o.id === held) ?? (radio.on ? radio.track : undefined)
    says.innerHTML = '<strong></strong> <span></span>'
    says.firstElementChild!.textContent = t?.title ?? 'Pick a cover you like'
    says.lastElementChild!.textContent = t?.by ?? ''
  }
  const hold = (id: string | null) => {
    if (held === id) return
    held = id
    if (room) room.cabinet.held = id
    shelve()
    redraw()
  }
  const under = (e: Event) => (e.target as HTMLElement).closest<HTMLElement>('[data-song]')?.dataset.song ?? null
  places.addEventListener('click', (e) => { const id = under(e); if (id) { hold(null); radio.pick(id) } })
  places.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') hold(under(e)) })
  places.addEventListener('pointerleave', () => hold(null))
  places.addEventListener('focusin', (e) => { if ((e.target as HTMLElement).matches(':focus-visible')) hold(under(e)) })
  places.addEventListener('focusout', () => hold(null))
  deck.addEventListener('click', () => radio.toggle())
  const look = (mood: string | null) => {
    if (peek === mood) return
    peek = mood
    if (room) room.cabinet.peek = !!mood
    about(pick, mood)
    redraw()
  }
  const moodAt = (e: Event) => (e.target as HTMLElement).closest<HTMLElement>('[data-mood]')?.dataset.mood ?? null
  pick.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') look(moodAt(e)) })
  pick.addEventListener('pointerleave', () => look(null))
  pick.addEventListener('focusin', (e) => { if ((e.target as HTMLElement).matches(':focus-visible')) look(moodAt(e)) })
  pick.addEventListener('focusout', () => look(null))

  const paint = (now: number) => {
    const { track, set, on } = radio
    const mood = peek ?? set.mood
    const suits = (id: string) => mood === 'auto' || radio.tracks('snope').find((t) => t.id === id)?.mood === mood
    room?.draw(calm.matches ? 4 : now / 1000, { plays: on && track ? track.id : null, song: track?.mood ?? 'ride', suits, heard: radio.thump, still: calm.matches })
  }
  redraw = () => { if (calm.matches && seen) paint(0) }
  // The clock on the wall goes on, also with the animations off.
  setInterval(() => redraw(), 15000)
  const size = () => {
    if (!room) return
    const step = steps(frame.clientWidth, frame.clientHeight)
    const [w, h] = [Math.ceil(frame.clientWidth / step), Math.ceil(frame.clientHeight / step)]
    if (!w || !h) return
    canvas.style.cssText = `width:${w * step}px;height:${h * step}px`
    const at = room.size(w, h, Math.ceil((document.querySelector<HTMLElement>('.bar')!.offsetHeight + 16) / step))
    const lay = (e: HTMLElement, [x, y, wide, high]: number[]) => (e.style.cssText = `left:${x * step}px;top:${y * step}px;width:${wide * step}px;height:${high * step}px`)
    ;[...places.children].forEach((b, i) => lay(b as HTMLElement, at.places[i]))
    lay(deck, at.player)
    paint(performance.now())
  }
  const outside = () => {
    const place = document.querySelector<HTMLElement>('.tools [data-place][aria-pressed="true"]')?.dataset.place as PlaceId | undefined
    room?.look(place ?? 'alps', (top.dataset.light ?? 'day') as TimeId, !!document.querySelector('.tools [data-snow][aria-pressed="true"]'))
    redraw()
  }
  new MutationObserver(outside).observe(document.querySelector('.tools')!, { subtree: true, attributeFilter: ['aria-pressed'] })
  const loop = (now: number) => {
    going = seen && !calm.matches && !document.body.classList.contains('playing')
    if (!going) return
    if (!document.body.classList.contains('frozen')) paint(now)
    requestAnimationFrame(loop)
  }
  const wake = () => {
    if (going || !room) return
    going = true
    size()
    requestAnimationFrame(loop)
  }
  light()
  show()
  new ResizeObserver(size).observe(frame)
  calm.watch(() => { if (seen) wake() })
  new IntersectionObserver(async ([e]) => {
    seen = e.isIntersecting
    show()
    if (!seen) return
    if (!room) {
      const { Room } = await import('../cabin/room')
      try { room ??= new Room(canvas) } catch { frame.hidden = true }
      room?.cabinet.fill(shelf)
      room?.wear(worn)
      outside()
    }
    wake()
  }, { rootMargin: '-80px 0px' }).observe(section)
  return (next: Outfit) => {
    worn = { ...worn, ...next }
    room?.wear(next)
    redraw()
  }
}
