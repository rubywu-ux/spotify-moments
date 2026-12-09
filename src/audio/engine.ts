// Generative music engine (Web Audio). Every track in data.ts has a sonic profile;
// this turns it into a continuous, seeded piece of music so the prototype has real,
// reactive audio without shipping copyrighted recordings.
import type { Track, Mode } from '../data'
import { VOICE_LINES } from './voiceLines'

const SCALES: Record<Mode, number[]> = {
  minor: [0, 2, 3, 5, 7, 8, 10],
  major: [0, 2, 4, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
}
const PROGS: Record<Mode, number[][]> = {
  minor: [[0, 5, 2, 6], [0, 3, 5, 4], [0, 5, 3, 4], [0, 6, 5, 6]],
  major: [[0, 4, 5, 3], [0, 5, 3, 4], [3, 0, 4, 5], [0, 3, 0, 4]],
  dorian: [[0, 3, 0, 3], [0, 6, 3, 0], [0, 3, 6, 3]],
}
const VOWELS = [
  [800, 1150, 2900], // ah
  [350, 600, 2400], // oo
  [400, 1700, 2600], // eh
  [450, 800, 2830], // oh
]

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

function rng(seedStr: string) {
  let h = 1779033703 ^ seedStr.length
  for (let i = 0; i < seedStr.length; i++) {
    h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  let s = h >>> 0
  return () => {
    s += 0x6d2b79f5
    let x = s
    x = Math.imul(x ^ (x >>> 15), x | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

class Song {
  bus: GainNode
  private step = 0
  private nextTime = 0
  private timer: number | undefined
  private prog: number[]
  private scale: number[]
  private arpPattern: boolean[]
  private arpOrder: number[]
  private bassPattern: boolean[]
  private rand: () => number
  private stepDur: number
  private acc = 0
  private runStart = 0
  playing = false
  private stopped = false
  private e: Engine
  constructor(e: Engine, public track: Track, offset = 0) {
    this.e = e
    const ctx = e.ctx!
    this.rand = rng(track.id)
    const r = this.rand
    this.scale = SCALES[track.mode]
    const progs = PROGS[track.mode]
    this.prog = progs[Math.floor(r() * progs.length)]
    this.stepDur = 60 / track.bpm / 4
    this.arpPattern = Array.from({ length: 16 }, (_, i) => (i % 4 === 0 ? r() < 0.5 + track.density * 0.5 : r() < track.density * 0.55))
    this.arpOrder = Array.from({ length: 16 }, () => Math.floor(r() * 4))
    this.bassPattern = Array.from({ length: 16 }, (_, i) => i === 0 || (i === 8 && r() < 0.8) || (i === 10 && r() < 0.3) || (i === 14 && r() < 0.2))
    this.bus = ctx.createGain()
    this.bus.gain.value = 0
    this.bus.connect(e.musicIn)
    this.acc = offset
    // start mid-song feel: advance step counter to the offset
    this.step = Math.floor(offset / this.stepDur)
  }

  get position() {
    const ctx = this.e.ctx!
    return this.acc + (this.playing ? ctx.currentTime - this.runStart : 0)
  }
  seek(p: number) {
    const ctx = this.e.ctx!
    this.acc = p
    if (this.playing) this.runStart = ctx.currentTime
  }

  play(fade = 0.9) {
    if (this.stopped || this.playing) return
    const ctx = this.e.ctx!
    this.playing = true
    this.runStart = ctx.currentTime
    this.nextTime = ctx.currentTime + 0.06
    const g = this.bus.gain
    g.cancelScheduledValues(ctx.currentTime)
    g.setValueAtTime(g.value, ctx.currentTime)
    g.linearRampToValueAtTime(1, ctx.currentTime + fade)
    // kick off the pad immediately even if mid-bar
    this.chordAt(this.nextTime, true)
    this.timer = window.setInterval(() => this.tick(), 25)
  }
  pause(fade = 0.25) {
    if (!this.playing) return
    const ctx = this.e.ctx!
    this.acc = this.position
    this.playing = false
    window.clearInterval(this.timer)
    const g = this.bus.gain
    g.cancelScheduledValues(ctx.currentTime)
    g.setValueAtTime(g.value, ctx.currentTime)
    g.linearRampToValueAtTime(0, ctx.currentTime + fade)
  }
  stop(fade = 1.2) {
    this.pause(fade)
    this.stopped = true
    window.setTimeout(() => this.bus.disconnect(), (fade + 3.5) * 1000)
  }

  private tick() {
    const ctx = this.e.ctx!
    while (this.nextTime < ctx.currentTime + 0.15) {
      this.scheduleStep(this.step, this.nextTime)
      this.step++
      this.nextTime += this.stepDur
    }
  }

  private chordNotes(bar: number) {
    const deg = this.prog[bar % this.prog.length]
    const root = this.track.root
    const notes: number[] = []
    for (const k of [0, 2, 4, 6]) {
      const d = deg + k
      const oct = Math.floor(d / 7)
      notes.push(root + this.scale[d % 7] + oct * 12)
    }
    return notes
  }

  private chordAt(time: number, partial = false) {
    const bar = Math.floor(this.step / 16)
    const notes = this.chordNotes(bar)
    const stepsLeft = partial ? 16 - (this.step % 16) : 16
    const dur = stepsLeft * this.stepDur
    const tr = this.track
    for (const [i, n] of notes.entries()) {
      if (i === 3 && tr.mode === 'major' && this.rand() < 0.5) continue
      this.e.pad(this.bus, mtof(n), time, dur, 0.028, 350 + tr.bright * 2000)
    }
  }

  private scheduleStep(step: number, time: number) {
    const tr = this.track
    const s = step % 16
    const bar = Math.floor(step / 16)
    const notes = this.chordNotes(bar)
    if (s === 0) this.chordAt(time)
    // bass
    if (this.bassPattern[s]) {
      const n = (s === 0 ? notes[0] : this.rand() < 0.6 ? notes[0] : notes[2]) - 12
      this.e.bass(this.bus, mtof(n), time, this.stepDur * (s === 0 ? 6 : 3))
    }
    // keys / arp
    if (this.arpPattern[s]) {
      const idx = this.arpOrder[(s + bar) % 16]
      const n = notes[idx % 3] + 12 + (idx === 3 ? 12 : 0)
      this.e.keys(this.bus, mtof(n), time, 0.045 + 0.02 * (1 - tr.density), 900 + tr.bright * 3600)
    }
    // voice — slow phrases, rests every 4th bar
    if (tr.voice > 0.05 && bar % 4 !== 3 && (s === 0 || s === 6 || s === 10)) {
      if (this.rand() < 0.85) {
        const sc = this.scale
        const deg = Math.floor(this.rand() * 5)
        const n = tr.root + 12 + sc[deg % 7]
        const len = (s === 10 ? 6 : s === 0 ? 6 : 4) * this.stepDur
        this.e.voice(this.bus, mtof(n), time, len, 0.05 * tr.voice, VOWELS[Math.floor(this.rand() * VOWELS.length)])
      }
    }
    // drums
    if (tr.beat > 0.05) {
      if (s === 0 || (s === 8 && tr.beat > 0.45) || (s === 10 && tr.beat > 0.6 && bar % 2 === 1)) this.e.kick(this.bus, time, 0.55 * tr.beat)
      if (s === 4 || s === 12) this.e.snare(this.bus, time, 0.16 * tr.beat)
      if (s % 2 === 0) this.e.hat(this.bus, time, (s % 4 === 2 ? 0.05 : 0.025) * tr.beat)
    }
  }
}

// Plays a real audio file through the same bus graph (duck, analyser, rain, reverb sends stay live).
class RealSong {
  bus: GainNode
  el: HTMLAudioElement
  playing = false
  private stopped = false
  private e: Engine
  constructor(e: Engine, public track: Track, offset = 0) {
    this.e = e
    const ctx = e.ctx!
    this.bus = ctx.createGain()
    this.bus.gain.value = 0
    this.bus.connect(e.musicIn)
    this.el = new Audio(track.file!)
    this.el.preload = 'auto'
    if (offset > 0) this.el.currentTime = offset
    const src = ctx.createMediaElementSource(this.el)
    const trim = ctx.createGain()
    trim.gain.value = track.gain ?? 1
    src.connect(trim)
    trim.connect(this.bus)
  }
  get position() {
    return this.el.currentTime
  }
  get ended() {
    return this.el.ended
  }
  seek(p: number) {
    try {
      this.el.currentTime = p
    } catch {}
  }
  play(fade = 0.9) {
    if (this.stopped || this.playing) return
    const ctx = this.e.ctx!
    this.playing = true
    this.el.play().catch(() => {})
    const g = this.bus.gain
    g.cancelScheduledValues(ctx.currentTime)
    g.setValueAtTime(g.value, ctx.currentTime)
    g.linearRampToValueAtTime(1, ctx.currentTime + fade)
  }
  pause(fade = 0.25) {
    if (!this.playing) return
    const ctx = this.e.ctx!
    this.playing = false
    const g = this.bus.gain
    g.cancelScheduledValues(ctx.currentTime)
    g.setValueAtTime(g.value, ctx.currentTime)
    g.linearRampToValueAtTime(0, ctx.currentTime + fade)
    window.setTimeout(() => {
      if (!this.playing && !this.stopped) this.el.pause()
    }, fade * 1000 + 40)
  }
  stop(fade = 1.2) {
    this.pause(fade)
    this.stopped = true
    window.setTimeout(() => {
      this.el.pause()
      this.el.removeAttribute('src')
      this.el.load()
      this.bus.disconnect()
    }, (fade + 0.4) * 1000)
  }
}

export class Engine {
  ctx?: AudioContext
  master!: GainNode
  musicIn!: GainNode
  duckGain!: GainNode
  reverb!: ConvolverNode
  reverbSend!: GainNode
  delay!: DelayNode
  delaySend!: GainNode
  analyser!: AnalyserNode
  rainBus!: GainNode
  private noiseBuf!: AudioBuffer
  private rainTimer: number | undefined
  private rainOn = false
  song?: Song | RealSong
  private buf = new Float32Array(1024)

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume()
      return this.ctx
    }
    const AC = window.AudioContext || (window as any).webkitAudioContext
    const ctx: AudioContext = new AC({ latencyHint: 'playback' })
    this.ctx = ctx
    this.master = ctx.createGain()
    this.master.gain.value = 0.9
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -18
    comp.ratio.value = 3
    comp.attack.value = 0.01
    comp.release.value = 0.25
    this.analyser = ctx.createAnalyser()
    this.analyser.fftSize = 1024
    this.analyser.smoothingTimeConstant = 0.8
    this.master.connect(comp)
    comp.connect(this.analyser)
    this.analyser.connect(ctx.destination)

    this.duckGain = ctx.createGain()
    this.duckGain.connect(this.master)
    this.musicIn = ctx.createGain()
    this.musicIn.connect(this.duckGain)

    // reverb
    this.reverb = ctx.createConvolver()
    this.reverb.buffer = this.impulse(3.2, 2.6)
    this.reverbSend = ctx.createGain()
    this.reverbSend.gain.value = 0.55
    this.reverbSend.connect(this.reverb)
    const rvOut = ctx.createGain()
    rvOut.gain.value = 0.9
    this.reverb.connect(rvOut)
    rvOut.connect(this.duckGain)
    // tape-ish delay
    this.delay = ctx.createDelay(2)
    this.delay.delayTime.value = 0.42
    const fb = ctx.createGain()
    fb.gain.value = 0.32
    const dlp = ctx.createBiquadFilter()
    dlp.type = 'lowpass'
    dlp.frequency.value = 2200
    this.delay.connect(dlp)
    dlp.connect(fb)
    fb.connect(this.delay)
    this.delaySend = ctx.createGain()
    this.delaySend.gain.value = 0.22
    this.delaySend.connect(this.delay)
    dlp.connect(this.reverbSend)
    dlp.connect(this.duckGain)

    // noise for drums & rain
    const len = ctx.sampleRate * 2
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = this.noiseBuf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1

    this.rainBus = ctx.createGain()
    this.rainBus.gain.value = 0
    this.rainBus.connect(this.master)
    this.startRainBed()
    return ctx
  }

  private impulse(seconds: number, decay: number) {
    const ctx = this.ctx!
    const rate = ctx.sampleRate
    const len = Math.floor(rate * seconds)
    const b = ctx.createBuffer(2, len, rate)
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay)
    }
    return b
  }

  // ---------- instruments ----------
  pad(dest: AudioNode, f: number, t: number, dur: number, gain: number, cutoff: number) {
    const ctx = this.ctx!
    const g = ctx.createGain()
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(cutoff * 0.6, t)
    lp.frequency.linearRampToValueAtTime(cutoff, t + dur * 0.5)
    lp.frequency.linearRampToValueAtTime(cutoff * 0.7, t + dur)
    lp.Q.value = 0.6
    const att = Math.min(1.4, dur * 0.35)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(gain, t + att)
    g.gain.setValueAtTime(gain, t + dur)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 1.8)
    for (const det of [-8, 7]) {
      const o = ctx.createOscillator()
      o.type = 'sawtooth'
      o.frequency.value = f
      o.detune.value = det
      o.connect(lp)
      o.start(t)
      o.stop(t + dur + 2)
    }
    lp.connect(g)
    g.connect(dest)
    const s = ctx.createGain()
    s.gain.value = 0.9
    g.connect(s)
    s.connect(this.reverbSend)
  }
  bass(dest: AudioNode, f: number, t: number, dur: number) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    o.type = 'sine'
    o.frequency.value = f
    const o2 = ctx.createOscillator()
    o2.type = 'triangle'
    o2.frequency.value = f
    const g2 = ctx.createGain()
    g2.gain.value = 0.25
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.22, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.06, t + dur * 0.8)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.2)
    o.connect(g)
    o2.connect(g2)
    g2.connect(g)
    g.connect(dest)
    o.start(t)
    o2.start(t)
    o.stop(t + dur + 0.3)
    o2.stop(t + dur + 0.3)
  }
  keys(dest: AudioNode, f: number, t: number, gain: number, cutoff: number) {
    const ctx = this.ctx!
    const g = ctx.createGain()
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(cutoff, t)
    lp.frequency.exponentialRampToValueAtTime(Math.max(300, cutoff * 0.25), t + 0.9)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(gain, t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6)
    const o = ctx.createOscillator()
    o.type = 'triangle'
    o.frequency.value = f
    const o2 = ctx.createOscillator()
    o2.type = 'sine'
    o2.frequency.value = f * 2
    const g2 = ctx.createGain()
    g2.gain.setValueAtTime(0.35, t)
    g2.gain.exponentialRampToValueAtTime(0.001, t + 0.4)
    o.connect(lp)
    o2.connect(g2)
    g2.connect(lp)
    lp.connect(g)
    g.connect(dest)
    g.connect(this.reverbSend)
    g.connect(this.delaySend)
    o.start(t)
    o2.start(t)
    o.stop(t + 1.7)
    o2.stop(t + 1.7)
  }
  voice(dest: AudioNode, f: number, t: number, dur: number, gain: number, formants: number[]) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    o.type = 'sawtooth'
    o.frequency.setValueAtTime(f * 0.985, t)
    o.frequency.linearRampToValueAtTime(f, t + 0.12)
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 5.2
    const lg = ctx.createGain()
    lg.gain.setValueAtTime(0, t)
    lg.gain.linearRampToValueAtTime(14, t + dur * 0.6)
    lfo.connect(lg)
    lg.connect(o.detune)
    const out = ctx.createGain()
    out.gain.setValueAtTime(0, t)
    out.gain.linearRampToValueAtTime(gain, t + 0.12)
    out.gain.setValueAtTime(gain, t + dur)
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.5)
    for (const [i, fr] of formants.entries()) {
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = fr
      bp.Q.value = 9
      const bg = ctx.createGain()
      bg.gain.value = [1, 0.6, 0.25][i]
      o.connect(bp)
      bp.connect(bg)
      bg.connect(out)
    }
    out.connect(dest)
    out.connect(this.reverbSend)
    o.start(t)
    lfo.start(t)
    o.stop(t + dur + 0.6)
    lfo.stop(t + dur + 0.6)
  }
  kick(dest: AudioNode, t: number, gain: number) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    o.frequency.setValueAtTime(120, t)
    o.frequency.exponentialRampToValueAtTime(42, t + 0.14)
    const g = ctx.createGain()
    g.gain.setValueAtTime(gain, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45)
    o.connect(g)
    g.connect(dest)
    o.start(t)
    o.stop(t + 0.5)
  }
  private noise(dest: AudioNode, t: number, dur: number, gain: number, type: BiquadFilterType, freq: number, q = 1, toReverb = false) {
    const ctx = this.ctx!
    const n = ctx.createBufferSource()
    n.buffer = this.noiseBuf
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = freq
    f.Q.value = q
    const g = ctx.createGain()
    g.gain.setValueAtTime(gain, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    n.connect(f)
    f.connect(g)
    g.connect(dest)
    if (toReverb) g.connect(this.reverbSend)
    n.start(t, Math.random() * 1.5)
    n.stop(t + dur + 0.05)
  }
  snare(dest: AudioNode, t: number, gain: number) {
    this.noise(dest, t, 0.22, gain, 'bandpass', 1800, 0.8, true)
  }
  hat(dest: AudioNode, t: number, gain: number) {
    this.noise(dest, t, 0.05, gain, 'highpass', 7000)
  }

  // ---------- rain ambience ----------
  private startRainBed() {
    const ctx = this.ctx!
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuf
    src.loop = true
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 500
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 5200
    const g = ctx.createGain()
    g.gain.value = 0.07
    src.connect(hp)
    hp.connect(lp)
    lp.connect(g)
    g.connect(this.rainBus)
    src.start()
    // low rumble of tyres on wet road
    const src2 = ctx.createBufferSource()
    src2.buffer = this.noiseBuf
    src2.loop = true
    src2.playbackRate.value = 0.5
    const lp2 = ctx.createBiquadFilter()
    lp2.type = 'lowpass'
    lp2.frequency.value = 180
    const g2 = ctx.createGain()
    g2.gain.value = 0.16
    src2.connect(lp2)
    lp2.connect(g2)
    g2.connect(this.rainBus)
    src2.start()
  }
  setRain(on: boolean) {
    this.rainOn = on
    if (!this.ctx) return
    const ctx = this.ctx
    const g = this.rainBus.gain
    g.cancelScheduledValues(ctx.currentTime)
    g.setValueAtTime(g.value, ctx.currentTime)
    g.linearRampToValueAtTime(on && this.song?.playing ? 0.55 : 0, ctx.currentTime + 1.5)
    window.clearInterval(this.rainTimer)
    if (on) {
      this.rainTimer = window.setInterval(() => {
        if (!this.song?.playing) return
        const t = ctx.currentTime + Math.random() * 0.2
        const n = 1 + Math.floor(Math.random() * 3)
        for (let i = 0; i < n; i++) {
          this.noise(this.rainBus, t + Math.random() * 0.2, 0.03, 0.05 + Math.random() * 0.05, 'bandpass', 2500 + Math.random() * 3500, 6)
        }
      }, 140)
    }
  }

  // ---------- transport ----------
  playTrack(track: Track, offset = 0, autoplay = true) {
    this.ensure()
    const prev = this.song
    if (prev) prev.stop(prev.playing ? 1.4 : 0.05)
    const s = track.file ? new RealSong(this, track, offset) : new Song(this, track, offset)
    this.song = s
    if (autoplay) s.play(prev?.playing ? 1.6 : 0.9)
    this.setRain(this.rainOn)
  }
  pause() {
    this.song?.pause()
    this.setRain(this.rainOn)
  }
  resume() {
    this.ensure()
    this.song?.play(0.4)
    this.setRain(this.rainOn)
  }
  get position() {
    return this.song ? this.song.position : 0
  }
  get songEnded() {
    return this.song instanceof RealSong ? this.song.ended : false
  }
  seek(p: number) {
    this.song?.seek(p)
  }
  duck(on: boolean) {
    if (!this.ctx) return
    const g = this.duckGain.gain
    const t = this.ctx.currentTime
    g.cancelScheduledValues(t)
    g.setValueAtTime(g.value, t)
    g.linearRampToValueAtTime(on ? 0.22 : 1, t + 0.35)
  }
  level() {
    if (!this.ctx || !this.analyser) return 0
    this.analyser.getFloatTimeDomainData(this.buf)
    let s = 0
    for (let i = 0; i < this.buf.length; i++) s += this.buf[i] * this.buf[i]
    return Math.min(1, Math.sqrt(s / this.buf.length) * 4)
  }
  bands(out: Uint8Array) {
    if (!this.ctx || !this.analyser) return out.fill(0)
    this.analyser.getByteFrequencyData(out as Uint8Array<ArrayBuffer>)
    return out
  }

  // ---------- UI earcons ----------
  earcon(kind: 'like' | 'listen' | 'done' | 'tune' | 'error') {
    const ctx = this.ensure()
    const t = ctx.currentTime + 0.01
    const seq: Record<string, [number, number][]> = {
      like: [[76, 0], [83, 0.07]],
      listen: [[72, 0], [79, 0.09]],
      done: [[79, 0], [72, 0.09]],
      tune: [[74, 0], [78, 0.06], [81, 0.12]],
      error: [[64, 0], [61, 0.12]],
    }
    for (const [m, dt] of seq[kind]) {
      const o = ctx.createOscillator()
      o.type = 'sine'
      o.frequency.value = mtof(m)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, t + dt)
      g.gain.linearRampToValueAtTime(0.09, t + dt + 0.008)
      g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.35)
      o.connect(g)
      g.connect(this.master)
      g.connect(this.reverbSend)
      o.start(t + dt)
      o.stop(t + dt + 0.4)
    }
  }
}

export const engine = new Engine()

// ---------- Voice feedback (CarPlay) ----------
// Scripted lines play as pre-rendered Kokoro clips (public/audio/voice/, see
// tools/voice/); anything unscripted falls back to the browser's speech synthesis.
const normText = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const CLIP_BY_TEXT = new Map(Object.entries(VOICE_LINES).map(([id, line]) => [normText(line), `audio/voice/${id}.mp3`]))
let voiceEl: HTMLAudioElement | null = null

export function speak(text: string, onEnd?: () => void) {
  stopSpeaking()
  const clip = CLIP_BY_TEXT.get(normText(text))
  if (clip) {
    const el = new Audio(clip)
    voiceEl = el
    engine.duck(true)
    el.onended = () => {
      if (voiceEl === el) {
        engine.duck(false)
        voiceEl = null
      }
      onEnd?.()
    }
    const fallback = () => {
      if (voiceEl === el) voiceEl = null
      speakSynth(text, onEnd)
    }
    el.onerror = fallback
    el.play().catch(fallback)
    return
  }
  speakSynth(text, onEnd)
}

function speakSynth(text: string, onEnd?: () => void) {
  const synth = window.speechSynthesis
  if (!synth) {
    engine.duck(false)
    onEnd?.()
    return
  }
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  const en = synth.getVoices().filter((v) => v.lang.startsWith('en'))
  // Warmest voices first; `find` order on the array won't honor preference, so rank explicitly.
  const ranked = ['Ava', 'Samantha', 'Allison', 'Serena', 'Karen', 'Google US English']
  const pref = ranked.map((n) => en.find((v) => v.name.includes(n))).find(Boolean) || en[0]
  if (pref) u.voice = pref
  u.rate = 0.94
  u.pitch = 0.96
  engine.duck(true)
  u.onend = () => {
    engine.duck(false)
    onEnd?.()
  }
  u.onerror = () => {
    engine.duck(false)
    onEnd?.()
  }
  synth.speak(u)
}
export function stopSpeaking() {
  window.speechSynthesis?.cancel()
  if (voiceEl) {
    voiceEl.onended = null
    voiceEl.onerror = null
    voiceEl.pause()
    voiceEl = null
  }
  engine.duck(false)
}
