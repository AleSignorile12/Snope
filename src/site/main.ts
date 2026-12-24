import { KEYS } from '../game/input'
import type { Session } from '../game/session'
import type { Ride } from '../rider/board'
import type { Outfit } from '../rider/rider'
import type { TimeId } from '../look/palettes'
import { PLACES, type PlaceId, paletteFor } from '../look/places'
import { burst, setLabel, slideMarkers } from './buttons'
import { cursor } from './cursor'
import { keep, type Spot } from './keep'
import { pullOut } from './lift'
import { drawHours, hoursAt, reveal, wipeHours } from './lights'
import { calm } from './steps'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const all = <T extends HTMLElement = HTMLElement>(q: string) => [...document.querySelectorAll<T>(q)]
const hero = $('hero')
const NAMES: Record<TimeId, string> = { day: 'by day', golden: 'at golden hour', night: 'at night' }
const store = {
  get: (k: string) => { try { return localStorage.getItem(k) } catch { return null } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* private window */ } },
}

let time: TimeId = 'day'
/** The light the scroll has reached in the light section. */
let hour: TimeId = 'day'
let place: PlaceId = (Object.keys(PLACES) as PlaceId[]).find((p) => p === store.get('snope-place')) ?? 'alps'
let play: ((from?: Spot) => void) | null = null
let setTime = (next: TimeId) => { time = next }
let setPlace = (next: PlaceId) => { place = next }

const label = () => {
  setLabel(document.querySelector('[data-hour]')!, calm.matches ? 'Ride here' : `Ride ${NAMES[hour]}`)
  $('place-note').textContent = PLACES[place].note
}
/** iPhones colour the strips behind the clock and the address bar like the page's edge: give them this sky and snow. */
let edged = ''
const ground = () => {
  const [hours, ride] = [hour, time].map((t) => paletteFor(place, t).surfaces.snow[1])
  document.body.style.setProperty('--hours-snow', hours)
  document.body.style.setProperty('--ride-snow', ride)
  const light = document.body.classList.contains('playing') ? time : hoursAt().here ? hour : null
  if (`${place} ${light}` === edged) return
  edged = `${place} ${light}`
  all('.edge').forEach((e) => e.remove())
  if (!light) return
  const { sky, snow } = paletteFor(place, light).surfaces
  for (const [side, colour] of [['top', sky[0]], ['bottom', snow[1]]]) {
    const edge = document.createElement('i')
    edge.className = `edge ${side}-edge`
    edge.style.background = colour
    document.body.append(edge)
  }
}
/** How far the page has pulled out of the game, 0 to 1. */
let out = 0
const onScroll = () => {
  out = pullOut()
  // Once the window is small, what is on the glass can't be used, so it leaves the tab order too.
  hero.classList.toggle('far', out > 0.12)
  hero.querySelector<HTMLElement>('.sign')!.inert = out > 0.12
  document.body.classList.toggle('away', out > 0.12 || (calm.matches && scrollY > innerHeight * 0.6))
  // The menu underlines the part of the page you're in.
  for (const a of all('.top a')) {
    const r = document.querySelector(a.getAttribute('href')!)!.getBoundingClientRect()
    if (r.top <= innerHeight / 2 && r.bottom > innerHeight / 2) a.setAttribute('aria-current', 'true')
    else a.removeAttribute('aria-current')
  }
  $('arrive').inert = !calm.matches && out < 0.55
  const now = hoursAt()
  // Night falls on the pointer too: it is the sun or moon of whatever light you are looking at.
  document.body.dataset.sky = now.here && !calm.matches ? now.time : time
  if (now.time !== hour) {
    hour = now.time
    label()
  }
  ground()
}
addEventListener('scroll', onScroll, { passive: true })
addEventListener('resize', onScroll)

/* Keycaps on the page answer the real keyboard. */
const caps = (e: KeyboardEvent, on: boolean) => {
  const action = KEYS[e.code]
  if (action) all(`[data-key="${action}"]`).forEach((k) => k.classList.toggle('down', on))
}
addEventListener('keydown', (e) => caps(e, true))
addEventListener('keyup', (e) => caps(e, false))
addEventListener('blur', () => all('kbd.down').forEach((k) => k.classList.remove('down')))

all('button').forEach((b) => setLabel(b))
label()
onScroll()
slideMarkers()
cursor($<HTMLCanvasElement>('goo'), () => document.body.classList.contains('playing') && !document.querySelector('dialog[open]'))
addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest?.('.go')
  if (b && e.detail) burst(e.clientX, e.clientY)
})

const mark = () => {
  all('[data-time]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.time === time)))
  all('[data-place]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.place === place)))
  $('top').dataset.light = time
  ground()
}
all('[data-time]').forEach((b) => b.addEventListener('click', () => { setTime(b.dataset.time as TimeId); onScroll() }))
all('[data-place]').forEach((b) => b.addEventListener('click', () => setPlace(b.dataset.place as PlaceId)))
mark()
all('[data-play]').forEach((b) => b.addEventListener('click', () => {
  if (b.hasAttribute('data-hour') && !calm.matches) setTime(hour)
  if (play) play()
  else $('status').textContent = 'Waxing the board. One moment.'
}))

/* The course of what comes next: one flag at a time tells its story. */
const flags = all('.course button')
const tell = (b: HTMLElement) => {
  if (b.classList.contains('on')) return
  flags.forEach((f) => f.classList.toggle('on', f === b))
  $('tell').textContent = b.dataset.line!
  if (!calm.matches) $('tell').animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 420, easing: 'steps(14)' })
}
flags.forEach((b) => {
  b.addEventListener('click', () => tell(b))
  b.addEventListener('focus', () => tell(b))
  b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && tell(b))
})

async function start() {
  const [{ Stage }, { fit }, { demoPose }, { Session }, { gear }, { tricks }, { wardrobe, saved }, { outfits }, { Opening }, { yard }] = await Promise.all([
    import('../world/stage'), import('../world/fit'), import('../game/demo'), import('../game/session'), import('./gear'), import('./tricks'), import('./wardrobe'), import('./outfits'), import('../game/opening'), import('./yard'),
  ])
  const canvas = $<HTMLCanvasElement>('view')
  const curtain = $<HTMLCanvasElement>('curtain')
  const pin = document.querySelector<HTMLElement>('.pin')!
  const stage = new Stage(canvas, 1)
  stage.chase.smooth = true
  stage.setPlace(place)
  stage.setTime(time)

  /** Where the self-riding run is, and the clock everything else moves by. */
  let clock = 6.5
  let tick = 0
  let held = calm.matches
  let dirty = true
  let session: Session | null = null
  let ride: Ride = 'board'
  let visible = true
  // Where the rider stands while the sign is up: right of it on wide screens, above it on phones.
  const spot = () => (session || out > 0.12 ? [0, 0] : innerHeight <= 520 ? [0.13, 0] : innerWidth < 900 ? [0, 0.11] : [0.09, 0])
  let [right, up] = [0, 0]
  // The page opens on the peaks, dives down the run and catches the rider on the first jump. Any input skips it.
  let intro = calm.matches || scrollY > 40 || keep.read() ? null : new Opening()
  const plant = () => {
    if (!document.body.classList.contains('intro')) return
    document.body.classList.remove('intro')
    // The logo carves itself in as the sign lands.
    $<HTMLImageElement>('mark').src = new URL('../../brand/wordmark-moving.svg', import.meta.url).href
  }
  const arrive = () => {
    if (intro) {
      clock = intro.clock
      intro = null
      dirty = true
      if (document.activeElement === $('skip')) document.querySelector<HTMLElement>('.sign [data-play]')!.focus({ preventScroll: true })
      $('skip').hidden = true
    }
    plant()
  }
  if (!intro) arrive()
  else {
    $('skip').hidden = false
    const hurry = (e: Event) => {
      // Tab only moves to the skip button.
      if (!intro || (e instanceof KeyboardEvent && ['Tab', 'Shift'].includes(e.key))) return
      wipe()
      arrive()
    }
    // On click, not on press: the sign rises under the finger, and the same tap must not hit its buttons.
    for (const kind of ['wheel', 'keydown', 'touchmove', 'click']) addEventListener(kind, hurry, { passive: true })
  }

  const resize = () => {
    // As tall as the page gets once a phone's address bar has slid away, so no strip is left empty.
    fit(stage, canvas, hero.clientWidth, Math.max(hero.clientHeight, pin.clientHeight))
    dirty = true
  }
  const sizes = new ResizeObserver(resize)
  sizes.observe(hero)
  sizes.observe(pin)
  resize()
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(hero)
  let scrolled = -1
  let lastZ = 0
  let remember = () => {}

  const draw = (dt: number) => {
    const still = session ? session.paused : held
    if (!still) tick += dt
    if (!still && !intro) clock += dt
    const pose = session ? session.frame(dt) : intro ? intro.step(dt) : demoPose(clock)
    // The ride behind the page reached the village: wipe to the start instead of jumping there.
    if (!session && pose.z > lastZ + 1000) wipe()
    lastZ = pose.z
    remember()
    const hours = !session && hoursAt()
    if (hours && hours.seen && (!still || dirty || hours.p !== scrolled)) {
      drawHours(stage, canvas, tick, pose, time)
      stage.setTime(time)
      scrolled = hours.p
      if (visible) dirty = true
    }
    if (!visible) return
    if (intro?.landed) arrive()
    stage.flight = intro?.flight ?? null
    const [x, y0] = intro ? [0, 0] : spot()
    const y = y0 + (session ? 0 : Math.max(0, pin.clientHeight - hero.clientHeight) / 2 / pin.clientHeight)
    const k = calm.matches ? 1 : 1 - Math.exp(-6 * dt)
    const [r0, u0] = [right, up]
    right = Math.abs(x - right) < 0.001 ? x : right + (x - right) * k
    up = Math.abs(y - up) < 0.001 ? y : up + (y - up) * k
    stage.shift(right, up)
    if (!still || dirty || r0 !== right || u0 !== up) stage.render(tick, pose)
    dirty = false
  }
  let last = performance.now()
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    draw(dt)
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)

  /* Changing the light or the mountain: the old picture is wiped off by the same stepped slope. */
  const wipe = () => {
    if (calm.matches) return
    if (visible) {
      curtain.width = canvas.width
      curtain.height = canvas.height
      curtain.style.width = canvas.style.width
      curtain.style.height = canvas.style.height
      curtain.getContext('2d')!.drawImage(canvas, 0, 0)
      reveal(curtain)
    }
    if (hoursAt().seen && !session) wipeHours()
  }
  if (intro) {
    // The first picture is wiped in from plain sky.
    curtain.width = curtain.height = 1
    curtain.style.width = curtain.style.height = '100%'
    const g = curtain.getContext('2d')!
    g.fillStyle = '#a6d9df'
    g.fillRect(0, 0, 1, 1)
    reveal(curtain)
  }
  const change = (apply: () => void) => {
    if (!calm.matches && visible) {
      dirty = true
      draw(0)
    }
    wipe()
    apply()
    mark()
    dirty = true
  }
  setTime = (next) => {
    if (next === time) return
    change(() => stage.setTime((time = next)))
    session?.map()
  }
  setPlace = (next) => {
    if (next === place) return
    change(() => {
      stage.setPlace((place = next))
      session?.moved()
    })
    label()
    store.set('snope-place', next)
  }
  mark()

  const hold = $('hold')
  const markHold = () => {
    hold.classList.toggle('held', held)
    setLabel(hold, held ? 'Unfreeze' : 'Freeze')
  }
  hold.addEventListener('click', () => {
    arrive()
    held = !held
    markHold()
  })
  markHold()

  play = (from) => {
    if (session) return
    arrive()
    const opener = document.activeElement as HTMLElement | null
    const back = scrollY
    const at = from ?? demoPose(clock)
    let saved = tick
    document.body.classList.add('playing')
    ground()
    scrollTo({ top: 0, behavior: 'instant' })
    visible = true
    session = new Session(from ?? { x: at.x, z: at.z }, () => ({ place, time, ride }), (apply) => { wipe(); apply(); dirty = true }, () => {
      release()
      session = null
      dirty = true
      document.body.classList.remove('playing')
      ground()
      scrollTo({ top: back, behavior: 'instant' })
      opener?.focus({ preventScroll: true })
    })
    const release = keep.hold(session.pause)
    remember = () => {
      if (!session || tick - saved < 1) return
      saved = tick
      keep.write({ ...session.spot, place, time })
    }
    if (from) session.pause()
  }
  const before = keep.read()
  if (before) {
    setPlace(before.place)
    setTime(before.time)
    play(before)
  } else if ($('status').textContent) play()
  $('status').textContent = ''

  /* The page, the trick guide and the wardrobe all show the same rider. */
  const kept = saved()
  const showing: ((next: Outfit) => void)[] = []
  const put = (next: Outfit) => {
    ride = next.ride ?? ride
    stage.rider.wear(next)
    showing.forEach((show) => show(next))
    dirty = true
  }
  put(kept)
  const design = gear((next) => {
    put(next)
    if (!showing.length) {
      const chest = wardrobe({ ...kept, ...next }, put, (id) => design(id))
      showing.push(tricks({ ...kept, ...next }), chest.show, outfits({ ...kept, ...next }, chest.keep, (id) => design(id)), yard({ ...kept, ...next }))
    }
  })
}

start().catch((error) => {
  console.error(error)
  document.body.classList.remove('intro')
  hero.classList.add('still')
  play = null
  all<HTMLButtonElement>('[data-play]').forEach((b) => (b.disabled = true))
  $('status').textContent = 'This browser can’t draw the mountain. The game needs WebGL 2, which recent versions of Safari, Chrome, Firefox and Edge have.'
})
