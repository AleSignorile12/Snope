import { radio } from '../sound/radio'
import { TAPS, type Match } from '../sound/match'
import { MOST_SONGS, mine } from '../sound/songs'
import { STATIONS, type Mood, type StationId } from '../sound/tracks'
import { cross } from './cards'
import { icon, NEXT, PAUSE, PLAY } from './icons'
import { button, fill, here, PICK, showPick } from './tuner'

const BIN = 'M2 2h2v1h1v1h1V3h1V2h2v2H8v1H7v1h1v1h1v2H7V8H6V7H5v1H4v1H2V7h1V6h1V5H3V4H2z'

let box: HTMLDialogElement | null = null
const $ = <T extends HTMLElement = HTMLElement>(q: string) => box!.querySelector<T>(q)!

function build() {
  box = document.createElement('dialog')
  box.id = 'radio'
  box.setAttribute('aria-labelledby', 'radio-h')
  box.innerHTML = `<h2 id="radio-h">Cold Cuts</h2>
  <div class="tuner" role="group" aria-label="Whose songs"></div>
  <div class="on-air"><div class="what" role="status"><strong></strong><span></span></div>
    <div class="keys-row"><button data-by="-1" aria-label="Previous song">${icon(NEXT)}</button><button data-hush></button><button data-by="1" aria-label="Next song">${icon(NEXT)}</button></div></div>
  <label class="loud"><span>Volume</span><input type="range" min="0" max="100" step="5"></label>
  <p class="hint">Touch down with a trick just as a new part of the song starts, on snow, a ramp or a rail, for x2 points. Your rider gets a count-in. Any other beat pays a little extra.</p>
  <div class="pick">${PICK}</div>
  <div class="yours"><ul></ul><label class="add"><input type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac" multiple><span>Add songs from your files</span></label><p class="told" role="status"></p></div>
  <div class="ticks"><button data-other><i></i><span><b>Music from another app</b><small>Start it in Spotify, Apple Music or anything else. Snope then only adds the snow.</small></span></button><button data-snow-sound><i></i><span><b>Snow sounds</b><small>Wind, edges and landings.</small></span></button></div>
  <div class="match"><button class="quiet" data-match><span class="t">Match my earbuds</span></button><p role="status"></p><button data-tap hidden></button><button data-enough hidden>Never mind</button></div>`
  document.body.append(box)
  cross(box)
  box.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button')
    if (!b) return
    const { station, mood, by, song, drop } = b.dataset
    if (station) radio.tune(station as StationId)
    else if (mood) radio.feel(mood as Mood | 'auto')
    else if (by) radio.turn(+by)
    else if (song) radio.pick(song)
    else if (drop) void radio.remove(drop)
    else if ('match' in b.dataset) match()
    else if ('enough' in b.dataset) matching?.stop(), rest(WHY)
    else if ('hush' in b.dataset) radio.toggle()
    else if ('other' in b.dataset) radio.change({ other: !radio.set.other })
    else if ('snowSound' in b.dataset) radio.change({ snow: !radio.set.snow })
  })
  $('input[type=range]').addEventListener('input', (e) => radio.change({ volume: +(e.target as HTMLInputElement).value / 100 }))
  // The moment the finger lands, not when it lifts.
  const pad = $('[data-tap]')
  pad.addEventListener('pointerdown', () => matching?.tap())
  pad.addEventListener('keydown', (e) => {
    if (e.repeat || (e.code !== 'Space' && e.code !== 'Enter')) return
    e.preventDefault()
    matching?.tap()
  })
  rest(WHY)
  const files = $<HTMLInputElement>('input[type=file]')
  files.addEventListener('change', () => void add([...files.files!]).then(() => (files.value = '')))
}

const WHY = 'Wireless earbuds play a little late. Tap along once and the game waits for them.'
let matching: Match | null = null
/** Not tapping: what it is for, or how it went. */
function rest(says: string) {
  matching = null
  $('.match p').textContent = says
  for (const b of box!.querySelectorAll<HTMLElement>('.match button')) b.hidden = !('match' in b.dataset)
}
function match() {
  const pad = $('[data-tap]')
  const left = (n: number) => (pad.textContent = n ? `${TAPS - n} more` : 'Tap on every tock')
  matching = radio.match(left, (late) => {
    rest(late === null ? 'Those taps were all over the mountain. One more try?' : late < 0.05 ? 'Spot on. Nothing to wait for.' : `They’re ${late.toFixed(2)} seconds late. The game waits for them now.`)
    $('[data-match]').focus({ preventScroll: true })
  })
  if (!matching) return
  $('.match p').textContent = 'Put your earbuds in and tap when you hear the tock.'
  for (const b of box!.querySelectorAll<HTMLElement>('.match button')) b.hidden = 'match' in b.dataset
  left(0)
  pad.focus({ preventScroll: true })
}

let busy = false
async function add(files: File[]) {
  if (busy) return
  busy = true
  const wrong: string[] = []
  const had = mine.tracks.length
  for (const f of files) {
    $('.told').textContent = `Listening to ${f.name}…`
    const said = await mine.add(f)
    if (said) wrong.push(said)
    show()
  }
  $('.told').textContent = wrong.join(' ')
  busy = false
  // The first song you add starts by itself.
  const first = mine.tracks[had]
  if (first && !radio.playing && !radio.set.other) radio.pick(first.id)
}

function show() {
  if (!box) return
  const { station, stations, track, set } = radio
  fill($('.tuner'), stations.join(), () => stations.map((s) => button({ station: s }, STATIONS[s])))
  $('.tuner').hidden = stations.length < 2
  box.querySelectorAll<HTMLElement>('[data-station]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.station === station)))
  box.classList.toggle('other', set.other)
  box.classList.toggle('none', !track)
  $('.what strong').textContent = set.other ? 'Another app' : (track?.title ?? 'No songs yet')
  $('.what span').textContent = set.other ? 'Skip songs from your earbuds or your lock screen.' : track ? track.by : 'Add a few of your own to ride to.'
  const { on } = radio
  const hush = $('[data-hush]')
  hush.setAttribute('aria-label', on ? 'Pause the music' : 'Play the music')
  if (hush.dataset.on !== String(on)) hush.innerHTML = icon(on ? PAUSE : PLAY)
  hush.dataset.on = String(on)
  $<HTMLInputElement>('input[type=range]').value = String(Math.round(set.volume * 100))
  $('.hint').hidden = !track?.drops.length && !track?.beats?.length
  $('.match').hidden = set.other || !track
  $('.yours').hidden = station !== 'mine' || set.other
  const pick = $('.pick')
  pick.hidden = station === 'mine' || set.other
  if (!pick.hidden) showPick(pick)
  const songs = mine.tracks
  fill($('.yours ul'), songs.map((s) => s.id).join(), () => songs.map((s) => {
    const li = document.createElement('li')
    const bin = button({ drop: s.id }, '')
    bin.innerHTML = icon(BIN)
    bin.setAttribute('aria-label', `Remove ${s.title}`)
    li.append(button({ song: s.id }, s.title), bin)
    return li
  }))
  box.querySelectorAll<HTMLElement>('[data-song]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.song === track?.id)))
  $('.add').hidden = songs.length >= MOST_SONGS
  $('[data-other]').setAttribute('aria-pressed', String(set.other))
  $('[data-snow-sound]').setAttribute('aria-pressed', String(set.snow))
}

/** Opens the radio. after: when it closes again. */
export function radioCard(after: () => void) {
  if (!box) build()
  $('.told').textContent = ''
  show()
  const off = radio.watch(show)
  rest(WHY)
  box!.addEventListener('close', () => { matching?.stop(); rest(WHY); off(); after() }, { once: true })
  box!.showModal()
  here($('.pick'))
}
