import { priceOf } from './prices'

const KEY = 'snope-purse'
interface Saved { coins: number; owned: string[] }
const read = (): Saved | null => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return s && Number.isFinite(s.coins) && Array.isArray(s.owned) ? { coins: Math.max(0, Math.floor(s.coins)), owned: s.owned.map(String) } : null
  } catch { return null }
}
const first = read()
let coins = first?.coins ?? 0
const owned = new Set(first?.owned)
const heard: (() => void)[] = []
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify({ coins, owned: [...owned] })) } catch { /* private window: lasts until you close it */ }
  heard.forEach((f) => f())
}

/** The coins on this device, and what they bought. */
export const purse = {
  /** Nobody has played here since there were coins. */
  fresh: !first,
  get coins() { return coins },
  has: (key: string) => priceOf(key) === 0 || owned.has(key),
  /** What it still costs to have all of these. */
  cost: (keys: string[]) => [...new Set(keys)].reduce((sum, k) => sum + (purse.has(k) ? 0 : priceOf(k)), 0),
  earn(n: number) {
    coins += n
    save()
  },
  /** Buys everything on the list you don't have yet. Returns false, and takes nothing, if there isn't enough. */
  buy(keys: string[]) {
    const cost = purse.cost(keys)
    if (cost > coins) return false
    coins -= cost
    purse.give(keys)
    return true
  },
  give(keys: string[]) {
    keys.forEach((k) => priceOf(k) && owned.add(k))
    save()
  },
  /** Calls back now and at every change. */
  watch(f: () => void) {
    heard.push(f)
    f()
  },
}
