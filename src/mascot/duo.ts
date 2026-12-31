import { Group } from 'three'
import type { Actor, Pal, Pose } from '../rider/pose'
import { Rider, type Outfit } from '../rider/rider'
import { Buddy } from './buddy'
import { PET_IDS } from './pets'

/** So many ride along at once: one on each side of you. */
export const MOST = 2

/** The rider, and the mascots when they are around: two along with you, and one more at the start who would like to be. Goes wherever a rider goes. */
export class Duo implements Actor {
  readonly root = new Group()
  readonly rider = new Rider()
  readonly buddies = PET_IDS.slice(0, MOST + 1).map((who) => new Buddy(who))
  /** The first of them, for when one is enough. */
  readonly buddy = this.buddies[0]
  constructor() {
    this.buddies.forEach((b, i) => b.meet(...this.buddies.slice(i + 1)))
    this.root.add(this.rider.root, ...this.buddies.flatMap((x) => [x.root, x.steps.mesh]))
  }
  set narrow(v: boolean) { for (const b of this.buddies) b.narrow = v }
  get ride() { return this.rider.ride }
  get glows() { return this.rider.glows }
  wear(o: Outfit) { this.rider.wear(o) }
  update(t: number, pose: Pose) {
    this.rider.update(t, pose)
    for (const b of this.buddies) b.update(t, pose)
  }
  prints(pose: Pose) { return this.rider.prints(pose) }
  /** Those with a track of their own in the snow. Friends first; whoever is only visiting has paws. */
  get pals() {
    const here = this.buddies.filter((b) => b.phase !== 'away')
    const friends = here.filter((b) => b.phase === 'friend')
    return [...friends, ...here.filter((b) => b.phase !== 'friend')].slice(0, MOST).map((b) => b.pal).filter((p): p is Pal => !!p)
  }
}
