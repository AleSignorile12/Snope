/** Follows a band's beat like a foot does: at one speed that drifts slowly, not jumping to every hit nearby. */

/** How far a band wanders from its usual speed, and how many speeds are tried in between. */
const WANDER = 0.07
const SPEEDS = 41
/** Hundredths of a second looked at together, and from one look to the next. */
const LOOK = 1200
const EVERY = 200
/** What a sudden change of speed costs, and what a beat that comes early or late costs. */
const STIFF = 0.4
const TIGHT = 150

/** The beat's length at every step. hits: how strong the hits are. beat: the usual length. */
function speeds(hits: Float32Array, beat: number): Float32Array {
  const n = hits.length
  const tried = Array.from({ length: SPEEDS }, (_, i) => beat * (1 - WANDER + (2 * WANDER * i) / (SPEEDS - 1)))
  const looks = Math.ceil(n / EVERY)
  const longest = Math.ceil(beat * (1 + WANDER) * 8) + 3
  const like = new Float64Array(longest)
  const rows: number[][] = []
  for (let l = 0; l < looks; l++) {
    const [a, b] = [Math.max(0, l * EVERY - LOOK / 2), Math.min(n, l * EVERY + LOOK / 2)]
    const part = hits.slice(a, b).map((v, i) => v * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (b - a))))
    for (let lag = 0; lag < longest; lag++) {
      let sum = 0
      for (let i = lag; i < part.length; i++) sum += part[i] * part[i - lag]
      like[lag] = sum
    }
    const at = (lag: number) => {
      const i = Math.floor(lag)
      const near = (k: number) => like[k - 1] + like[k] + like[k + 1]
      return near(i) + (near(i + 1) - near(i)) * (lag - i)
    }
    rows.push(tried.map((p) => (at(p) + at(p * 2) + at(p * 4) + at(p * 8)) / (like[0] || 1)))
  }
  // Compared with each look's own middle, so a quiet part doesn't count less for being quiet.
  let wide = 0
  for (const r of rows) {
    const mean = r.reduce((x, y) => x + y, 0) / SPEEDS
    r.forEach((v, i) => { r[i] = v - mean; wide += r[i] ** 2 })
  }
  wide = Math.sqrt(wide / (looks * SPEEDS)) || 1
  let best = new Float64Array(SPEEDS)
  const back = rows.map((r) => {
    const from = new Int32Array(SPEEDS)
    const next = new Float64Array(SPEEDS)
    for (let i = 0; i < SPEEDS; i++) {
      let top = -Infinity
      for (let j = 0; j < SPEEDS; j++) {
        const v = best[j] - STIFF * (i - j) ** 2
        if (v > top) [top, from[i]] = [v, j]
      }
      next[i] = top + r[i] / wide - 0.002 * (i - (SPEEDS - 1) / 2) ** 2
    }
    best = next
    return from
  })
  let at = best.indexOf(Math.max(...best))
  const way = new Float32Array(looks)
  for (let l = looks - 1; l >= 0; l--) {
    way[l] = tried[at]
    at = back[l][at]
  }
  return Float32Array.from({ length: n }, (_, i) => {
    const l = Math.min(looks - 1, i / EVERY)
    const [a, b] = [Math.floor(l), Math.min(looks - 1, Math.floor(l) + 1)]
    return way[a] + (way[b] - way[a]) * (l - a)
  })
}

/** The steps the beat falls on. tight: higher holds the speed through parts where the band plays around the beat. */
export function follow(raw: Float32Array, beat: number, tight = TIGHT): number[] {
  const n = raw.length
  const scale = Math.sqrt(raw.reduce((a, v) => a + v * v, 0) / n) || 1
  // One huge hit shouldn't pull the beat over.
  const cut = raw.map((v) => Math.min(4, v / scale))
  const hits = cut.map((v, i) => 0.25 * (cut[i - 1] ?? 0) + 0.5 * v + 0.25 * (cut[i + 1] ?? 0))
  const long = speeds(raw, beat)
  const [sum, from] = [new Float64Array(n), new Int32Array(n).fill(-1)]
  for (let i = 0; i < n; i++) {
    const b = long[i]
    let top = 0
    for (let j = Math.max(0, i - Math.floor(b * 1.3)); j <= i - Math.floor(b * 0.75); j++) {
      const v = sum[j] - tight * Math.log((i - j) / b) ** 2
      if (v > top) [top, from[i]] = [v, j]
    }
    sum[i] = hits[i] + top
  }
  let at = n - 1
  for (let i = Math.max(0, Math.round(n - long[n - 1] * 2)); i < n; i++) if (sum[i] > sum[at]) at = i
  const row: number[] = []
  for (; at >= 0; at = from[at]) row.push(at)
  row.reverse()
  // Half of what is left of the wobble goes too: each beat moves towards the middle of its neighbours.
  return row.map((b, i) => (i > 1 && i < row.length - 2 ? b * 0.5 + ((row[i - 2] + row[i - 1] + row[i + 1] + row[i + 2]) / 4) * 0.5 : b))
}
