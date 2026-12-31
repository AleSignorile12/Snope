import { phrasesIn } from './phrases.ts'
import { follow } from './pulse.ts'

/** Steps of about a hundredth of a second. */
const HOP = 0.01
/** The slowest and the fastest beat, in seconds. A faster song counts every other one. */
const SLOW = 0.86
const FAST = 0.4

export interface Heard { /** Seconds at which a phrase starts that you can hear coming, or the band returns after a stop. */ drops: number[]; /** Every beat, in seconds. Empty when there is no steady one. */ beats: number[] }

const loudest = (of: Float32Array, share: number) => [...of].sort((p, q) => p - q)[Math.floor(of.length * share)]
/** The mean of any stretch, quickly. */
const means = (of: Float32Array) => {
  const upTo = new Float64Array(of.length + 1)
  for (let i = 0; i < of.length; i++) upTo[i + 1] = upTo[i] + of[i]
  return (from: number, to: number) => {
    const [a, b] = [Math.max(0, Math.round(from)), Math.min(of.length, Math.round(to))]
    return b > a ? (upTo[b] - upTo[a]) / (b - a) : 0
  }
}

/** Finds the drops and the beat of a song. samples: one channel. */
export function listen(samples: Float32Array, rate: number, tight?: number): Heard {
  const hop = Math.round(rate * HOP)
  const step = hop / rate
  const n = Math.floor(samples.length / hop)
  const [all, kick, hits] = [new Float32Array(n), new Float32Array(n), new Float32Array(n)]
  // Three gentle low-passes split the sound in four: kick and bass, body, voices and brass, cymbals.
  const k = [140, 600, 2500].map((f) => 1 - Math.exp((-2 * Math.PI * f) / rate))
  const low = [0, 0, 0]
  const was = [0, 0, 0, 0]
  for (let i = 0; i < n; i++) {
    const sum = [0, 0, 0, 0]
    let total = 0
    for (let j = i * hop; j < (i + 1) * hop; j++) {
      const s = samples[j]
      for (let b = 0; b < 3; b++) low[b] += (s - low[b]) * k[b]
      const parts = [low[0], low[1] - low[0], low[2] - low[1], s - low[2]]
      for (let b = 0; b < 4; b++) sum[b] += parts[b] ** 2
      total += s * s
    }
    all[i] = Math.sqrt(total / hop)
    // A hit is any part that suddenly gets louder.
    for (let b = 0; b < 4; b++) {
      const now = Math.log1p(Math.sqrt(sum[b] / hop) * 100)
      hits[i] += Math.max(0, now - was[b])
      if (!b) kick[i] = Math.max(0, now - was[b])
      was[b] = now
    }
  }
  const stops = stopsIn(all, step)
  const { beats, phrase } = beatsIn(hits, step, tight)
  const round = (v: number[]) => v.map((t) => Math.round(t * 100) / 100)
  const thud = beats.map((t) => Math.max(...kick.subarray(Math.max(0, Math.round(t / step) - 3), Math.round(t / step) + 5)))
  return { drops: round(phrasesIn(samples, rate, beats, phrase, thud, stops)), beats: round(beats) }
}

/** The band stops for most of a second and comes back all together. A lone note in the gap is fine. */
function stopsIn(all: Float32Array, step: number): number[] {
  const n = all.length
  const s = (seconds: number) => seconds / step
  const top = loudest(all, 0.8)
  const found: number[] = []
  if (!top) return found
  const loud = means(all)
  const quiet = means(all.map((v) => (v < top * 0.16 ? 1 : 0)))
  for (let i = Math.round(s(3)); i < n - s(3); i++) {
    if (all[i] < top * 0.45 || quiet(i - s(0.25), i) < 0.8 || quiet(i - s(0.75), i) < 0.75) continue
    if (loud(i - s(5), i - s(0.75)) < top * 0.3 || loud(i, i + s(2.5)) < top * 0.45) continue
    found.push(i * step)
    i += Math.round(s(2))
  }
  return found
}

/** How often the song repeats itself gives the phrase, and that divided gives the beat. phrase: in beats, about four to six seconds. */
function beatsIn(raw: Float32Array, step: number, tight?: number): { beats: number[]; phrase: number } {
  const n = raw.length
  const near = means(raw)
  const hits = new Float32Array(n)
  let power = 0
  for (let i = 0; i < n; i++) {
    hits[i] = Math.max(0, near(i - 1, i + 2) - near(i - 40, i + 41))
    power += hits[i] ** 2
  }
  if (!power) return { beats: [], phrase: 8 }
  const seen = new Map<number, number>()
  const like = (lag: number) => {
    let sum = seen.get(lag)
    if (sum !== undefined) return sum
    sum = 0
    for (let i = lag; i < n; i++) sum += hits[i] * hits[i - lag]
    sum = ((sum / power) * n) / Math.max(n - lag, n / 4)
    seen.set(lag, sum)
    return sum
  }
  /** Around a lag, because nobody plays to the hundredth. */
  const about = (seconds: number) => {
    const lag = Math.round(seconds / step)
    let sum = 0
    for (let i = -4; i <= 4; i++) sum += like(lag + i)
    return sum
  }
  let [turn, most] = [4, -1]
  for (let t = 4; t < 12; t += step) if (about(t) > most) [turn, most] = [t, about(t)]
  let [beat, best, phrase] = [0.5 / step, -1, 8]
  for (const many of [8, 12, 16, 24]) {
    const t = turn / many
    if (t < FAST || t > SLOW) continue
    // Around 0.55 s is where people tap their foot.
    const score = (about(t) + about(t * 2) + about(t * 4) + 1.6 * about(t * 8) + 1.6 * about(t * 16)) * Math.exp(-0.5 * (Math.log2(t / 0.55) / 0.6) ** 2)
    if (score > best) [beat, best, phrase] = [t / step, score, turn > 6 ? many / 2 : many]
  }
  const row = follow(hits, beat, tight)
  // No steady beat: the hits on it are hardly stronger than anywhere else.
  const on = row.reduce((s, i) => s + near(i - 3, i + 4), 0) / row.length
  if (on < near(0, n) * 1.05) return { beats: [], phrase }
  return { beats: row.map((i) => i * step), phrase }
}

/** The same for a file. Decoded small and in one channel, so a long song doesn't fill a phone's memory. Throws when it can't be played. */
export async function listenTo(file: Blob): Promise<Heard> {
  const rate = 11025
  const sound = await new OfflineAudioContext(1, 1, rate).decodeAudioData(await file.arrayBuffer())
  return listen(sound.getChannelData(0), sound.sampleRate)
}
