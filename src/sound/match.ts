/** Seconds from tock to tock, and how many taps it takes. The first ones are for finding the rhythm. */
const EACH = 0.8
export const TAPS = 8
const WARM = 2
/** Taps further apart than this say nothing. */
const LOOSE = 0.12

export interface Match { tap(): void; stop(): void }

/** Plays tocks and compares each tap with the tock it was meant for. end: seconds from making the sound to the tap, or null when the taps were all over the place. */
export function matchTaps(ctx: AudioContext, step: (n: number) => void, end: (late: number | null) => void, stopped: () => void): Match {
  const out = ctx.createGain()
  out.gain.value = 0.5
  out.connect(ctx.destination)
  const tocks: number[] = []
  const taps: number[] = []
  let next = 0
  let over = false
  const more = () => {
    // A context that just woke up has its own idea of now.
    if (ctx.state !== 'running') return
    next = Math.max(next, ctx.currentTime + 0.3)
    while (next < ctx.currentTime + 1.2) {
      const [o, g] = [ctx.createOscillator(), ctx.createGain()]
      o.frequency.setValueAtTime(900, next)
      o.frequency.exponentialRampToValueAtTime(300, next + 0.05)
      g.gain.setValueAtTime(1, next)
      g.gain.exponentialRampToValueAtTime(0.001, next + 0.09)
      o.connect(g).connect(out)
      o.start(next)
      o.stop(next + 0.1)
      tocks.push(next)
      next += EACH
    }
  }
  const timer = setInterval(more, 200)
  more()
  const close = () => {
    over = true
    clearInterval(timer)
    out.disconnect()
  }
  return {
    tap() {
      if (over) return
      const now = ctx.currentTime
      // Nobody hears a tock before it sounds, but a finger can be a little early.
      const of = tocks.filter((t) => t < now + 0.12).pop()
      if (of === undefined) return
      taps.push(now - of)
      step(taps.length)
      if (taps.length < TAPS) return
      close()
      const good = taps.slice(WARM).sort((a, b) => a - b)
      const middle = (good[(good.length >> 1) - 1] + good[good.length >> 1]) / 2
      const away = good.map((t) => Math.abs(t - middle)).sort((a, b) => a - b)
      end(away[away.length >> 1] > LOOSE ? null : middle)
    },
    stop() {
      if (over) return
      close()
      stopped()
    },
  }
}
