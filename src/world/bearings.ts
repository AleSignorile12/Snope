import { mountain, pathX, sideX } from './terrain'

/** How far ahead on a run the view looks, in metres. */
const AHEAD = 80
/** Metres from a run at which the others start to count too. */
const NEAR = 10

/** The way to the runs from here, in radians: 0 is straight down the mountain, plus is to the right.
    On a run it is where that run goes. Out in the open it is the nearest one, and between two of them the middle. */
export function toRuns(x: number, z: number) {
  let [sum, all] = [0, 0]
  for (const run of [null, ...mountain.runs]) {
    const at = (d: number) => (run && sideX(run, d)) ?? pathX(d)
    const share = 1 / ((at(z) - x) ** 2 + NEAR * NEAR)
    sum += share * Math.atan2(at(z - AHEAD) - x, AHEAD)
    all += share
  }
  return sum / all
}
