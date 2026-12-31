const KEY = 'snope-lefty'
let lefty = false
try { lefty = localStorage.getItem(KEY) === '1' } catch { /* private window */ }
const heard: (() => void)[] = []

/** Which half of a phone steers. Usually the left one; the other way round for left-handed players. */
export const hand = {
  get lefty() { return lefty },
  set(next: boolean) {
    lefty = next
    try { localStorage.setItem(KEY, next ? '1' : '0') } catch { /* lasts until you close it */ }
    heard.forEach((f) => f())
  },
  /** Calls back now and at every change. */
  watch(f: () => void) {
    heard.push(f)
    f()
  },
}
