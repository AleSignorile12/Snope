import { KEYS } from '../game/input'
import type { Session } from '../game/session'
import { AirTime } from './airtime'
import { BeatMark } from './beatmark'
import { artOf, boardOf, type Ride } from '../rider/board'
import type { Outfit } from '../rider/rider'
import type { TimeId } from '../look/palettes'
import { PLACES, type PlaceId, paletteFor } from '../look/places'
import { burst, setLabel, slideMarkers } from './buttons'
import { cursor } from './cursor'
import { keep, type Spot } from './keep'
import { pullOut } from './lift'
import { cover, drawHours, drawTurn, hoursAt, reveal, wipeHours } from './lights'
import { purse } from '../game/purse'
import { keysOf } from '../game/prices'
import { calm } from './steps'
import { glide } from './glide'
import { hands } from './hands'
import { motion } from './motion'
import { pick } from './pick'
import { keyboard } from './keyboard'
import { crosses } from './cards'
import { foot } from './foot'
import { over } from './over'
import { counters, unlock } from './shop'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const all = <T extends HTMLElement = HTMLElement>(q: string) => [...document.querySelectorAll<T>(q)]
const hero = $('hero')
const NAMES: Record<TimeId, string> = { dawn: 'at dawn', day: 'by day', golden: 'at golden hour', dusk: 'at dusk', night: 'at night' }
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
/** Whether it snows. Stays the way you left it. */
let snowing = store.get('snope-snow') === 'on'
let setSnow = (on: boolean) => { snowing = on }
let setPlace = (next: PlaceId) => { place = next }
/** Asks to open a closed mountain, then shows it and rides there. */
let open = (_next: PlaceId, _instead?: { label: string; go: () => void }) => {}

/** What the rider has on, for the cabin, which may be ready before or after them. */
let dressed: Outfit = {}
let dress = (next: Outfit) => { dressed = { ...dressed, ...next } }

const playing = () => document.body.classList.contains('playing')
const label = () => {
  setLabel(document.querySelector('[data-hour]')!, calm.matches ? 'Ride here' : `Ride ${NAMES[hour]}`)
  $('place-note').textContent = `${PLACES[place].note} ${PLACES[place].news}`
}
/** iPhones colour the strips behind the clock and the address bar like the page's edge: give them this sky and snow. */
let edged = ''
const ground = () => {
  const [hours, ride] = [hour, time].map((t) => paletteFor(place, t, snowing).surfaces.snow[1])
  document.body.style.setProperty('--hours-snow', hours)
  document.body.style.setProperty('--ride-snow', ride)
  const light = document.body.classList.contains('playing') ? time : hoursAt().here ? hour : null
  if (`${place} ${light} ${snowing}` === edged) return
  edged = `${place} ${light} ${snowing}`
  all('.edge').forEach((e) => e.remove())
  if (!light) return
  const { sky, snow } = paletteFor(place, light, snowing).surfaces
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
  $('arrive').inert = !calm.matches && out < 0.85
  const now = hoursAt()
  // Night falls on the pointer too: it is the sun or moon of whatever light you are looking at.
  document.body.dataset.sky = now.here && !calm.matches ? now.time : time
  if (now.time !== hour) {
    hour = now.time
    label()
  }
  ground()
}
glide.on(onScroll)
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
hands()
motion()
pick()
crosses()
over()
foot()
keyboard()
slideMarkers()
cursor($<HTMLCanvasElement>('goo'), () => document.body.classList.contains('playing') && !document.querySelector('dialog[open]'))
addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest?.('.go')
  if (b && e.detail) burst(e.clientX, e.clientY)
})

const mark = () => {
  all('[data-time]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.time === time)))
  all('[data-place]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.place === place)))
  all('[data-snow]').forEach((b) => b.setAttribute('aria-pressed', String(snowing)))
  $('top').dataset.light = time
  ground()
}
all('[data-time]').forEach((b) => b.addEventListener('click', () => { setTime(b.dataset.time as TimeId); onScroll() }))
all('[data-snow]').forEach((b) => b.addEventListener('click', () => {
  setSnow(!snowing)
  store.set('snope-snow', snowing ? 'on' : 'off')
  mark()
}))
all('[data-place]').forEach((b) => b.addEventListener('click', () => {
  // On the page you can look at any mountain. Riding there is another matter.
  const next = b.dataset.place as PlaceId
  if (playing() && !purse.has(`place:${next}`)) open(next)
  else setPlace(next)
}))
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
  const [{ Stage }, { fit }, { demoPose }, { Session }, { gear }, { tricks }, { wardrobe, saved }, { outfits }, { Opening }, { yard }, { Tour }, { line }, { Duo }, { Company }] = await Promise.all([
    import('../world/stage'), import('../world/fit'), import('../game/demo'), import('../game/session'), import('./gear'), import('./tricks'), import('./wardrobe'), import('./outfits'), import('../game/opening'), import('./yard'), import('../game/tour'), import('../game/lines'), import('../mascot/duo'), import('../game/company'),
  ])
  const canvas = $<HTMLCanvasElement>('view')
  const curtain = $<HTMLCanvasElement>('curtain')
  const pin = document.querySelector<HTMLElement>('.pin')!
  const duo = new Duo()
  const stage = new Stage(canvas, 1, duo)
  const company = new Company(duo.buddies)
  stage.chase.smooth = true
  stage.setPlace(place)
  stage.setTime(time)
  stage.snowing = snowing

  /** Where the self-riding run is, and the clock everything else moves by. */
  let clock = 6.5
  let tick = 0
  let held = calm.matches
  let dirty = true
  let session: Session | null = null
  /** The film over a mountain that was just opened. */
  let tour: InstanceType<typeof Tour> | null = null
  let ride: Ride = saved().ride
  let visible = true
  // Where the rider stands while the sign is up: right of it on wide screens, above it on phones.
  // At the bottom of the mountain the panel takes the same corner.
  const spot = () => (session?.choosing ? (innerWidth < 900 && innerHeight > 520 ? [0, 0.16] : [0.17, 0]) : session || out > 0.12 ? [0, 0] : innerHeight <= 520 ? [0.13, 0] : innerWidth < 900 ? [0, 0.11] : [0.09, 0])
  let [right, up] = [0, 0]
  // The page opens on the peaks, dives down the run and catches the rider on the first jump. A click or a key skips it. Scrolling lets it play on in the cabin's window.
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
    }
    const there = document.activeElement === $('skip')
    $('skip').hidden = true
    plant()
    if (there) document.querySelector<HTMLElement>('.sign [data-play]')!.focus({ preventScroll: true })
  }
  if (!intro) arrive()
  else {
    $('skip').hidden = false
    const hurry = (e: Event) => {
      // Tab only moves to the skip button. Scrolling pulls the page back while the shot goes on: cutting it short there looks like a hitch.
      if (!intro || out > 0.12 || (e instanceof KeyboardEvent && ['Tab', 'Shift', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'End', 'Home', ' '].includes(e.key))) return
      wipe()
      arrive()
    }
    // On click, not on press: the sign rises under the finger, and the same tap must not hit its buttons.
    for (const kind of ['keydown', 'click']) addEventListener(kind, hurry, { passive: true })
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
  const air = new AirTime()
  const beat = new BeatMark()

  const draw = (dt: number) => {
    const still = session ? session.paused : held
    if (!still) tick += dt
    if (!still && !intro) clock += dt
    if (tour?.step(dt)) {
      wipe()
      caption()
    }
    if (tour?.done) endTour()
    const pose = tour ? tour.pose : session ? session.frame(dt) : intro ? intro.step(dt) : demoPose(clock)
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
    if (intro?.landed) arrive()
    // The sign is out of sight by now, so it and the menu can take their places early.
    else if (intro && out > 0.12) {
      $('skip').hidden = true
      plant()
    }
    if (!visible) return
    stage.flight = intro?.flight ?? null
    stage.tour = tour?.view ?? null
    stage.ways.pets = company.mine.length
    stage.ways.show((!tour && session?.ways) || null)
    if (session?.won) {
      if (!calm.matches) stage.coins.throw(session.won)
      session.won = 0
    }
    const [x, y0] = intro ? [0, 0] : spot()
    const y = y0 + (session ? 0 : Math.max(0, pin.clientHeight - hero.clientHeight) / 2 / pin.clientHeight)
    const k = calm.matches ? 1 : 1 - Math.exp(-6 * dt)
    const [r0, u0] = [right, up]
    right = Math.abs(x - right) < 0.001 ? x : right + (x - right) * k
    up = Math.abs(y - up) < 0.001 ? y : up + (y - up) * k
    stage.shift(right, up)
    if (tour) {
      const { light } = tour
      drawTurn(stage, canvas, curtain, light, () => stage.render(tick, pose))
      if (light.from !== light.to && light.k === 1) curtain.style.visibility = 'hidden'
    } else if (!still || dirty || r0 !== right || u0 !== up) stage.render(tick, pose)
    if (session && !tour) {
      const beside = stage.at(pose.x + 1.05, pose.y + 1.5, pose.z)
      air.step(session.flying, session.fell, beside)
      beat.step(session.beat, session.hit, beside)
      session.hit = null
    } else {
      air.hide()
      beat.hide()
    }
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
    const shut = curtain.style.visibility === 'visible' && curtain.width === 1
    // Already behind a plain sheet: that one goes, instead of showing the old picture again.
    if (visible && shut) reveal(curtain)
    else if (visible) {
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
  setSnow = (on) => change(() => (stage.snowing = snowing = on))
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
    // The rest of the page holds still too.
    document.body.classList.toggle('frozen', held)
    setLabel(hold, held ? 'Unfreeze' : 'Freeze')
  }
  hold.addEventListener('click', () => {
    arrive()
    held = !held
    markHold()
  })
  calm.watch(() => {
    held = calm.matches
    markHold()
  })

  play = (from) => {
    if (session) return
    if (!from && !purse.has(`place:${place}`)) return open(place, { label: 'Ride the Alps', go: () => { setPlace('alps'); play!() } })
    arrive()
    const opener = document.activeElement as HTMLElement | null
    const back = scrollY
    let saved = tick
    document.body.classList.add('playing')
    ground()
    glide.jump(0)
    // To the summit, where every ride starts.
    if (!from) wipe()
    visible = true
    session = new Session(from, company, () => ({ place, time, ride }), (apply) => { wipe(); apply(); dirty = true }, (seconds) => (seconds ? cover(curtain, paletteFor(place, time).surfaces.snow[1], seconds) : reveal(curtain)), (to, apply) => {
      // Up the mountain, this one or another. The cabin and the cannon arrive there themselves, so this is not setPlace.
      wipe()
      if (to !== place) {
        stage.setPlace((place = to))
        store.set('snope-place', to)
        label()
      }
      apply()
      mark()
      dirty = true
    }, (to) => open(to), () => {
      release()
      if (curtain.style.visibility === 'visible') reveal(curtain)
      session = null
      dirty = true
      document.body.classList.remove('playing')
      ground()
      glide.jump(back)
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
  /* A mountain that was just bought: the ride waits at its summit while the camera has a look round. */
  const caption = () => {
    $('tour').querySelector('p')!.textContent = tour!.words
  }
  /* In the app every mountain has a pet, and it comes with the mountain. The website's build leaves this out. */
  let meet: ((place: PlaceId) => void) | null = null
  if (import.meta.env.MODE === 'app' || (import.meta.env.DEV && new URLSearchParams(location.search).has('app'))) {
    void import('./joined').then((m) => (meet = (at) => m.meet(at, (id) => company.pick(id))))
    // The Alps are never bought: Tappo comes the first time you make it down.
    addEventListener('snope-down', () => setTimeout(() => session?.choosing && meet?.(place), 1500))
  }
  const endTour = () => {
    if (!tour) return
    wipe()
    tour = stage.tour = null
    stage.setTime(time)
    dirty = true
    document.body.classList.remove('touring')
    $('tour').hidden = true
    $('pad').focus({ preventScroll: true })
    meet?.(place)
  }
  $('tour-skip').addEventListener('click', endTour)
  addEventListener('keydown', (e) => tour && e.key === 'Escape' && endTour())
  open = (to, instead) => unlock(to, () => {
    const menu = $<HTMLDialogElement>('menu')
    if (menu.open) menu.close()
    if (place !== to) setPlace(to)
    else session?.moved()
    if (!session) play!()
    if (calm.matches) return meet?.(to)
    tour = new Tour(PLACES[to].news)
    $('tour').querySelector('h2')!.textContent = `${PLACES[to].name} is open`
    caption()
    if (!tour.words) $('tour').querySelector('p')!.textContent = line('opened')
    document.body.classList.add('touring')
    $('tour').hidden = false
    $('tour-skip').focus({ preventScroll: true })
  }, instead)
  const kept = saved()
  if (purse.fresh) {
    // Whoever was here before there were coins keeps what they have on, and the mountain they were on.
    purse.give([...keysOf(kept.look), `board:${kept.shapes.board}`, `skis:${kept.shapes.skis}`, `art:${artOf(boardOf(store.get('snope-board')))}`, ...(store.get('snope-best') ? [`place:${place}`] : [])])
  }
  counters()
  const before = keep.read()
  if (before) {
    setPlace(before.place)
    setTime(before.time)
    play(before)
  } else if ($('status').textContent) play()
  $('status').textContent = ''

  /* The page, the trick guide and the wardrobe all show the same rider. */
  const showing: ((next: Outfit) => void)[] = []
  const put = (next: Outfit) => {
    ride = next.ride ?? ride
    stage.rider.wear(next)
    showing.forEach((show) => show(next))
    dress(next)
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

// Works without the mountain too.
void import('./airwaves').then((m) => {
  const wear = m.airwaves()
  wear(dressed)
  dress = wear
})
