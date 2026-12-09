// Microphone level metering + speech recognition with graceful fallbacks.
// If the browser has no mic permission or no SpeechRecognition, callers fall back
// to a scripted transcript so the prototype always works in a demo.

export class MicMeter {
  private ctx?: AudioContext
  private stream?: MediaStream
  private an?: AnalyserNode
  private buf = new Float32Array(1024)
  ok = false

  async start() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      const AC = window.AudioContext || (window as any).webkitAudioContext
      this.ctx = new AC()
      const src = this.ctx.createMediaStreamSource(this.stream)
      this.an = this.ctx.createAnalyser()
      this.an.fftSize = 1024
      src.connect(this.an)
      this.ok = true
    } catch {
      this.ok = false
    }
    return this.ok
  }
  level() {
    if (!this.an) return 0
    this.an.getFloatTimeDomainData(this.buf)
    let s = 0
    for (let i = 0; i < this.buf.length; i++) s += this.buf[i] * this.buf[i]
    return Math.min(1, Math.sqrt(s / this.buf.length) * 9)
  }
  stop() {
    this.stream?.getTracks().forEach((t) => t.stop())
    this.ctx?.close()
    this.ctx = undefined
    this.an = undefined
    this.ok = false
  }
}

type SR = any
export const hasSpeech = () => typeof window !== 'undefined' && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)

export function listen(opts: { onText: (t: string, final: boolean) => void; onEnd: (finalText: string) => void }) {
  const C = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
  if (!C) {
    opts.onEnd('')
    return { stop() {} }
  }
  const rec: SR = new C()
  rec.lang = 'en-US'
  rec.interimResults = true
  rec.continuous = true
  let finalText = ''
  let interim = ''
  rec.onresult = (e: any) => {
    interim = ''
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i]
      if (r.isFinal) finalText += r[0].transcript
      else interim += r[0].transcript
    }
    opts.onText((finalText + interim).trim(), false)
  }
  let ended = false
  const end = () => {
    if (ended) return
    ended = true
    opts.onEnd((finalText + interim).trim())
  }
  rec.onerror = end
  rec.onend = end
  try {
    rec.start()
  } catch {
    end()
  }
  return {
    stop() {
      try {
        rec.stop()
      } catch {
        end()
      }
    },
  }
}

// Types a string out character by character, like live transcription.
export function typeOut(text: string, onText: (t: string) => void, cps = 38) {
  let i = 0
  let cancelled = false
  const tick = () => {
    if (cancelled) return
    i = Math.min(text.length, i + 1 + (Math.random() < 0.3 ? 1 : 0))
    onText(text.slice(0, i))
    if (i < text.length) setTimeout(tick, 1000 / cps + (text[i - 1] === ' ' ? 25 : 0) + (/[.,]/.test(text[i - 1]) ? 160 : 0))
  }
  setTimeout(tick, 120)
  return () => {
    cancelled = true
  }
}
