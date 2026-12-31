import { matchTaps, type Match } from './match'
import { SnowSound } from './snow'
import { mine } from './songs'
import { STATIONS, TRACKS, type Mood, type StationId, type Track } from './tracks'

const KEY = 'snope-radio'
/** Seconds between touching down and the drop, either way, for it to count as landing on it. */
const GAP = 0.25
/** Seconds of warning. Songs have a drop about every ten seconds, so a longer one would never leave the screen. */
export const WARNING = 4
export const DROP_TIMES = 2
/** Landing on any other beat: how close, and what it pays. */
const NEAR = 0.1
export const BEAT_TIMES = 1.25

interface Saved { station: StationId; /** auto follows the ride. */ mood: Mood | 'auto'; volume: number; /** Songs wanted, as opposed to silence. */ on: boolean; /** Wind, snow and landings. */ snow: boolean; /** The music comes from another app, so ours stays out of its way. */ other: boolean; /** Seconds the earbuds are later than they say, from tapping along. */ late: number }
const saved: Saved = { station: 'snope', mood: 'auto', volume: 0.7, on: true, snow: true, other: false, late: 0 }
try { Object.assign(saved, JSON.parse(localStorage.getItem(KEY) ?? '{}')) } catch { /* private window */ }

/** What you hear while riding, and on the page once somebody turned it on: a player with stations, and the snow. Makes no sound before somebody touched the page. */
class Radio {
  private ctx: AudioContext | null = null
  private music!: GainNode
  private snow!: SnowSound
  private el!: HTMLAudioElement
  private at = 0
  private riding = false
  /** Turned on from the page: goes on while you read, before and after a ride. */
  private browsing = false
  private ear!: AnalyserNode
  /** What the ride asks for right now. */
  private moment: Mood = 'ride'
  /** The song each mood stopped at, so it carries on from there. */
  private last: Partial<Record<Mood, string>> = {}
  /** Broken songs in a row, so a radio of nothing but those goes quiet. */
  private failed = 0
  private heard = new Set<() => void>()

  /** Calls back at every change, until the function it gives back is called. */
  watch(f: () => void) {
    this.heard.add(f)
    return () => void this.heard.delete(f)
  }
  private tell() {
    try { localStorage.setItem(KEY, JSON.stringify(saved)) } catch { /* lasts until you close it */ }
    this.heard.forEach((f) => f())
  }

  get set(): Readonly<Saved> { return saved }
  tracks(station = this.station): Track[] { return station === 'mine' ? mine.tracks : TRACKS[station] }
  /** The ones worth showing: those with songs, and always your own. */
  get stations() { return (Object.keys(STATIONS) as StationId[]).filter((s) => s === 'mine' || TRACKS[s].length) }
  get station(): StationId { return this.stations.includes(saved.station) ? saved.station : this.stations[0] }
  get track(): Track | undefined { return this.tracks()[this.at] }
  /** Meant to be heard, even while a song still loads. */
  get on() { return !this.matching && saved.on && !saved.other && !!this.track && (this.riding || this.browsing) }
  get playing() { return !!this.ctx && !this.el.paused }

  /** Really heard: not turned down to nothing, not still loading, and not silenced by the phone. Only then is there a beat to land on. */
  private get sounding() { return this.playing && this.on && saved.volume > 0 && this.ctx!.state === 'running' && this.el.readyState > 2 }

  private get mood(): Mood { return saved.mood === 'auto' ? this.moment : saved.mood }
  private get fits() { return !this.track?.mood || this.track.mood === this.mood }
  /** What the ride asks for, unless the player chose. The song playing always finishes: the next one follows. */
  follow(moment: Mood) {
    this.moment = moment
    if (!this.riding && !this.playing && !this.fits) this.at = this.near(1)
  }
  /** The player chooses. A mood starts right away; back on auto the song finishes first. */
  feel(mood: Mood | 'auto') {
    saved.mood = mood
    const own = this.station === 'mine'
    saved.station = 'snope'
    if (own) this.at = 0
    if ((own || mood !== 'auto') && !this.fits) this.at = this.near(1)
    this.hear()
  }
  /** Where the next song (1) or the one before (-1) is, among those that suit the moment. On the page there is no ride to follow: record after record, along the whole shelf. */
  private near(by: number) {
    const all = this.tracks()
    const shelf = saved.mood === 'auto' && this.browsing && !this.riding
    const fit = shelf ? all : all.filter((t) => !t.mood || t.mood === this.mood)
    if (!fit.length) return 0
    const here = fit.indexOf(this.track!)
    const from = here < 0 ? fit.findIndex((t) => t.id === this.last[this.mood]) : here
    return all.indexOf(fit[(from + by + 2 * fit.length) % fit.length])
  }

  /** A ride begins. Called from a tap where possible. */
  start() {
    this.riding = true
    this.attach()
  }
  private attach() {
    addEventListener('pointerup', this.wake)
    addEventListener('keydown', this.wake)
    document.addEventListener('visibilitychange', this.seen)
    void mine.load().then(() => { this.tell(); this.wake() })
    this.wake()
  }
  /** The ride is over. The song goes on over the page, unless it was off. moment: what suits the page. */
  stop(moment: Mood) {
    this.browsing = this.on
    this.riding = false
    this.moment = moment
    if (this.ctx) this.snow.step(null, false)
    if (!this.browsing) this.leave()
    this.tell()
  }
  private leave() {
    this.browsing = false
    removeEventListener('pointerup', this.wake)
    removeEventListener('keydown', this.wake)
    document.removeEventListener('visibilitychange', this.seen)
    this.quiet()
  }
  private quiet() {
    this.el?.pause()
    void this.ctx?.suspend()
  }
  private seen = () => {
    if (!document.hidden) return this.wake()
    // A radio goes on in another tab. A ride doesn't.
    if (!this.browsing) return this.quiet()
    if (this.ctx) this.snow.step(null, false)
  }

  /** Browsers only allow sound after a tap or a key, and phones take it away again now and then. */
  private wake = () => {
    if (!(this.riding || this.browsing) || (document.hidden && !this.browsing)) return
    if (!this.make()) return
    this.claim()
    if (this.ctx!.state !== 'running') void this.ctx!.resume().catch(() => {})
    this.sync()
  }
  /** Everything that makes sound, once somebody touched the page. */
  private make() {
    if (!this.ctx) {
      if (!navigator.userActivation?.hasBeenActive && navigator.userActivation) return false
      const ctx = (this.ctx = new AudioContext())
      this.el = new Audio()
      this.el.preload = 'auto'
      this.music = ctx.createGain()
      ctx.createMediaElementSource(this.el).connect(this.music).connect(ctx.destination)
      this.ear = new AnalyserNode(ctx, { fftSize: 256, smoothingTimeConstant: 0.6 })
      this.music.connect(this.ear)
      this.keys()
      this.snow = new SnowSound(ctx)
      this.el.addEventListener('ended', () => this.skip(1))
      this.el.addEventListener('playing', () => { this.failed = 0; this.tell() })
      this.el.addEventListener('pause', () => this.tell())
      this.el.addEventListener('error', () => {
        if (this.el.getAttribute('src') && ++this.failed < this.tracks().length) this.skip(1)
      })
      this.level()
    }
    return true
  }

  /** Buttons on a keyboard, earbuds or the lock screen. */
  private keys() {
    const set = (does: MediaSessionAction, f: () => void) => { try { navigator.mediaSession?.setActionHandler(does, f) } catch { /* not this one */ } }
    set('play', () => { if (!this.on) this.toggle() })
    set('pause', () => { if (this.on) this.toggle() })
    set('nexttrack', () => this.turn(1))
    set('previoustrack', () => this.turn(-1))
  }
  /** How loud the low notes are right now, 0 to 1, for whatever moves along. */
  get thump() {
    if (!this.playing) return 0
    const bins = new Uint8Array(8)
    this.ear.getByteFrequencyData(bins)
    return Math.max(...bins) / 255
  }

  /** Our songs should be heard right now. */
  private get want() { return this.on && (this.browsing || !document.hidden) }
  /** iPhones: mixing lets another app's music go on under the snow. Our own songs take over instead. */
  private claim() {
    const session = (navigator as { audioSession?: { type: string } }).audioSession
    const type = this.want || this.matching ? 'playback' : 'ambient'
    if (session && session.type !== type) session.type = type
  }

  /** Makes what is heard match what was chosen. */
  private sync() {
    if (!this.ctx) return
    const { track } = this
    this.claim()
    if (!this.want || !track) {
      this.el.pause()
      if (!track) this.el.removeAttribute('src')
      return
    }
    const fresh = this.el.dataset.id !== track.id || !this.el.getAttribute('src')
    if (fresh) {
      this.el.dataset.id = track.id
      this.el.src = track.file
      if (navigator.mediaSession) navigator.mediaSession.metadata = new MediaMetadata({ title: track.title, artist: track.by, album: 'Snope' })
      if (track.mood) this.last[track.mood] = track.id
    }
    // A new record is always started: not every browser says it stopped when a song ran out.
    if (!fresh && !this.el.paused && !this.el.ended) return
    this.music.gain.setValueAtTime(0, this.ctx.currentTime)
    this.level(0.5)
    this.el.play().catch(() => { /* no tap yet: the next one starts it */ })
  }
  /** Volume, squared because that is how ears work. slow: seconds it takes. */
  private level(slow = 0.05) {
    if (this.ctx) this.music.gain.setTargetAtTime(saved.volume ** 2, this.ctx.currentTime, slow)
  }

  /** Somebody asked for music. Always from a tap or a key. */
  private hear() {
    saved.on = true
    saved.other = false
    this.failed = 0
    if (!this.riding && !this.browsing) {
      this.browsing = true
      this.attach()
    } else this.wake()
    this.tell()
  }
  toggle() {
    if (!this.on) return this.hear()
    saved.on = false
    if (this.riding) this.sync()
    else this.leave()
    this.tell()
  }

  skip(by: number) {
    this.at = this.near(by)
    // The same song again, when there is only one.
    if (this.ctx) this.el.currentTime = 0
    this.sync()
    this.tell()
  }
  /** The same, asked for by hand: it plays, also when the music was off. */
  turn(by: number) {
    this.skip(by)
    this.hear()
  }
  tune(station: StationId) {
    saved.station = station
    this.at = 0
    if (!this.fits) this.at = this.near(1)
    this.hear()
  }
  pick(id: string) {
    saved.station = TRACKS.snope.some((t) => t.id === id) ? 'snope' : 'mine'
    this.at = Math.max(0, this.tracks().findIndex((t) => t.id === id))
    this.hear()
  }
  /** A song of yours goes away. The one playing keeps playing, unless it is that one. */
  async remove(id: string) {
    const now = this.track?.id
    await mine.remove(id)
    if (this.station === 'mine') this.at = Math.max(0, this.tracks().findIndex((t) => t.id === now))
    this.sync()
    this.tell()
  }
  change(to: Partial<Omit<Saved, 'station' | 'mood'>>) {
    const back = saved.other && to.other === false
    Object.assign(saved, to)
    this.level()
    if (back) {
      // No more music from another app: ours starts, also if it was off before. The other app put our sound to sleep, and may take a moment to let go.
      this.hear()
      setTimeout(() => { if (this.on) this.wake() }, 600)
      return
    }
    this.sync()
    this.tell()
  }

  /** How far the record is, and how long it is, in seconds. */
  get far(): [now: number, of: number] {
    const mine = this.ctx && this.el.dataset.id === this.track?.id
    return mine && this.el.duration > 0 && this.el.duration < Infinity ? [this.el.currentTime, this.el.duration] : [0, 0]
  }

  /** Seconds between the game making a sound and the ear hearing it: what the browser says, and what tapping along added. */
  private get lag() { return (this.ctx?.baseLatency ?? 0) + (this.ctx?.outputLatency ?? 0) + saved.late }
  /** Where in the song the ear is. Wireless earbuds are behind, so everything on screen and every landing waits for them. */
  private get now() { return this.el.currentTime - this.lag }
  private matching: Match | null = null
  /** Tap along with a few tocks, so the game knows how late the earbuds are. step: taps so far. end: seconds late, or null when it was no use. */
  match(step: (n: number) => void, end: (late: number | null) => void) {
    if (this.matching || !this.make()) return null
    const ctx = this.ctx!
    const heard = () => (ctx.baseLatency ?? 0) + (ctx.outputLatency ?? 0)
    const over = () => {
      this.matching = null
      if (this.riding || this.browsing) this.wake()
      else this.quiet()
      this.tell()
    }
    this.matching = matchTaps(ctx, step, (late) => {
      if (late !== null) saved.late = Math.max(-0.1, Math.min(0.6, late - heard()))
      over()
      end(late)
    }, over)
    this.sync()
    void ctx.resume().catch(() => {})
    return this.matching
  }

  /** Seconds until the next drop. Null when there is none soon. */
  get beat(): number | null {
    if (!this.sounding) return null
    const { now } = this
    const to = (this.track?.drops.find((d) => d > now) ?? Infinity) - now
    return to > WARNING ? null : to
  }
  /** Touching down right now is on the drop. */
  private get dropped() {
    const { now } = this
    return this.sounding && !!this.track?.drops.some((d) => Math.abs(d - now) <= GAP)
  }
  /** Seconds since the last beat, and to the next. */
  private get around(): [number, number] {
    const beats = this.sounding ? (this.track?.beats ?? []) : []
    const { now } = this
    let [a, b] = [0, beats.length]
    while (a < b) {
      const m = (a + b) >> 1
      if (beats[m] <= now) a = m + 1
      else b = m
    }
    return [now - (beats[a - 1] ?? -9), (beats[a] ?? now + 9) - now]
  }
  /** On for a moment at every beat, for whatever moves along. */
  get pulse() { return this.around[0] < 0.12 }
  /** What a trick landed right now pays. */
  get times() { return this.dropped ? DROP_TIMES : Math.min(...this.around) <= NEAR ? BEAT_TIMES : 1 }

  /** Every frame of a ride. Nothing moves while it is paused. */
  ride(of: { speed: number; carve: number; air: boolean; still: boolean } | null) {
    if (this.ctx) this.snow.step(saved.snow ? of : null, this.playing)
  }
  land(hard: number) { if (this.ctx && saved.snow) this.snow.thump(hard) }
}
export const radio = new Radio()
