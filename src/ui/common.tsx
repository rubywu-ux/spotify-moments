import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { motion, AnimatePresence, useDragControls, type PanInfo } from 'framer-motion'
import { engine } from '../audio/engine'
import { TRACKS, type Track } from '../data'
import { storyNow, useStore, type Surface } from '../state/store'
import { Icon } from './Icon'

export const spring = { type: 'spring', stiffness: 420, damping: 38, mass: 0.9 } as const
export const softSpring = { type: 'spring', stiffness: 260, damping: 30 } as const
export const ease = [0.22, 1, 0.36, 1] as const
// Spotify / iOS push-and-sheet curve: fast start, long settle, no overshoot.
export const pushEase = [0.32, 0.72, 0, 1] as const
export const sheetT = { duration: 0.42, ease: pushEase } as const

// ---------- hooks ----------
export function useFrame(cb: (t: number) => void, active = true) {
  const ref = useRef(cb)
  ref.current = cb
  useEffect(() => {
    if (!active) return
    let id = 0
    const loop = (t: number) => {
      ref.current(t)
      id = requestAnimationFrame(loop)
    }
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [active])
}

export function usePosition() {
  const [pos, setPos] = useState(0)
  const last = useRef(0)
  useFrame(() => {
    const p = engine.position
    if (Math.abs(p - last.current) > 0.12 || (p < last.current)) {
      last.current = p
      setPos(p)
    }
  })
  return pos
}

export function useStoryClock(ampm = false) {
  const [t, setT] = useState(() => storyNow())
  useEffect(() => {
    const id = setInterval(() => setT(storyNow()), 1000)
    return () => clearInterval(id)
  }, [])
  let h = t.getHours() % 12
  if (h === 0) h = 12
  const m = String(t.getMinutes()).padStart(2, '0')
  return ampm ? `${h}:${m} ${t.getHours() >= 12 ? 'pm' : 'am'}` : `${h}:${m}`
}

// ---------- artwork ----------
export function artBg(tr: Pick<Track, 'art' | 'id'> | { art: [string, string, string]; id: string }) {
  const [a, b, c] = tr.art
  let h = 0
  for (const ch of tr.id) h = (h * 31 + ch.charCodeAt(0)) % 997
  const x1 = 20 + (h % 60)
  const y1 = 15 + ((h * 7) % 55)
  const x2 = 100 - x1
  const v = h % 5
  if (v === 3)
    return `radial-gradient(circle at 50% ${52 + (h % 14)}%, ${c} 0 17%, transparent 17.6%), linear-gradient(180deg, ${a} 0 ${58 + (h % 10)}%, ${b} ${58 + (h % 10)}% 100%)`
  if (v === 4)
    return `repeating-linear-gradient(${(h * 13) % 180}deg, ${b}cc 0 6px, transparent 6px 18px), radial-gradient(circle at ${x1}% ${y1}%, ${c}, ${a} 70%)`
  if (v === 0)
    return `radial-gradient(circle at ${x1}% ${y1}%, ${c} 0%, ${b} 22%, transparent 60%), radial-gradient(circle at ${x2}% 85%, ${b}aa 0%, transparent 55%), linear-gradient(160deg, ${a}, #000)`
  if (v === 1)
    return `radial-gradient(120% 70% at 50% 110%, ${b} 0%, ${a} 55%), linear-gradient(0deg, transparent 48%, ${c}55 49%, ${c}55 51%, transparent 52%), linear-gradient(180deg, ${a}, ${a})`
  return `conic-gradient(from ${h % 360}deg at ${x1}% ${y1}%, ${a}, ${b}, ${c}, ${b}, ${a})`
}

export function Art({ id, size, radius = 4, style, children, playing }: { id: string; size: number | string; radius?: number; style?: CSSProperties; children?: ReactNode; playing?: boolean }) {
  const tr = TRACKS[id]
  return (
    <div
      className="art"
      style={{ width: size, height: size, borderRadius: radius, background: tr ? artBg(tr) : '#333', ...style }}
    >
      <div className="art-grain" />
      {playing && (
        <div className="art-playing">
          <EqBars size={14} />
        </div>
      )}
      {children}
    </div>
  )
}

// ---------- live equalizer ----------
export function EqBars({ size = 12, color = '#1ED760', live = true }: { size?: number; color?: string; live?: boolean }) {
  const refs = [useRef<HTMLSpanElement>(null), useRef<HTMLSpanElement>(null), useRef<HTMLSpanElement>(null), useRef<HTMLSpanElement>(null)]
  const playing = useStore((s) => s.player.playing)
  const bins = useRef(new Uint8Array(512))
  useFrame((t) => {
    engine.bands(bins.current)
    const pick = [3, 8, 18, 40]
    refs.forEach((r, i) => {
      if (!r.current) return
      const v = playing ? Math.max(0.18, bins.current[pick[i]] / 255) : 0.2
      const wob = playing ? 0.15 * Math.sin(t / (140 + i * 37) + i) : 0
      r.current.style.transform = `scaleY(${Math.min(1, v + wob)})`
    })
  }, live)
  return (
    <span className="eq" style={{ height: size, gap: size / 7 }}>
      {refs.map((r, i) => (
        <span key={i} ref={r} style={{ width: size / 6, background: color }} />
      ))}
    </span>
  )
}

// ---------- animated rain on glass (canvas overlay for photos) ----------
export function RainGlass({ intensity = 1, style }: { intensity?: number; style?: CSSProperties }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!
    const ctx = c.getContext('2d')!
    let w = 0, h = 0
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const resize = () => {
      w = c.clientWidth
      h = c.clientHeight
      c.width = w * dpr
      c.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(c)
    type Drop = { x: number; y: number; r: number; v: number; trail: number }
    const drops: Drop[] = []
    const streaks = Array.from({ length: Math.floor(40 * intensity) }, () => ({ x: Math.random(), y: Math.random(), l: 8 + Math.random() * 18, v: 0.6 + Math.random() * 0.8 }))
    let id = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(50, now - last) / 16.67
      last = now
      ctx.clearRect(0, 0, w, h)
      // falling streaks (rain outside)
      ctx.strokeStyle = 'rgba(255,255,255,0.10)'
      ctx.lineWidth = 1
      for (const s of streaks) {
        s.y += (s.v * dt * 6) / h
        if (s.y > 1.1) {
          s.y = -0.1
          s.x = Math.random()
        }
        ctx.beginPath()
        ctx.moveTo(s.x * w, s.y * h)
        ctx.lineTo(s.x * w - 2, s.y * h + s.l)
        ctx.stroke()
      }
      // droplets on glass
      if (drops.length < 26 * intensity && Math.random() < 0.18 * intensity) drops.push({ x: Math.random() * w, y: Math.random() * h * 0.8, r: 1 + Math.random() * 2.6, v: 0, trail: 0 })
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i]
        if (d.r > 2.2 && Math.random() < 0.01) d.v = 0.6 + Math.random() * 1.4
        d.y += d.v * dt
        if (d.v > 0) d.trail = Math.min(40, d.trail + d.v * dt)
        if (d.y > h + 10) drops.splice(i, 1)
        if (d.trail > 0) {
          const g = ctx.createLinearGradient(d.x, d.y - d.trail, d.x, d.y)
          g.addColorStop(0, 'rgba(255,255,255,0)')
          g.addColorStop(1, 'rgba(255,255,255,0.14)')
          ctx.strokeStyle = g
          ctx.lineWidth = d.r * 0.8
          ctx.beginPath()
          ctx.moveTo(d.x, d.y - d.trail)
          ctx.lineTo(d.x, d.y)
          ctx.stroke()
        }
        const rg = ctx.createRadialGradient(d.x - d.r * 0.3, d.y - d.r * 0.3, 0, d.x, d.y, d.r)
        rg.addColorStop(0, 'rgba(255,255,255,0.55)')
        rg.addColorStop(0.6, 'rgba(255,255,255,0.12)')
        rg.addColorStop(1, 'rgba(255,255,255,0.02)')
        ctx.fillStyle = rg
        ctx.beginPath()
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
        ctx.fill()
      }
      id = requestAnimationFrame(loop)
    }
    id = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(id)
      ro.disconnect()
    }
  }, [intensity])
  return <canvas ref={ref} className="rain-canvas" style={style} />
}

// ---------- Toast ----------
export function ToastHost({ surface, bottom, onView }: { surface: Surface; bottom: number; onView?: (kind: string, payload: any) => void }) {
  const toast = useStore((s) => s.toasts[surface])
  const dismiss = useStore((s) => s.dismissToast)
  const undoTune = useStore((s) => s.undoTune)
  const toggleLike = useStore((s) => s.toggleLike)
  const car = surface === 'car'
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          className={car ? 'toast toast-car' : 'toast'}
          style={car ? { top: 10 } : { bottom }}
          initial={{ opacity: 0, y: car ? -24 : 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: car ? -16 : 16, scale: 0.98, transition: { duration: 0.18 } }}
          transition={spring}
          drag={car ? false : 'y'}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={0.4}
          onDragEnd={(_, i: PanInfo) => {
            if (i.offset.y > 30) dismiss(surface)
          }}
        >
          <motion.span initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ ...spring, delay: 0.08 }} className="toast-ic">
            <Icon name="check" size={car ? 20 : 15} color="#000" />
          </motion.span>
          <div className="toast-txt">
            <div className="toast-title">{toast.title}</div>
            {toast.sub && <div className="toast-sub">{toast.sub}</div>}
          </div>
          {toast.action && (
            <button
              className="toast-act"
              data-hint={toast.action.kind === 'view-liked' ? 'toast-view' : toast.action.kind === 'undo-like' ? 'car-undo' : undefined}
              onClick={() => {
                if (toast.action!.kind === 'undo-tune') undoTune(surface)
                else if (toast.action!.kind === 'undo-like') {
                  toggleLike(toast.payload, surface)
                  dismiss(surface)
                } else {
                  onView?.(toast.action!.kind, toast.payload)
                  dismiss(surface)
                }
              }}
            >
              {toast.action.label}
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ---------- bottom sheet ----------
export function Sheet({ open, onClose, children, height, className = '' }: { open: boolean; onClose: () => void; children: ReactNode; height?: number | string; className?: string }) {
  const controls = useDragControls()
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="dim" data-hint="dim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} />
          <motion.div
            className={'sheet ' + className}
            style={{ height }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%', transition: { duration: 0.26, ease: [0.4, 0, 1, 1] } }}
            transition={sheetT}
            drag="y"
            dragListener={false}
            dragControls={controls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.9 }}
            onDragEnd={(_, i) => {
              if (i.offset.y > 90 || i.velocity.y > 600) onClose()
            }}
          >
            <div className="sheet-grab" onPointerDown={(e) => controls.start(e)}>
              <span />
            </div>
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

// ---------- sentence with understood underlines ----------
export function Understood({ text, phrases, song, onTap, highlight }: { text: string; phrases: string[]; song?: string; onTap?: (p: string) => void; highlight?: string }) {
  // build segments
  const songTitle = song ? TRACKS[song]?.title : undefined
  const marks: { start: number; end: number; kind: 'u' | 'song'; p: string }[] = []
  const lower = text.toLowerCase()
  const all = [...phrases].sort((a, b) => b.length - a.length)
  for (const p of all) {
    let idx = lower.indexOf(p.toLowerCase())
    while (idx >= 0) {
      const end = idx + p.length
      if (!marks.some((m) => idx < m.end && end > m.start)) marks.push({ start: idx, end, kind: 'u', p })
      idx = lower.indexOf(p.toLowerCase(), end)
    }
  }
  if (songTitle) {
    const i = lower.lastIndexOf(songTitle.toLowerCase())
    if (i >= 0) {
      for (let k = marks.length - 1; k >= 0; k--) if (i < marks[k].end && i + songTitle.length > marks[k].start) marks.splice(k, 1)
      marks.push({ start: i, end: i + songTitle.length, kind: 'song', p: songTitle })
    }
  }
  marks.sort((a, b) => a.start - b.start)
  const out: ReactNode[] = []
  let cur = 0
  marks.forEach((m, k) => {
    if (m.start > cur) out.push(text.slice(cur, m.start))
    const word = text.slice(m.start, m.end)
    out.push(
      <span
        key={k}
        className={(m.kind === 'song' ? 'u-song' : 'u') + (onTap ? ' u-tap' : '') + (highlight && m.p.toLowerCase() === highlight ? ' u-hi' : '')}
        style={{ animationDelay: `${k * 70}ms` }}
        data-hint={m.p.toLowerCase() === 'moody' ? 'moody' : undefined}
        onClick={onTap ? (e) => { e.stopPropagation(); onTap(m.p) } : undefined}
      >
        {word}
      </span>,
    )
    cur = m.end
  })
  if (cur < text.length) out.push(text.slice(cur))
  return <>{out}</>
}

export function Press({ children, className = '', onClick, style, hint, disabled, title }: { children: ReactNode; className?: string; onClick?: (e: React.MouseEvent) => void; style?: CSSProperties; hint?: string; disabled?: boolean; title?: string }) {
  return (
    <motion.button
      className={className}
      style={style as any}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 600, damping: 30 }}
      onClick={disabled ? undefined : onClick}
      data-hint={hint}
      disabled={disabled}
      aria-label={title}
      title={title}
    >
      {children}
    </motion.button>
  )
}
