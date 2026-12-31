import { APP } from '../mascot/pets'
import { radio } from '../sound/radio'
import { MOODS, type Mood } from '../sound/tracks'

/** Told only when it changed, so the keyboard stays where it is. */
export const fill = (el: HTMLElement, key: string, make: () => Node[]) => {
  if (el.dataset.key === key) return
  el.dataset.key = key
  el.replaceChildren(...make())
}
export const button = (data: Record<string, string>, text: string) => {
  const b = document.createElement('button')
  Object.assign(b.dataset, data)
  b.textContent = text
  return b
}

/** Four moods, a line about the one you chose, and its songs. Used by the card in the game and by the page. */
const MODES = '<div class="tuner moods" role="group" aria-label="Mood"></div><p class="about" role="status"></p>'
export const PICK = `${MODES}<ul aria-label="Songs"></ul>`
/** On the page the records themselves are the list. */
export const PICK_SHORT = MODES

/** The list shows the song you hear. */
export function here(pick: HTMLElement) {
  const list = pick.querySelector('ul')!
  const now = list.querySelector('[aria-pressed="true"]')
  if (now) list.scrollTop += now.getBoundingClientRect().top - list.getBoundingClientRect().top
}

/** What a mood is like: the one somebody points at, else the one that is on. */
export const about = (pick: HTMLElement, peek?: string | null) => { pick.querySelector('.about')!.textContent = MOODS[(peek ?? radio.set.mood) as Mood | 'auto'][1] }

export function showPick(pick: HTMLElement) {
  const { mood } = radio.set
  fill(pick.querySelector<HTMLElement>('.moods')!, 'moods', () => (Object.keys(MOODS) as (Mood | 'auto')[]).map((m) => button({ mood: m }, MOODS[m][0])))
  pick.querySelectorAll<HTMLElement>('[data-mood]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mood === mood)))
  about(pick)
  const list = pick.querySelector<HTMLElement>('ul')
  if (!list) return
  const changed = list.dataset.key !== mood
  fill(list, mood, () => radio.tracks('snope').filter((t) => mood === 'auto' || t.mood === mood)
    .sort((a, b) => (APP ? a.title.localeCompare(b.title) : 0)).map((t) => {
      const li = document.createElement('li')
      li.append(button({ song: t.id }, t.title))
      return li
    }))
  list.querySelectorAll<HTMLElement>('[data-song]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.song === radio.track?.id)))
  if (changed) here(pick)
}
