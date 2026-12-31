import type { Buddy } from '../mascot/buddy'
import { MOST } from '../mascot/duo'
import { FIRST, isPet, OUT, PETS, type PetId } from '../mascot/pets'
import { one } from './lines'
import { yours } from './yours'

const $ = (id: string) => document.getElementById(id)!
/** Seconds after you sit down at the start before he comes, and how many starts he leaves you alone after a no. */
const [SOON, LATER] = [0.7, 2]
/** With a full house you are asked less: so many starts after a no, or after a change. */
const FULL = 3

/** And seconds after a yes before the next one asks. */
const ENCORE = 2.5
const after = (id: PetId) => OUT[(OUT.indexOf(id) + 1) % OUT.length]

/** Which mascots turn up and when, what they ask, and the way to send them home. How they move is their own business. */
export class Company {
  /** The ones you said yes to. Holds over the lift and other mountains, until you send them home. */
  mine: PetId[] = []
  /** Whose turn it is to ask. Nobody knows who comes first; after that they take turns. */
  private next: PetId = FIRST ?? OUT[Math.floor(Math.random() * OUT.length)]
  /** Starts to let pass, and seconds until somebody comes to this one. Null: not this time. */
  private pass = 0
  private wait: number | null = null
  private waiting = false
  /** The one who is here to ask. */
  private asker: Buddy | null = null
  private card = $('ask')
  private say: ((title: string, line: string) => void) | null = null

  constructor(private buddies: readonly Buddy[]) {
    this.card.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button')
      if (!b) return
      if (isPet(b.dataset.swap)) this.swap(b.dataset.swap)
      else this.answer('yes' in b.dataset)
    })
    addEventListener('keydown', (e) => {
      if (this.card.hidden || e.repeat || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return
      // The letter on the key, and on keyboards without these letters the key in their place.
      const key = /^[a-z]$/i.test(e.key) ? e.key.toLowerCase() : e.code.replace('Key', '').toLowerCase()
      const nth = this.choosing ? this.mine[Number(e.key) - 1] : undefined
      if (key !== 'n' && !nth && (key !== 'y' || this.choosing)) return
      // Any other key starts the ride. These two only answer him.
      e.preventDefault()
      e.stopImmediatePropagation()
      if (nth) this.swap(nth)
      else this.answer(key === 'y')
    })
  }

  start(say: (title: string, line: string) => void, mine: unknown) {
    this.say = say
    if (Array.isArray(mine) && !this.mine.length) this.mine = [...new Set(mine.filter(isPet).filter((id) => yours().includes(id)))].slice(0, MOST)
  }
  /** Back on the website: nobody rides along there. */
  end() {
    this.say = null
    this.card.hidden = true
    this.waiting = false
    this.asker = this.wait = null
    for (const b of this.buddies) b.vanish()
  }

  private get full() { return this.mine.length >= MOST }
  /** Yes, but there are two already: who goes home? */
  private choosing = false

  /** What the card asks, and what you can answer. */
  private ask(who: PetId, choosing = false) {
    this.choosing = choosing
    const { name } = PETS[who]
    $('ask-h').textContent = choosing ? 'Who goes home?' : this.full ? `${name} wants to come too` : `Can ${name} come along${this.mine.length ? ' too' : ''}?`
    $('ask-line').textContent = choosing ? `${name} takes the free place.` : this.full ? 'There’s room for two.' : PETS[who].asks ?? ''
    const button = (key: string, does: string, text: string, go: boolean) => `<button class="${go ? 'go' : 'quiet'}" ${does} aria-keyshortcuts="${key}"><span class="t">${text}</span><i data-k="${key}"></i></button>`
    this.card.querySelector('.row')!.innerHTML = choosing
      ? this.mine.map((id, i) => button(String(i + 1), `data-swap="${id}"`, PETS[id].name, true)).join('') + button('N', 'data-no', 'Nobody', false)
      : button('Y', 'data-yes', this.full ? 'Switch pets' : 'Yes', true) + button('N', 'data-no', 'No', false)
  }

  /** One goes home, and the one who asked takes the place. */
  private swap(out: PetId) {
    const { asker } = this
    if (!asker || !this.mine.includes(out)) return
    this.mine = this.mine.filter((id) => id !== out)
    this.of(out)?.go()
    this.answer(true)
    this.pass = FULL
  }

  private answer(yes: boolean) {
    const { asker } = this
    if (!asker) return
    if (yes && this.full) {
      this.ask(asker.who, true)
      this.card.querySelector<HTMLElement>('[data-swap]')?.focus({ preventScroll: true })
      return
    }
    const full = this.full
    this.card.hidden = true
    this.asker = null
    $('pad').focus({ preventScroll: true })
    if (yes) {
      this.mine.push(asker.who)
      asker.join()
      // The next one has seen that.
      this.wait = this.full ? null : ENCORE
    } else {
      this.off(asker)
      if (full) this.pass = FULL
    }
    this.say?.('', one(PETS[asker.who][yes ? 'join' : 'alone'] ?? ['']))
  }
  /** Picked by you, without having to ask. Two are along already: the one who came first makes room. */
  pick(who: PetId) {
    if (this.mine.includes(who) || !yours().includes(who)) return
    const out = this.full ? this.mine.shift() : undefined
    if (out) this.of(out)?.go()
    const { asker } = this
    // Whoever stands there asking comes along, or sees that the places are taken.
    if (asker && (asker.who === who || this.mine.length)) {
      this.card.hidden = true
      this.asker = null
      if (asker.who !== who) asker.go()
    }
    this.wait = null
    this.mine.push(who)
    this.say?.(out ? `${PETS[out].name} makes room` : '', one(PETS[who].join))
  }
  home(who: PetId) {
    this.mine = this.mine.filter((id) => id !== who)
    const b = this.of(who)
    if (b) this.off(b)
    this.say?.('', one(PETS[who].home))
  }
  private off(b: Buddy) {
    this.pass = LATER
    this.wait = null
    b.go()
  }
  /** Where one of them is now. */
  private of(who: PetId) { return this.buddies.find((b) => b.who === who && b.phase !== 'away') }
  private get free() { return this.buddies.find((b) => b.phase === 'away') }

  /** waiting: sitting at the top before a ride, the only time anybody comes to ask. On the way up they come along. busy: another card is open. */
  step(dt: number, waiting: boolean, busy: boolean) {
    const begun = waiting && !this.waiting
    this.waiting = waiting
    for (const id of this.mine) this.keep(id, waiting)

    const { asker } = this
    // The same start all over again: he comes again too.
    const lost = waiting && asker?.phase === 'away'
    if (begun || lost) {
      this.wait = lost || this.pass-- <= 0 ? SOON : null
      this.pass = Math.max(0, this.pass)
      this.asker = null
      if (lost) this.next = asker!.who
    }
    this.card.hidden = this.asker?.phase !== 'asking' || !waiting || busy
    if (!waiting) {
      // Off you go without an answer: he goes his own way too.
      if (this.asker && this.full) this.pass = FULL
      this.asker?.go()
      this.asker = this.wait = null
    } else if (this.wait !== null && (this.wait -= dt) <= 0 && this.free) {
      this.wait = null
      this.turnUp(this.free)
    }
  }

  /** A friend is always there. */
  private keep(who: PetId, waiting: boolean) {
    const b = this.of(who)
    if (b) { if (b.phase === 'coming' || b.phase === 'asking') b.join() }
    else {
      const { free } = this
      if (!free) return
      free.be(who)
      if (waiting) free.come()
      else free.there()
    }
  }

  private turnUp(b: Buddy) {
    // Everybody there is, is here.
    if (OUT.every((id) => this.mine.includes(id))) return
    while (this.mine.includes(this.next)) this.next = after(this.next)
    b.be(this.next)
    this.ask(b.who)
    this.next = after(this.next)
    this.asker = b
    b.come()
  }
}
