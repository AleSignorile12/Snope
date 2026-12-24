import { BOARDS, boardTexture, type BoardId } from '../rider/board'
import { actPose, Preview } from '../rider/preview'
import type { Outfit } from '../rider/rider'
import { PLAIN, SHAPES, type GearShape, type Shapes } from '../rider/shapes'
import { alone, GEAR, VIEWS } from '../rider/views'
import { HOUSE, PATTERNS, RAIL_IDS, RAILS, surprise, take, tidy, type Garment, type Look, type Pick3, type RailId, type Swatches } from '../rider/wardrobe'
import { calm } from './steps'
import { Thumbs } from './thumbs'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const read = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') } catch { return null } }
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false } }
const one = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)]
type Worn = Required<Outfit>
type Tab = RailId | 'gear'

/** What was saved on this device, or the house outfit. */
export function saved(): { look: Look; shapes: Shapes } {
  const s = read('snope-shapes') as Partial<Shapes> | null
  const known = (ride: keyof Shapes) => (s && Object.hasOwn(SHAPES[ride], String(s[ride])) ? String(s[ride]) : PLAIN[ride])
  const look = read('snope-look')
  return { look: look ? tidy(look) : HOUSE, shapes: { board: known('board'), skis: known('skis') } }
}

const option = (key: string, on: boolean, name: string, note: string, extra = '') =>
  `<button data-key="${key}" aria-pressed="${on}">${extra}<strong>${name}</strong><span>${note}</span></button>`
const dyes = (label: string, at: number, colours: Swatches, on: string) =>
  `<fieldset><legend>${label}<em>${colours[on].name}</em></legend><div class="dyes">${Object.entries(colours).map(([id, c]) =>
    `<button data-key="dye:${at}:${id}" aria-pressed="${id === on}" aria-label="${c.name}" title="${c.name}" style="--c:${c.hex}"></button>`).join('')}</div></fieldset>`

/** A picture with a name under it. The words about the chosen one go below the grid. */
const tiles = (kind: string, chosen: string, items: Record<string, { name: string; note: string }>) =>
  `<div class="tiles">${Object.entries(items).map(([id, g]) => `<button data-key="${kind}:${id}" aria-pressed="${id === chosen}"><img alt="" data-thumb="${id}"><strong>${g.name}</strong></button>`).join('')}</div><p class="said">${items[chosen].note}</p>`

/** The wardrobe: a rider you can turn, everything they can wear, and it is all kept on this device. */
export function wardrobe(worn: Worn, wear: (next: Outfit) => void, graphic: (id: BoardId) => void) {
  const box = $<HTMLDialogElement>('wardrobe')
  const canvas = $<HTMLCanvasElement>('fit-view')
  const [rails, panel, note] = [$('rails'), $('fit-panel'), $('fit-note')]
  const thumbs = new Thumbs()
  let view: Preview | null = null
  let tab: Tab = 'jacket'
  let angle = 0.55
  let held = 0

  const keep = (next: Outfit) => {
    wear(next)
    const ok = (!next.look || write('snope-look', next.look)) && (!next.shapes || write('snope-shapes', next.shapes))
    note.textContent = ok ? 'Saved on this device.' : 'This window can’t save. The outfit lasts until you close it.'
  }

  const list = () => {
    if (tab === 'gear') {
      const { ride, shapes, board } = worn
      const all: Record<string, GearShape> = SHAPES[ride]
      return `${tiles('shape', shapes[ride], all)}
        <h3>Graphic</h3><div class="items art">${(Object.keys(BOARDS) as BoardId[]).map((id) => option(`art:${id}`, board === id, BOARDS[id].name, BOARDS[id].note,
          `<img alt="" src="${(boardTexture(id).image as HTMLCanvasElement).toDataURL()}">`)).join('')}</div>`
    }
    const [item, main, second, pattern = 'own'] = worn.look[tab]
    const rail = RAILS[tab] as { patterned?: true; items: Record<string, Garment>; main: Swatches; second: Swatches }
    const garment = rail.items[item]
    const two = garment.two ?? (['own', 'plain'].includes(pattern) ? '' : 'Pattern colour')
    const patterns = rail.patterned ? `<fieldset><legend>Pattern</legend><div class="patterns">${Object.entries(PATTERNS).map(([id, name]) => `<button data-key="pattern:${id}" aria-pressed="${id === pattern}">${name}</button>`).join('')}</div></fieldset>` : ''
    return tiles('item', item, rail.items) + (item === 'none' || tab === 'ears' ? '' : dyes('Colour', 1, rail.main, main) + (two ? dyes(two, 2, rail.second, second) : '') + patterns)
  }

  const show = () => {
    const names: [Tab, string][] = [...RAIL_IDS.map((id): [Tab, string] => [id, RAILS[id].name]), ['gear', worn.ride === 'skis' ? 'Skis' : 'Board']]
    const focus = box.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.key : undefined
    rails.innerHTML = names.map(([id, name]) => `<button data-key="tab:${id}" aria-pressed="${id === tab}">${name}</button>`).join('')
    panel.innerHTML = list()
    thumbs.fill([...panel.querySelectorAll<HTMLImageElement>('[data-thumb]')].map((img) => {
      const id = img.dataset.thumb!
      const { ride, board, look, shapes } = worn
      if (tab === 'gear') return { img, view: GEAR[ride], wear: { ride, board, look, shapes: { ...shapes, [ride]: id } } }
      return { img, view: VIEWS[tab], wear: { ride: tab === 'boots' ? 'board' : 'skis', look: alone(look, tab, take(tab, id, look[tab])) } }
    }))
    // The buttons were made again: the keyboard stays where it was.
    if (focus) box.querySelector<HTMLElement>(`[data-key="${focus}"]`)?.focus({ preventScroll: true })
    rails.querySelector('[aria-pressed="true"]')!.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    if (calm.matches) paint(1)
  }

  const press = (key: string) => {
    const [kind, a, b] = key.split(':')
    if (kind === 'tab') {
      tab = a as Tab
      panel.scrollTop = 0
    } else if (kind === 'shape') keep({ shapes: { ...worn.shapes, [worn.ride]: a } })
    else if (kind === 'art') graphic(a as BoardId)
    else if (tab !== 'gear') {
      const next = kind === 'item' ? take(tab, a, worn.look[tab]) : ([...worn.look[tab]] as Pick3)
      if (kind === 'pattern') next[3] = a
      if (kind === 'dye') next[Number(a)] = b
      keep({ look: { ...worn.look, [tab]: next } })
    }
    show()
  }
  for (const part of [rails, panel]) part.addEventListener('click', (e) => {
    const key = (e.target as HTMLElement).closest<HTMLElement>('[data-key]')?.dataset.key
    if (key) press(key)
  })

  $('fit-random').addEventListener('click', () => {
    keep({ look: surprise(), shapes: { ...worn.shapes, [worn.ride]: one(Object.keys(SHAPES[worn.ride])) } })
    graphic(one(Object.keys(BOARDS) as BoardId[]))
    show()
  })

  /* Turning the rider: by itself, until you take over. */
  let finger: number | null = null
  let last = 0
  let far = 4.7
  const paint = (t: number) => view?.draw(t, { ...actPose({}, 3.3), crouch: 0 }, angle, far)
  // The picture takes the shape of its frame; a narrow one steps back so the skis still fit.
  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!view || !w || !h) return
    view.size(Math.round((168 * w) / h), 168)
    far = 4.7 * Math.min(1.25, Math.max(1, (0.8 * h) / w))
    if (calm.matches) paint(1)
  }).observe(canvas)
  const spin = (by: number) => {
    angle -= by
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
    last = now
    paint(now / 1000)
    requestAnimationFrame(loop)
  }

  const open = () => {
    view ??= new Preview(canvas, 144, 168)
    view.wear(worn)
    thumbs.forget()
    angle = 0.55
    held = performance.now()
    box.showModal()
    note.textContent = 'Everything you pick is saved on this device.'
    show()
    requestAnimationFrame(loop)
  }
  document.querySelectorAll('[data-wardrobe]').forEach((b) => b.addEventListener('click', open))
  $('fit-close').addEventListener('click', () => box.close())

  /** Something changed, here or somewhere else on the page. */
  const changed = (next: Outfit) => {
    Object.assign(worn, next)
    view?.wear(next)
    if (box.open) show()
  }
  return { show: changed, keep }
}
