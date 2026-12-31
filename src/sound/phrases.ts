import { spectrum } from './spectrum.ts'

/** Where a phrase starts, learnt from the 120 drops the owner marked by ear in five songs (2026-12-28): the sound itself changes there, other instruments and mostly another chord, and it comes back every 8 or 16 beats.
    How loud it is says little. How much each change counts, looking 2, 4, 8 and 16 beats either way: */
const WIDE = [2, 4, 8, 16]
const COLOUR = [2, 1.9, 1.7, 1.6]
const CHORD = [1, 0.8, 1.2, 1]
const KICK = 0.8
/** Edges of the parts of the sound, in Hz. */
const PARTS = [30, 140, 300, 600, 1200, 2500, 5500]
/** Seconds between two phrases that both count, at least. */
const APART = 6
/** What a break in the pattern costs, and changing from every second phrase to every phrase. */
const SLIP = 3.5
const PACE = 1
/** Below this a phrase is not worth it. */
const DULL = -0.6

const spread = (v: number[]) => {
  const mean = v.reduce((a, b) => a + b, 0) / v.length
  return [mean, Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length) || 1]
}

/** beats: in seconds. phrase: beats in one. kick: how hard the bass hits on each beat. stops: where the whole band comes back at once, which always counts. */
export function phrasesIn(samples: Float32Array, rate: number, beats: number[], phrase: number, kick: number[], stops: number[]): number[] {
  const n = beats.length
  if (n < phrase * 4) return stops
  // What every beat sounds like: six parts from low to high, and the twelve notes.
  const parts = beats.map(() => new Float32Array(6))
  const notes = beats.map(() => new Float32Array(12))
  const frames = new Uint16Array(n)
  const size = 1024
  const of = Array.from({ length: size / 2 }, (_, i) => (i * rate) / size)
  const partOf = of.map((f) => (f < PARTS[0] ? -1 : PARTS.findIndex((_, i) => f < PARTS[i + 1])))
  const noteOf = of.map((f) => (f > 120 && f < 2200 ? ((Math.round(12 * Math.log2(f / 440)) % 12) + 12) % 12 : -1))
  const count = (list: number[], many: number) => Array.from({ length: many }, (_, i) => list.filter((o) => o === i).length || 1)
  const [inPart, inNote] = [count(partOf, 6), count(noteOf, 12)]
  let b = -1
  for (let at = 0; at + size < samples.length; at += Math.round(rate * 0.04)) {
    while (b + 1 < n && beats[b + 1] <= (at + size / 2) / rate) b++
    if (b < 0) continue
    const s = spectrum(samples, at, size)
    for (let i = 1; i < size / 2; i++) {
      if (partOf[i] >= 0) parts[b][partOf[i]] += s[i] / inPart[partOf[i]]
      if (noteOf[i] >= 0) notes[b][noteOf[i]] += s[i] / inNote[noteOf[i]]
    }
    frames[b]++
  }
  parts.forEach((p, i) => { for (let k = 0; k < 6; k++) p[k] /= frames[i] || 1 })
  notes.forEach((c, i) => {
    for (let k = 0; k < 12; k++) c[k] /= frames[i] || 1
    const mean = c.reduce((a, v) => a + v, 0) / 12
    const long = Math.hypot(...c.map((v) => v - mean)) || 1
    for (let k = 0; k < 12; k++) c[k] = (c[k] - mean) / long
  })
  const change = (of: Float32Array[], wide: number) => of.map((_, i) => {
    const mean = (from: number, to: number) => {
      const some = of.slice(Math.max(0, from), to)
      return Array.from(of[0], (_, k) => some.reduce((a, v) => a + v[k], 0) / (some.length || 1))
    }
    const [a, z] = [mean(i, i + wide), mean(i - wide, i)]
    return Math.hypot(...a.map((v, k) => v - z[k]))
  })
  // Each compared with the 32 beats around it: a quiet song has phrases too.
  const score = new Array<number>(n).fill(0)
  const add = (v: number[], by: number) => {
    const [, wide] = spread(v)
    v.forEach((x, i) => {
      const near = Array.from({ length: 33 }, (_, k) => v[Math.min(n - 1, Math.max(0, i - 16 + k))])
      score[i] += ((x - spread(near)[0]) / wide) * by
    })
  }
  WIDE.forEach((w, i) => {
    add(change(parts, w), COLOUR[i])
    add(change(notes, w), CHORD[i])
  })
  add(kick, KICK)
  const [mean, wide] = spread(score)
  const worth = score.map((v) => (v - mean) / wide)
  const nearest = (t: number) => beats.reduce((best, x, i) => (Math.abs(x - t) < Math.abs(beats[best] - t) ? i : best), 0)
  for (const t of stops) worth[nearest(t)] += 6

  // One row of phrases through the whole song. A live band may add or lose a beat, but it has to be worth it.
  const steps: [number, number][] = [[phrase, 0], [phrase - 1, SLIP], [phrase + 1, SLIP], [phrase / 2, SLIP * 1.1], [phrase * 1.5, SLIP * 1.1], [phrase - 2, SLIP * 1.3], [phrase + 2, SLIP * 1.3]]
  const [sum, from] = [new Float64Array(n), new Int32Array(n).fill(-1)]
  for (let i = 0; i < n; i++) {
    let top = i < phrase * 2 ? 0 : -1e9
    for (const [g, cost] of steps) if (i >= g && sum[i - g] - cost > top) [top, from[i]] = [sum[i - g] - cost, i - g]
    sum[i] = worth[i] + top
  }
  let at = n - 1
  for (let i = n - phrase * 2; i < n; i++) if (sum[i] > sum[at]) at = i
  const row: number[] = []
  for (; at >= 0; at = from[at]) row.unshift(at)
  // Of those, the ones that stand out, mostly every second one.
  const best = row.map(() => 0)
  const back = row.map(() => -1)
  row.forEach((r, i) => {
    let top = 0
    for (let j = i - 1; j >= Math.max(0, i - 8); j--) {
      if (beats[r] - beats[row[j]] < APART) continue
      const v = best[j] - ((i - j) % 2 ? PACE : 0)
      if (v > top) [top, back[i]] = [v, j]
    }
    best[i] = Math.min(8, Math.max(-1.5, worth[r])) - DULL + top
  })
  const picked: number[] = []
  for (let i = best.indexOf(Math.max(...best)); i >= 0; i = back[i]) picked.unshift(beats[row[i]])
  // A stop counts at its exact moment. Nothing right at the start or the end: nobody could land there.
  const end = samples.length / rate - 8
  return [...picked.filter((t) => stops.every((s) => Math.abs(s - t) > 1.5)), ...stops].filter((t) => t > 2 && t < end).sort((p, q) => p - q)
}
