import type { Ride } from './board'

/** Where to stand to see the whole rider and what they ride: how far round, how far off, how high to look. */
export type View = [around: number, far: number, aim: number]
export const GEAR: Record<Ride, View> = { board: [0, 3.9, 0.7], skis: [0.8, 4.9, 0.6] }
