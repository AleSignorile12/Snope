import type { Ride } from '../board'
import { board } from './board'
import { skis } from './skis'
import { both, type Stance } from './stance'

/** On the bench of the cable car, turned towards the view: how far the feet are out in front of it, and which way they point. */
export const SEATED = { out: 0.46, yaw: -0.8 }
const POSE = { hip: 0.66, back: SEATED.out, yaw: SEATED.yaw, fold: 0.1, open: 0.2, gaze: 0, nod: 0.8, knee: [0.12, 1, -0.7], arms: both([0.2, -0.36, 0], [0.12, -0.56, -0.34]) } satisfies Partial<Stance>

export const BENCHES: Record<Ride, Stance> = {
  board: board(POSE),
  skis: skis({ ...POSE, pole: [0.35, -0.7, -0.5] }),
}
