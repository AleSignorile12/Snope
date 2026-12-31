import * as THREE from 'three'
import { blank, type Painted } from './blank'
import { ART } from './graphics'

export const BOARDS = {
  plain: { name: 'Plain', note: 'Your colours. Paint it in the wardrobe.' },
  gates: { name: 'Slalom', note: 'Red and blue gates, all the way down.' },
  dawn: { name: 'First lift', note: 'A sun that is always just coming up.' },
  pines: { name: 'Tree line', note: 'For people who aim between them.' },
  night: { name: 'Last run', note: 'One more, then dinner.' },
  wool: { name: 'Grandma', note: 'Knitted, by the look of it.' },
  blocks: { name: 'Leftovers', note: 'Made from other boards.' },
  donut: { name: 'Doughnut', note: 'Pink icing, real sprinkles.' },
  melon: { name: 'Watermelon', note: 'Summer, in the wrong place.' },
  rainbow: { name: 'All of them', note: 'Couldn’t choose. Didn’t.' },
  shark: { name: 'Big fish', note: 'Smile at whoever is below you.' },
  waves: { name: 'High tide', note: 'The sea, frozen. Sort of.' },
  flames: { name: 'Hot wax', note: 'Makes you faster. Everyone knows.' },
  checker: { name: 'Finish line', note: 'You are always already there.' },
  contour: { name: 'Old map', note: 'You are here. Probably.' },
  aurora: { name: 'Northern lights', note: 'Best seen lying down.' },
  space: { name: 'Far out', note: 'Low gravity, on paper.' },
  koi: { name: 'Pond', note: 'Two fish going the other way.' },
  pizza: { name: 'Leftover pizza', note: 'Cold, of course.' },
  piano: { name: 'Grand piano', note: 'Mind the black keys.' },
  leopard: { name: 'Big cat', note: 'Always lands on its feet.' },
  tape: { name: 'Do not cross', note: 'Too late.' },
  hearts: { name: 'Crush', note: 'On the mountain, obviously.' },
  cassette: { name: 'Side B', note: 'The better side.' },
  bolts: { name: 'Bad weather', note: 'The lift is closed. You aren’t.' },
  clouds: { name: 'Head up', note: 'Same view from both sides.' },
  metro: { name: 'Metro map', note: 'Change here for the gondola.' },
  toast: { name: 'Breakfast', note: 'Always lands butter side down.' },
  zebra: { name: 'Zebra', note: 'Look both ways.' },
  ticket: { name: 'Day pass', note: 'Valid until your knees say no.' },
  invaders: { name: 'High score', note: 'Insert coin to continue.' },
  sushi: { name: 'Sushi', note: 'Very fresh. Slightly frozen.' },
  plaid: { name: 'Picnic blanket', note: 'Ants not included.' },
  pencil: { name: 'Pencil', note: 'Draws a line down the mountain.' },
  postcard: { name: 'Wish you were here', note: 'Greetings from the chairlift.' },
  eyes: { name: 'Side eye', note: 'It saw that landing.' },
  maze: { name: 'Lost again', note: 'The way out is down.' },
  confetti: { name: 'Birthday', note: 'It’s somebody’s.' },
} as const
export type Graphic = keyof typeof BOARDS
/** A graphic, or a plain board with its paint in the same word. */
export type BoardId = Graphic | Painted
/** Which one on the shelf this is. */
export const artOf = (id: BoardId) => id.split(':')[0] as Graphic
/** Whatever was saved, made whole again. */
export const boardOf = (saved: unknown): BoardId => (Object.hasOwn(BOARDS, String(saved).split(':')[0]) ? (saved as BoardId) : 'gates')
/** What is on your feet. Every design comes as a board and as a pair of skis. */
export type Ride = 'board' | 'skis'

const W = 64
const H = 32
const cache = new Map<BoardId, THREE.Texture>()

export function boardTexture(id: BoardId): THREE.Texture {
  const known = cache.get(id)
  if (known) return known
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  const art = artOf(id)
  ;(art === 'plain' ? blank(id) : ART[art]).forEach((px, side) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < W; x++) {
        g.fillStyle = px(x, y)
        g.fillRect(x, y + side * 16, 1, 1)
      }
  })
  const t = new THREE.CanvasTexture(c)
  t.minFilter = t.magFilter = THREE.NearestFilter
  t.generateMipmaps = false
  t.flipY = false
  cache.set(id, t)
  return t
}
