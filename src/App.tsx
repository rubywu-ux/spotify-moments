import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore } from './state/store'
import { Phone } from './phone/Phone'
import { CarPlay } from './carplay/CarPlay'
import { useGuide, HintPill } from './Guide'
import { Icon } from './ui/Icon'
import { engine, stopSpeaking } from './audio/engine'

const PHONE_W = 402 + 24
const PHONE_H = 874 + 24
const CAR_W = 800 + 56
const CAR_H = 480 + 56
const GAP = 64
const HINT_H = 64

function useViewport() {
  const [v, setV] = useState({ w: window.innerWidth, h: window.innerHeight })
  useEffect(() => {
    const on = () => setV({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return v
}

function PhoneDevice({ scale }: { scale: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const hint = useGuide('phone', ref)
  return (
    <div className="device-col" style={{ width: PHONE_W * scale }}>
      <div className="device-label"><Icon name="phone" size={13} color="#888" /> iPhone · Spotify</div>
      <div style={{ width: PHONE_W * scale, height: PHONE_H * scale }}>
        <div className="iphone" style={{ transform: `scale(${scale})` }}>
          <div className="iphone-screen" ref={ref}>
            <Phone />
            <div className="island" />
          </div>
        </div>
      </div>
      <HintPill hint={hint} width={Math.max(300, PHONE_W * scale)} />
    </div>
  )
}

function CarDevice({ scale }: { scale: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const hint = useGuide('car', ref)
  return (
    <div className="device-col" style={{ width: CAR_W * scale }}>
      <div className="device-label"><Icon name="car" size={14} color="#888" /> CarPlay · driving home in the rain</div>
      <div style={{ width: CAR_W * scale, height: CAR_H * scale }}>
        <div className="dash" style={{ transform: `scale(${scale})` }}>
          <div className="dash-screen" ref={ref}>
            <CarPlay />
          </div>
        </div>
      </div>
      <HintPill hint={hint} width={Math.max(300, CAR_W * scale)} />
    </div>
  )
}

const INTRO_POLAS = [
  { img: 'img/notebook.jpg', cap: 'Lock in Buddies', date: 'Sep 20', rot: -7, x: 0, y: 0 },
  { img: 'img/cat-window.jpg', cap: 'Sunday Reset', date: 'Sep 14', rot: 5, x: 118, y: 212 },
  { img: 'img/rain.jpg', cap: 'Rainy night drive', date: 'tonight', rot: -3, x: 10, y: 424 },
]

function Intro({ onStart }: { onStart: () => void }) {
  return (
    <motion.div className="intro" initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.5 } }}>
      <div className="intro-bg">
        <img src="img/rain.jpg" alt="" />
      </div>
      <div className="intro-grain" />
      <div className="intro-wrap">
        <motion.div className="intro-card" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
          <div className="intro-badge"><Icon name="sparkle" size={14} color="#000" /> New on Spotify</div>
          <h1>Moments</h1>
          <p className="intro-lede">A playlist that remembers where you were.</p>
          <div className="intro-stamp">Dec 3 · 11:42 pm · raining · driving home</div>
          <ol className="intro-steps">
            <li><b>Say it</b><span>One sentence about right now. Add a song or a photo if you like.</span></li>
            <li><b>Hear it</b><span>The music answers. Tune it while it plays.</span></li>
            <li><b>Keep it</b><span>Months later, the songs still remember the night.</span></li>
          </ol>
          <motion.button className="btn-green big intro-go" onClick={onStart} whileTap={{ scale: 0.97 }} whileHover={{ scale: 1.02 }}>
            <Icon name="play" size={18} color="#000" /> Start the prototype
          </motion.button>
          <p className="intro-fine">Sound on — the music plays live in your browser. The mic is optional.</p>
        </motion.div>
        <div className="intro-polas" aria-hidden>
          {INTRO_POLAS.map((p, i) => (
            <motion.figure
              key={p.cap}
              className="pola"
              style={{ left: p.x, top: p.y, zIndex: i }}
              initial={{ opacity: 0, y: -28, rotate: p.rot * 2.2 }}
              animate={{ opacity: 1, y: 0, rotate: p.rot }}
              transition={{ delay: 0.45 + i * 0.22, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="pola-tape" />
              <img src={p.img} alt="" />
              <figcaption>
                {p.cap} <em>{p.date}</em>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

export default function App() {
  const device = useStore((s) => s.device)
  const guide = useStore((s) => s.guide)
  const carVoice = useStore((s) => s.carVoice)
  const set = useStore((s) => s.set)
  const reset = useStore((s) => s.reset)
  const vp = useViewport()
  const [intro, setIntro] = useState(true)
  const mobile = vp.w < 700 || (vp.h < 500 && vp.w < 1000)
  const landscape = vp.w > vp.h

  useLayoutEffect(() => {
    document.body.classList.toggle('is-mobile', mobile)
  }, [mobile])

  const start = () => {
    engine.ensure()
    setIntro(false)
  }

  if (mobile) {
    // On a real phone: full-bleed. Rotate to landscape for CarPlay.
    // CarPlay keeps its 480pt height and stretches to the display's width (like wide-screen CarPlay)
    const carScale = vp.h / 480
    const carW = Math.max(800, vp.w / carScale)
    return (
      <>
        {landscape ? (
          <div className="mobile-car" style={{ width: vp.w, height: vp.h }}>
            <div style={{ transform: `scale(${Math.min(carScale, vp.w / 800)})`, transformOrigin: 'top left', width: carW, height: 480 }} className="dash-screen bare">
              <CarPlay />
            </div>
          </div>
        ) : (
          <div className="mobile-phone">
            <Phone />
          </div>
        )}
        <AnimatePresence>{intro && <Intro onStart={start} />}</AnimatePresence>
      </>
    )
  }

  const headerH = 64
  const availH = vp.h - headerH - 24 - HINT_H - 28
  const availW = vp.w - 64
  let ps = 1
  let cs = 1
  if (device === 'phone') ps = Math.min(1, availH / PHONE_H, availW / PHONE_W)
  else if (device === 'car') cs = Math.min(1.35, availH / CAR_H, availW / CAR_W)
  else {
    // both: phone at full height, car scaled to the same physical feel
    const s = Math.min(availH / PHONE_H, (availW - GAP) / (PHONE_W + CAR_W))
    ps = Math.min(1, s)
    cs = Math.min(1.2, ps * 1.12, (availW - GAP - PHONE_W * ps) / CAR_W)
  }

  return (
    <div className="shell">
      <header className="shell-head">
        <div className="brand">
          <span className="brand-mark"><Icon name="sparkle" size={14} color="#000" /></span>
          <b>Moments</b>
          <span className="brand-sub">Spotify concept · prototype v1.0</span>
        </div>
        <div className="seg">
          {(['phone', 'both', 'car'] as const).map((k) => (
            <button key={k} className={device === k ? 'on' : ''} onClick={() => set({ device: k })}>
              {device === k && <motion.span layoutId="seg-bg" className="seg-bg" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
              <span>{k === 'phone' ? 'Phone' : k === 'car' ? 'CarPlay' : 'Phone + CarPlay'}</span>
            </button>
          ))}
        </div>
        <div className="shell-actions">
          <button className={'toggle' + (guide ? ' on' : '')} onClick={() => set({ guide: !guide })}>
            <span className="tg"><span /></span> Guide
          </button>
          <button className={'toggle' + (carVoice ? ' on' : '')} onClick={() => { if (carVoice) stopSpeaking(); set({ carVoice: !carVoice }) }} title="Spoken feedback in CarPlay">
            <span className="tg"><span /></span> Car voice
          </button>
          <button className="ghost-btn" onClick={() => { stopSpeaking(); reset() }} title="Restart the story">
            <Icon name="restart" size={16} /> Restart
          </button>
        </div>
      </header>
      <main className="stage" style={{ gap: GAP }}>
        <AnimatePresence mode="popLayout" initial={false}>
          {device !== 'car' && (
            <motion.div key="phone" layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.35 }}>
              <PhoneDevice scale={ps} />
            </motion.div>
          )}
          {device !== 'phone' && (
            <motion.div key="car" layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.35 }}>
              <CarDevice scale={cs} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      <AnimatePresence>{intro && <Intro onStart={start} />}</AnimatePresence>
    </div>
  )
}
