/** Wind, edges in the snow and landings. All of it is filtered noise, so there is nothing to download. */
export class SnowSound {
  private noise: AudioBuffer
  private wind: { gain: GainNode; tone: BiquadFilterNode }
  private edge: { gain: GainNode; tone: BiquadFilterNode }

  constructor(private ctx: AudioContext) {
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const d = this.noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    this.wind = this.layer('lowpass', 400, 0.6)
    this.edge = this.layer('bandpass', 1500, 0.7)
  }

  private layer(type: BiquadFilterType, hz: number, q: number) {
    const src = new AudioBufferSourceNode(this.ctx, { buffer: this.noise, loop: true })
    const tone = new BiquadFilterNode(this.ctx, { type, frequency: hz, Q: q })
    const gain = new GainNode(this.ctx, { gain: 0 })
    src.connect(tone).connect(gain).connect(this.ctx.destination)
    src.start()
    return { gain, tone }
  }

  /** of: how they ride, or null for silence. Softer under music. */
  step(of: { speed: number; carve: number; air: boolean; still: boolean } | null, music: boolean) {
    const now = this.ctx.currentTime
    const fast = of && !of.still ? Math.min(1, of.speed / 32) : 0
    const soft = music ? 0.55 : 1
    this.wind.gain.gain.setTargetAtTime((0.015 * (of ? 1 : 0) + 0.16 * fast ** 2) * soft, now, 0.25)
    this.wind.tone.frequency.setTargetAtTime(260 + 900 * fast, now, 0.3)
    const cut = of && !of.air && !of.still ? 0.25 + Math.min(1, Math.abs(of.carve)) : 0
    this.edge.gain.gain.setTargetAtTime(0.09 * cut * Math.min(1, fast * 1.6) * soft, now, 0.05)
    this.edge.tone.frequency.setTargetAtTime(1100 + 1300 * fast, now, 0.1)
  }

  /** Coming down on snow. hard: 0 to 1. */
  thump(hard: number) {
    const now = this.ctx.currentTime
    const src = new AudioBufferSourceNode(this.ctx, { buffer: this.noise })
    const tone = new BiquadFilterNode(this.ctx, { type: 'lowpass', frequency: 900 })
    const gain = new GainNode(this.ctx, { gain: 0.12 + 0.3 * Math.min(1, hard) })
    tone.frequency.setTargetAtTime(140, now, 0.05)
    gain.gain.setTargetAtTime(0, now + 0.02, 0.07)
    src.connect(tone).connect(gain).connect(this.ctx.destination)
    src.start(now, Math.random() * 2, 0.6)
  }
}
