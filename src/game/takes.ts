import type { Pose, Take } from '../rider/pose'

/** How much of each action is showing. A new take is only picked while none of it is. */
const SHOWS: Record<Exclude<keyof Take, 'ride'>, (p: Pose) => number> = {
  left: (p) => Math.max(0, -p.carve * Math.cos(p.spin)),
  right: (p) => Math.max(0, p.carve * Math.cos(p.spin)),
  tuck: (p) => p.crouch,
  brake: (p) => p.brake,
  air: (p) => p.lift ?? 0,
  spin: (p) => p.curl ?? 0,
  flip: (p) => p.curl ?? 0,
  land: (p) => p.land ?? 0,
  sit: (p) => p.sit,
  push: (p) => p.sit,
  look: (p) => p.sit,
  kneel: (p) => Math.max(p.fall ?? 0, p.tumble ?? 0),
  fall: (p) => Math.max(p.fall ?? 0, p.tumble ?? 0),
}
/** Enough for every list: 5 falls, 3 of the rest. */
const COUNT = (a: string) => (a === 'fall' ? 5 : 3)

/** Picks another way to do each thing every time it starts, never the same one twice in a row. */
export class Picker {
  readonly take: Take = {}
  private busy: Record<string, boolean> = {}

  constructor(private random: () => number = Math.random) {}

  step(pose: Pose) {
    for (const [name, amount] of Object.entries(SHOWS) as [keyof typeof SHOWS, (p: Pose) => number][]) {
      const now = amount(pose) > 0.03
      if (this.busy[name] !== false && !now) {
        const n = COUNT(name)
        const last = this.take[name]
        this.take[name] = last === undefined ? Math.floor(this.random() * n) : (last + 1 + Math.floor(this.random() * (n - 1))) % n
      }
      this.busy[name] = now
    }
  }
}
