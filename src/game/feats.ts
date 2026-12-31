import { purse } from './purse'

/** What is counted over all rides together. App only: the website has nobody to bring out with it. */
export type Feat = 'flips' | 'combos' | 'coins' | 'races'
const KEY = 'snope-feats'
const none: Record<Feat, number> = { flips: 0, combos: 0, coins: 0, races: 0 }
const read = () => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (s) return Object.fromEntries(Object.keys(none).map((k) => [k, Math.max(0, Math.floor(Number(s[k]) || 0))])) as typeof none
  } catch { /* starts at nothing */ }
  // Whoever played before this was counted has at least earned what they have now.
  return { ...none, coins: purse.coins }
}
let kept: typeof none | undefined
/** Read when first needed, so that the website never does. */
const all = () => (kept ??= read())

export const feats = {
  of: (feat: Feat) => all()[feat],
  add(more: Partial<Record<Feat, number>>) {
    let any = false
    for (const [k, n] of Object.entries(more) as [Feat, number][]) if (n > 0) { all()[k] += n; any = true }
    if (any) try { localStorage.setItem(KEY, JSON.stringify(all())) } catch { /* private window: lasts until you close it */ }
  },
}
