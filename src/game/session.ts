import { PUZZLED, puzzled } from './puzzle'
import type { Company } from './company'
import { calm } from '../look/motion'
import type { TimeId } from '../look/palettes'
import type { PlaceId } from '../look/places'
import type { Ride } from '../rider/board'
import { layout, regionAt, regions } from '../world/layout'
import { EDGE } from '../world/terrain'
import { Ascent, COVERED, type Way } from './ascent'
import { best } from './bests'
import { bestTrick } from './trickbest'
import { Score } from './score'
import { lineName } from './line'
import { coinsFor, FIND_COINS, linkCoins } from './prices'
import { purse } from './purse'
import { feats } from './feats'
import { found } from './found'
import { landed } from './guide'
import { Gaze } from './gaze'
import { Input } from './input'
import { line, REGION_LINES } from './lines'
import { drawMap } from './map'
import { SCOOPS } from './drift'
import { astray, gone, station, wilds } from './station'
import { radio } from '../sound/radio'
import { moodOf } from '../sound/tracks'
import { gateTimes, Run, type Controls, type RunEvent } from './run'
import { Toast } from './toast'
import type { Due } from '../mascot/buried'
import { APP } from '../mascot/pets'
import { setLabel } from '../site/buttons'

const STEP = 1 / 120

const $ = (id: string) => document.getElementById(id)!

/** Seconds the score box counts your finds, after a new one. */
const FOUND = 6

/** A ride in progress: input, score display, pause menu. Drawing stays with the caller. */
export class Session {
  paused = false
  private run!: Run
  private input: Input
  private gaze = new Gaze(() => calm.matches)
  private told = false
  private late = 0
  private landings = 0
  private sat = false
  private toast = new Toast($('toast'))
  private menu = $('menu') as HTMLDialogElement
  private score = new Score()
  /** The mountain this ride is on, whatever is being looked at. */
  private place: PlaceId = 'alps'
  /** At the summit, until the first tap or key. */
  private waiting = false
  /** Just back at the summit: comes to a stop by itself, then waits for the tap. */
  private arriving = false
  /** Seconds until the rider stands where there is room for the lift, behind snow. Null when there is nothing to wait for. */
  /** Lost: seconds since they stopped to wonder, 0 while they still brake. */
  private lostFor: number | null = null
  private making: { left: number; x: number; z: number; lost: boolean } | null = null
  /** What this ride brought in: coins, and the longest time in the air. */
  private took = { coins: 0, air: 0 }
  /** Coins just won, for whoever draws them. */
  won = 0
  private region = -1
  /** Off the edge of the map. */
  private wide = false
  /** The end of the ride and the way back up. Null while riding. */
  private ascent: Ascent | null = null
  /** The mountain picked for the next ride. */
  private next: PlaceId = 'alps'
  private pressed = false

  /** look says which mountain, light and gear are showing; wipe changes the picture behind a wipe; snow covers it for that many seconds, and without a number slides off again. */
  constructor(from: { x: number; z: number; score?: number; pets?: string[] } | undefined, private company: Company, private look: () => { place: PlaceId; time: TimeId; ride: Ride }, private wipe: (apply: () => void) => void, private snow: (seconds?: number) => void, private travel: (to: PlaceId, apply: () => void) => void, private unlock: (place: PlaceId) => void, private onQuit: () => void) {
    this.input = new Input($('pad'), () => this.run.air, $('knob'), () => this.run.sitting, this.gaze, () => !!this.ascent?.busy)
    this.begin(from)
    // Said while the menu is open, it waits until you can read it.
    company.start((title, words) => (this.menu.open ? (this.word = [title, words]) : this.toast.say(title, words)), from?.pets)
    this.input.attach()
    $('hud').hidden = false
    $('pause').addEventListener('click', this.pause)
    $('tune').addEventListener('click', this.tune)
    $('tune').style.setProperty('--pause', `${$('pause').offsetWidth}px`)
    radio.follow(this.mood)
    radio.start()
    $('resume').addEventListener('click', this.close)
    $('again').addEventListener('click', this.again)
    this.pets.addEventListener('click', this.friends)
    $('quit').addEventListener('click', this.quit)
    $('arrived').addEventListener('click', this.choose)
    $('ways-up').addEventListener('click', this.back)
    $('skip-up').addEventListener('click', this.skip)
    this.menu.addEventListener('close', this.resume)
    addEventListener('keydown', this.keys)
    addEventListener('blur', this.pause)
    document.addEventListener('visibilitychange', this.hidden)
    $('pad').focus({ preventScroll: true })
  }

  /** Enough to carry on from here another time. */
  get spot() {
    const { x, z, score } = this.run
    return { x, z, score, pets: this.company.mine }
  }

  private begin(from?: ConstructorParameters<typeof Run>[0]) {
    if (this.making) this.snow()
    this.making = null
    this.lostFor = null
    this.arriving = false
    this.run = new Run(from)
    this.ascent = null
    this.offer(false)
    this.wide = false
    this.late = 0
    this.race()
    // Carrying on from a pause needs no start.
    if (!from) this.ready()
    this.region = from ? regionAt(from.z) : -1
    this.showFound()
  }

  /** A new ride: nothing earned yet. */
  private race() {
    this.place = this.look().place
    this.took = { coins: 0, air: 0 }
    this.score.start(this.place, this.run.score)
  }
  /** Sits down at the start and waits. */
  private ready(softly = false) {
    this.waiting = true
    this.arriving = false
    this.told = true
    this.run.wait(softly)
    if (softly) this.race()
    else this.toast.clear()
    this.input.clear()
    this.gaze.centre()
    $('start').hidden = false
    document.body.classList.add('waiting')
  }
  private go(ride = true) {
    this.waiting = false
    $('start').hidden = true
    document.body.classList.remove('waiting')
    if (!ride) return
    this.run.go()
    // The tap that starts the ride must not also jump or steer.
    this.input.clear()
    $('hints').classList.remove('gone')
    setTimeout(() => $('hints').classList.add('gone'), 9000)
  }

  private showFound() {
    $('found').textContent = `${found.on(this.look().place).length}/${layout.finds.length}`
  }
  private foundFor = 0

  /** Redraws the map in the pause menu. */
  map() {
    const { place, time } = this.look()
    const known = found.on(place)
    drawMap($('map') as HTMLCanvasElement, place, time, known, this.run)
    $('map-note').textContent = Math.abs(this.run.x) > EDGE ? 'You’re off the map. There’s no wall. If you get lost, somebody comes.' : known.length ? `Found ${known.length} of ${layout.finds.length}. Pale squares are still waiting.` : 'Pale squares are things to find. Look for tall gold flags.'
  }

  /** Another mountain was chosen: start at its summit. */
  moved() {
    this.keep()
    this.toast.clear()
    this.begin()
    $('pad').focus({ preventScroll: true })
    this.map()
  }

  private keys = (e: KeyboardEvent) => {
    if (document.body.classList.contains('touring') || (!this.paused && document.querySelector('dialog[open]'))) return
    // Any key starts the ride, except the ones that move around the page or pause.
    if (this.waiting && !this.paused && !e.metaKey && !e.ctrlKey && !e.altKey && !['Tab', 'Shift', 'Escape'].includes(e.key) && e.code !== 'KeyP' && !(e.target instanceof HTMLButtonElement)) return this.go()
    if (e.code === 'Space' && !e.repeat && !(e.target instanceof HTMLButtonElement)) this.skip()
    if (this.paused || e.repeat || (e.code !== 'Escape' && e.code !== 'KeyP')) return
    e.preventDefault()
    this.pause()
  }
  private hidden = () => document.hidden && this.pause()

  pause = () => {
    if (this.paused || document.body.classList.contains('touring')) return
    this.paused = true
    this.input.clear()
    this.keep()
    const trick = bestTrick.get(this.place)
    $('menu-score').textContent = `${this.run.score.toLocaleString('en-US')} points and ${this.run.metres.toLocaleString('en-US')} metres on this ride. ${best.get(this.place) ? `Your best here is ${best.get(this.place).toLocaleString('en-US')}.` : 'No best here yet.'}${trick ? ` Best trick: ${trick.name}, ${trick.points.toLocaleString('en-US')}.` : ''}`
    this.map()
    this.menu.showModal()
  }
  /** The radio holds the ride still while it is open. */
  private tune = () => {
    if (this.paused || document.body.classList.contains('touring')) return
    this.paused = true
    this.input.clear()
    void import('../site/radioCard').then((m) => m.radioCard(() => {
      this.paused = false
      $('pad').focus({ preventScroll: true })
    }))
  }
  /** Which songs suit the moment. Waiting at the summit counts as riding: you are about to. */
  private get mood() {
    const { time } = this.look()
    const resting = this.ascent || this.making || (this.run.sitting && !this.waiting && !this.arriving)
    return resting ? 'calm' : moodOf(time)
  }
  /** For what stands beside the rider: seconds until the next drop, when it is near. */
  beat: number | null = null
  /** What the last landing earned with the song. Whoever shows it takes it away. */
  hit: { boost: number; extra: number } | null = null
  private close = () => this.menu.close()
  private word: [string, string] | null = null
  private resume = () => {
    this.paused = false
    if (this.word) this.toast.say(...this.word)
    this.word = null
    $('pad').focus({ preventScroll: true })
  }
  private again = () => {
    this.wipe(() => this.begin())
    this.menu.close()
  }
  private pets = this.menu.querySelector<HTMLElement>('[data-pets]')!
  private friends = () => void import('../site/friends').then((m) => { m.friends(this.company, this.unlock, this.due); if (this.due) this.sale(null) })
  /** Somebody in the snow you can pay for since this ride. Only the app has them. */
  private due?: string
  private sale(it: Due | null) {
    this.due = it?.id
    if (it) {
      const lead = document.createElement('span')
      lead.textContent = `${it.lead} `
      $('arrived-line').replaceChildren(lead, it.line)
    }
    $('arrived').classList.toggle('told', !!it)
    const b = $('arrived').querySelector<HTMLElement>('[data-pets]')!
    b.classList.toggle('due', !!it)
    setLabel(b, it?.label ?? 'Pets')
  }
  private quit = () => {
    this.menu.close()
    this.end()
    this.onQuit()
  }

  private keep() {
    best.keep(this.place, this.run.score)
  }

  private end() {
    this.keep()
    this.company.end()
    this.go(false)
    this.score.hide()
    this.input.detach()
    $('hud').hidden = true
    $('pause').removeEventListener('click', this.pause)
    $('tune').removeEventListener('click', this.tune)
    radio.stop(moodOf(this.look().time))
    this.beat = this.hit = null
    $('resume').removeEventListener('click', this.close)
    $('again').removeEventListener('click', this.again)
    this.pets.removeEventListener('click', this.friends)
    $('quit').removeEventListener('click', this.quit)
    $('arrived').removeEventListener('click', this.choose)
    $('ways-up').removeEventListener('click', this.back)
    $('skip-up').removeEventListener('click', this.skip)
    $('skip-up').hidden = true
    this.offer(false)
    $('dig').hidden = true
    this.menu.removeEventListener('close', this.resume)
    removeEventListener('keydown', this.keys)
    removeEventListener('blur', this.pause)
    document.removeEventListener('visibilitychange', this.hidden)
    document.body.classList.remove('sitting')
    this.toast.clear()
  }

  private react(e: RunEvent) {
    // Coming in at the summit is not part of the ride.
    if (this.arriving && e.kind === 'trick') return
    if (e.kind === 'gate' && !calm.matches)
      $('gates').animate([{ transform: 'translateY(-6px)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' })
    if (e.kind === 'land') radio.land(e.hard)
    else if (e.kind === 'fall') radio.land(1)
    if (e.kind === 'find') {
      const { place } = this.look()
      if (found.add(place, e.name)) {
        this.earn(FIND_COINS)
        this.toast.say(e.name, line('find'), `+${FIND_COINS} coins`)
        this.foundFor = FOUND
      }
      this.showFound()
    } else if (e.kind === 'bottom') {
      this.keep()
      const lost = astray(this.run.x, this.run.z)
      if (lost) return this.muse()
      const { moved, x, z } = station(this.run.x, this.run.z)
      if (!moved) return this.arrive()
      // No room here for the lift and the cannon: over to the street, behind snow.
      this.making = { left: COVERED, x, z, lost }
      this.snow(COVERED)
    } else if (e.kind === 'free') {
      if (e.dug && this.landings++ % 2) this.toast.say('', line('free'))
    }
    else if (e.kind === 'trick') this.trick(e)
    else if (e.kind === 'fall') this.toast.say('', line('fall'))
    else if (e.kind === 'gate' && e.streak % 5 === 0) this.toast.say(`${e.streak} gates in a row`, line('gates'), `tricks x${gateTimes(e.streak)}`)
  }

  /** Too far out for anybody to find you. First it dawns on them: they stop, look around and scratch their head. */
  private muse() {
    if (this.lostFor !== null || this.making || this.ascent) return
    this.keep()
    this.toast.clear()
    if (calm.matches) this.strand()
    else this.lostFor = 0
  }

  /** The snow comes over it, and then almost nobody finds you. */
  private strand() {
    // Always set down again, facing him: the camera looks where you were going.
    this.making = { left: COVERED, ...wilds(this.run.x, this.run.z), lost: true }
    this.snow(COVERED)
  }

  private arrive(lost = false) {
    this.lostFor = null
    this.ascent = new Ascent(this.run, lost)
    this.offer(true)
    dispatchEvent(new Event('snope-down'))
  }

  /** The panel at the bottom of the mountain: where next, and how to get up there. */
  private offer(open: boolean) {
    $('arrived').hidden = !open
    $('ways-up').hidden = true
    document.body.classList.toggle('arrived', open)
    if (!open) return
    const lost = !!this.ascent?.lost
    $('arrived').classList.toggle('lost', lost)
    $('arrived-h').textContent = lost ? 'Where are you?' : 'You made it down'
    this.pick(this.look().place)
    const { coins, air } = this.took
    $('arrived-line').textContent = lost ? line('lost') : coins ? `${line('bottom')} ${coins.toLocaleString('en-US')} coins on the way${air > 1 ? `, and ${air.toFixed(1)} seconds in the air at the longest` : ''}.` : line('bottom')
    this.score.finish(this.run.score)
    if (this.due) this.sale(null)
    if (!lost && (import.meta.env.MODE === 'app' || (import.meta.env.DEV && APP))) void import('../mascot/buried').then((m) => { const it = m.due(coins); if (it) this.sale(it) })
    $('arrived').focus({ preventScroll: true })
  }
  /** Down in the village, choosing. */
  /** Seconds in the air right now, for the number beside the rider. Null on the snow. */
  get flying() {
    return this.ascent || this.arriving ? null : this.run.flying
  }
  get fell() {
    return this.run.down > 0
  }
  get choosing() {
    return this.ascent?.phase === 'offer'
  }
  get ways() {
    return this.ascent?.shown ?? null
  }
  private pick(place: PlaceId) {
    this.next = place
    for (const b of $('arrived').querySelectorAll<HTMLElement>('[data-next]')) b.setAttribute('aria-pressed', String(b.dataset.next === place))
  }
  /** The card was closed to look at the village: this brings it back. */
  private back = () => {
    $('ways-up').hidden = true
    $('arrived').hidden = false
    document.body.classList.add('arrived')
    $('arrived').focus({ preventScroll: true })
  }
  private choose = (e: Event) => {
    if ((e.target as HTMLElement).closest('[data-leave]')) {
      this.offer(false)
      $('ways-up').hidden = false
      return $('pad').focus({ preventScroll: true })
    }
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-next], [data-up], [data-pets], [data-home]')
    if (!b || !this.choosing) return
    if (b.dataset.home !== undefined) return this.quit()
    if (b.dataset.pets !== undefined) return this.friends()
    const next = b.dataset.next as PlaceId | undefined
    if (next) return purse.has(`place:${next}`) ? this.pick(next) : this.unlock(next)
    const way = b.dataset.up as Way
    this.offer(false)
    this.input.clear()
    $('pad').focus({ preventScroll: true })
    this.ascent!.go(way)
    if (calm.matches) this.up(way, true)
    else if (!this.told) this.toast.say('', matchMedia('(pointer: coarse)').matches ? 'Drag to look around.' : 'Move the mouse, or use the arrows, to look around.')
    else if (way !== 'cabin') this.toast.say('', line(way))
    this.told = true
  }
  /** Behind the wipe: the summit, of this mountain or another. */
  private up(way: Way | null, calm = false) {
    this.travel(this.next, () => {
      this.gaze.centre()
      this.run.toTop()
      this.race()
      this.region = -1
      this.showFound()
      if (way === 'cabin' && !calm) return this.ascent!.go('arrive')
      this.ascent = null
      if (calm) this.ready()
      else {
        this.arriving = true
        this.run.drop(30, -3, 5)
      }
    })
  }
  /** Straight to the summit, riding. */
  private skip = () => {
    if (!this.ascent?.busy || this.paused) return
    $('pad').focus({ preventScroll: true })
    this.input.clear()
    if (this.ascent.phase !== 'arrive') return this.up(null, true)
    // Already there, so only the hop is left out.
    this.wipe(() => {
      this.ascent = null
      this.ready()
    })
  }
  /** On the way up nothing moves the rider: the arrows look around, Space skips. */
  private climb(dt: number, { steer, push }: Controls) {
    if (this.ascent!.busy) {
      if (steer || push) this.gaze.swipe(steer * dt * 0.45, -push * dt * 0.45)
    }
    const { phase } = this.ascent!
    const now = this.ascent!.step(dt)
    // Behind snow: half a turn in one sweep would make people ill, and a wipe would show the cabin torn in two.
    if (now === 'cover') this.snow(COVERED)
    else if (now === 'turn') {
      this.gaze.centre()
      this.snow()
    }
    else if (now === 'leave') this.up(phase as Way)
    else if (now === 'end') this.ascent = null
    else if (now === 'hop') {
      this.arriving = true
      this.run.drop(0.4, 3.6, 4)
      this.toast.say('Back at the top', line('cabin'))
    }
  }

  /** Into the purse, into the air and onto the score box. */
  private earn(coins: number) {
    this.took.coins += coins
    if (import.meta.env.MODE === 'app' || (import.meta.env.DEV && APP)) feats.add({ coins })
    purse.earn(coins)
    this.won += coins
    if (!calm.matches)
      $('coins').animate([{ transform: 'translateY(-6px)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' })
  }

  /** The trick by its real name. A remark now and then, not every time. */
  private trick(e: Extract<RunEvent, { kind: 'trick' }>) {
    const fresh = landed.add(this.run.feet, e.ids)
    const remark = e.chain > 1 ? (this.landings++ % 2 ? '' : line('chain')) : fresh && e.ids.length ? 'First time. It’s in the trick guide now.' : this.landings++ % 3 ? '' : line('trick')
    this.score.trick(e.name, e.worth)
    const linked = linkCoins(e.line.length)
    // A trick on the beat pays more points. Coins stay as they are.
    const plain = Math.round(e.points / e.boost)
    const coins = coinsFor(plain) + linked
    if (e.boost > 1) this.hit = { boost: e.boost, extra: e.points - plain }
    const first = purse.fresh && !purse.coins
    this.earn(coins)
    // One combo, however long it gets: it counts when the second trick lands.
    if (import.meta.env.MODE === 'app' || (import.meta.env.DEV && APP)) feats.add({ flips: e.flips, combos: e.chain === 2 ? 1 : 0 })
    const { air } = e
    if (air) this.took.air = Math.max(this.took.air, air.seconds)
    // What the time in the air added, so a long flight visibly pays.
    const extra = air ? Math.max(1, coins - linked - coinsFor(plain - air.points * e.times)) : 0
    const flown = linked ? `${lineName(e.line)}, +${linked} of that.` : air ? `${air.seconds.toFixed(1)} s in the air, +${extra} of that.` : ''
    this.toast.say(e.name, first ? 'Your first coins. The wardrobe takes them.' : flown || remark, `+${coins} ${coins === 1 ? 'coin' : 'coins'}${e.times > 1 ? `, x${e.times}` : ''}`)
  }

  /** Advances the ride and returns what to draw. */
  frame(dt: number) {
    if (!this.paused) {
      this.late = Math.min(this.late + dt, 0.1)
      let controls: Controls = this.input.read()
      // The tap goes to the start, not to the board.
      if (this.waiting) {
        if (controls.press) this.go()
        controls = { steer: 0, push: 0, jump: false, grab: false }
      }
      this.pressed ||= !!controls.press
      // Sitting, Shift and the arrows look around. Without Shift they get up and ride.
      if (this.run.sitting && !this.ascent && controls.grab && (controls.steer || controls.push)) {
        this.gaze.swipe(controls.steer * dt * 0.45, -controls.push * dt * 0.45)
        controls = { ...controls, steer: 0, push: 0 }
      }
      if (this.making && (this.making.left -= dt) <= 0) {
        const { x, z, lost } = this.making
        this.run.put(x, z)
        this.making = null
        this.snow()
        this.arrive(lost)
      }
      if (this.arriving) {
        // Lands, brakes and sits down.
        controls = { steer: 0, push: this.run.air ? 0 : -1, jump: false, grab: false }
        if (!this.run.air && this.run.down <= 0 && this.run.speed < 1) this.ready(true)
      }
      if (!this.ascent && !this.making && !this.waiting && !this.arriving && !this.run.air && !this.run.sliding && this.run.down <= 0 && gone(this.run.x, this.run.z)) this.muse()
      if (this.lostFor !== null) {
        const skip = this.pressed
        controls = { steer: 0, push: this.run.air ? 0 : -1, jump: false, grab: false }
        const stopped = this.lostFor > 0 || (this.run.speed < 0.8 && !this.run.air && !this.run.sliding && this.run.down <= 0)
        if (stopped) {
          if (!this.lostFor) this.toast.clear()
          this.lostFor += dt
          this.pressed = false
          // Impatient? Any press goes straight on.
          if (!this.making && (this.lostFor > PUZZLED || (skip && this.lostFor > 0.4))) this.strand()
        }
      }
      if (this.ascent) this.climb(dt, controls)
      // Nothing to steer while choosing or on the way up.
      if (this.choosing || this.making) controls = { steer: 0, push: 0, jump: false, grab: false }
      this.run.feet = this.look().ride
      while (this.late >= STEP) {
        this.late -= STEP
        // A press counts once, however many steps this frame has.
        const press = this.pressed
        this.pressed = false
        if (this.ascent?.busy) continue
        if (this.lostFor) { this.run.stand(STEP); continue }
        this.run.boost = radio.times
        for (const e of this.run.step(STEP, { ...controls, press })) this.react(e)
        // Braking alone takes forever on a steep slope.
        if (this.lostFor === 0 && !this.run.air) this.run.speed = Math.max(0, this.run.speed - 10 * STEP)
      }
      this.showDig()
      this.company.step(dt, this.waiting, this.choosing || !!document.querySelector('dialog[open]'))
      const { score, streak } = this.run
      const sitting = this.ascent?.busy || this.run.sitting
      $('skip-up').hidden = !this.ascent?.busy
      const region = regionAt(this.run.z)
      if (region > this.region && this.region >= 0) this.toast.say(regions()[region].name, REGION_LINES[regions()[region].name])
      this.region = region
      const off = Math.abs(this.run.x)
      if (!this.wide && off > EDGE + 60) this.toast.say('Off the map', line('wide'))
      if (off > EDGE + 60) this.wide = true
      else if (off < EDGE - 60) this.wide = false
      this.score.step(dt, score, streak)
      this.foundFor -= dt
      $('found').parentElement!.hidden = this.foundFor <= 0
      if (sitting && !this.sat && !this.ascent && !this.waiting) this.toast.say('', this.told ? line('sit') : matchMedia('(pointer: coarse)').matches ? 'Drag up here to look around.' : 'Look around with the mouse, or with Shift and the arrows.')
      this.told ||= sitting
      this.sat = sitting
      this.gaze.step(dt, sitting, this.input.looking)
      document.body.classList.toggle('sitting', sitting && !this.choosing)
    }
    const pose = { ...(this.ascent?.busy ? this.ascent.pose() : { ...this.run.pose(), ...(this.lostFor ? { puzzle: puzzled(this.lostFor), free: 1 } : {}), ...this.ascent?.view }), look: this.gaze.look }
    radio.follow(this.mood)
    radio.ride(this.paused ? null : { speed: pose.speed, carve: pose.carve, air: pose.air, still: this.ascent?.busy || this.run.sitting || this.run.down > 0 })
    this.beat = this.waiting || this.run.sitting || this.choosing || this.ascent?.busy ? null : radio.beat
    return pose
  }

  private dugShown = -1
  /** Under the snow: what to do, and how far you are. */
  private showDig() {
    const { digging, stuck } = this.run
    const now = digging ? SCOOPS - stuck : -1
    if (now === this.dugShown) return
    this.dugShown = now
    const box = $('dig')
    box.hidden = now < 0
    box.querySelectorAll('i').forEach((p, i) => p.classList.toggle('on', i < now))
  }
}
