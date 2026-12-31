import type { Ride } from './board'
import type { Shape } from './plank'

/** Boards and skis to choose from. Any graphic goes on any shape. */
export interface GearShape { name: string; note: string; shape: Shape }

const BASE = { bend: 0.7, noseRise: 0.15, tailRise: 0.15, round: 1 }
const LONG = { bend: 0.72, noseRise: 0.17, tailRise: 0.03, round: 1 }
export const SHAPES = {
  // A board is modelled pointing right, and rides with its nose on the left: front and back swap here.
  board: {
    classic: { name: 'All-rounder', note: 'Same both ways round.', shape: { ...BASE, half: 0.84, waist: 0.15, flare: 0.04 } },
    fish: { name: 'Fish', note: 'Fat nose, thin tail. Loves deep snow.', shape: { ...BASE, half: 0.84, waist: 0.165, flare: 0.05, taper: -0.3, noseRise: 0.05, tailRise: 0.22 } },
    long: { name: 'Long one', note: 'Hard to turn. Hard to stop.', shape: { ...BASE, half: 1.02, waist: 0.135, flare: 0.035, bend: 0.78 } },
    stubby: { name: 'Stubby', note: 'Basically a tea tray.', shape: { ...BASE, half: 0.68, waist: 0.2, flare: 0.03, bend: 0.62, noseRise: 0.18, tailRise: 0.18 } },
    surf: { name: 'Surfboard', note: 'Took a wrong turn in Hawaii.', shape: { ...BASE, half: 1, waist: 0.21, flare: -0.06, bend: 0.3, taper: 0.12, noseRise: 0.1, tailRise: 0.14 } },
    door: { name: 'Door', note: 'Someone is cold now.', shape: { ...BASE, half: 0.86, waist: 0.25, flare: 0, bend: 0.94, noseRise: 0.02, tailRise: 0.02 } },
    swallow: { name: 'Swallowtail', note: 'Two tails. No bird.', shape: { ...BASE, half: 0.92, waist: 0.185, flare: 0.03, bend: 0.6, taper: -0.12, noseRise: 0.02, tailRise: 0.24, notch: 0.34, square: 0.72 } },
    pintail: { name: 'Needle', note: 'Points where you’ve been.', shape: { ...BASE, half: 1.08, waist: 0.17, flare: -0.05, bend: 0.25, taper: -0.24, noseRise: 0.04, tailRise: 0.2 } },
    skate: { name: 'Snowskate', note: 'It lost its wheels in October.', shape: { ...BASE, half: 0.6, waist: 0.15, flare: 0, bend: 0.62, noseRise: 0.16, tailRise: 0.16 } },
    ironing: { name: 'Ironing board', note: 'The trousers are fine now.', shape: { ...BASE, half: 1.02, waist: 0.2, flare: -0.02, bend: 0.35, taper: 0.18, noseRise: 0.01, tailRise: 0.03, square: 0.8 } },
    baguette: { name: 'Baguette', note: 'Crusty edges. Good grip.', shape: { ...BASE, half: 0.98, waist: 0.105, flare: 0, bend: 0.7, noseRise: 0.07, tailRise: 0.07 } },
  },
  skis: {
    classic: { name: 'All-rounder', note: 'Fine everywhere.', shape: { ...LONG, half: 0.92, waist: 0.052, flare: 0.022 } },
    fat: { name: 'Fat ones', note: 'They float. So do you.', shape: { ...LONG, half: 0.94, waist: 0.078, flare: 0.022, taper: 0.16, noseRise: 0.23 } },
    race: { name: 'Racers', note: 'Long, thin, impatient.', shape: { ...LONG, half: 1.12, waist: 0.044, flare: 0.012, bend: 0.82, noseRise: 0.13 } },
    twin: { name: 'Twin tips', note: 'Turned up at both ends.', shape: { ...LONG, half: 0.8, waist: 0.06, flare: 0.026, noseRise: 0.2, tailRise: 0.19 } },
    blades: { name: 'Snowblades', note: 'Basically long shoes.', shape: { ...LONG, half: 0.46, waist: 0.062, flare: 0.02, bend: 0.6, noseRise: 0.13, tailRise: 0.1 } },
    planks: { name: 'Fence planks', note: 'Grandpa learned on these.', shape: { ...LONG, half: 1.16, waist: 0.075, flare: 0, bend: 0.9, noseRise: 0.14, tailRise: 0 } },
    spoons: { name: 'Spoons', note: 'Wide in front. Soup not included.', shape: { ...LONG, half: 0.9, waist: 0.05, flare: 0.05, taper: 0.2, noseRise: 0.22 } },
    noodles: { name: 'Noodles', note: 'For going across, slowly, forever.', shape: { ...LONG, half: 1.2, waist: 0.034, flare: 0.002, bend: 0.84, noseRise: 0.18 } },
    bananas: { name: 'Bananas', note: 'Only the middle touches the snow.', shape: { ...LONG, half: 0.9, waist: 0.07, flare: 0, bend: 0.3, noseRise: 0.26, tailRise: 0.24 } },
  },
} satisfies Record<Ride, Record<string, GearShape>>
/** Which shape of each. */
export type Shapes = Record<Ride, string>
export const PLAIN: Shapes = { board: 'classic', skis: 'classic' }

export const shapeOf = (ride: Ride, id: string): Shape => {
  const list: Record<string, GearShape> = SHAPES[ride]
  return (Object.hasOwn(list, id) ? list[id] : list.classic).shape
}
