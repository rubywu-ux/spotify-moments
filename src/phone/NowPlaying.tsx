import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore, currentTrack } from '../state/store'
import { fmt } from '../data'
import { Art, Press, sheetT, useFrame, usePosition } from '../ui/common'
import { Icon } from '../ui/Icon'
import { engine } from '../audio/engine'
import { LikeButton, shortQuote } from './MomentPage'

export function Scrubber({ dur, big = false }: { dur: number; big?: boolean }) {
  const pos = usePosition()
  const [drag, setDrag] = useState<number | null>(null)
  const bar = useRef<HTMLDivElement>(null)
  const v = drag ?? Math.min(pos, dur)
  const at = (clientX: number) => {
    const r = bar.current!.getBoundingClientRect()
    return Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * dur
  }
  return (
    <div className={'scrub' + (big ? ' big' : '') + (drag != null ? ' dragging' : '')}>
      <div
        className="scrub-bar"
        ref={bar}
        onPointerDown={(e) => {
          ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
          setDrag(at(e.clientX))
        }}
        onPointerMove={(e) => drag != null && setDrag(at(e.clientX))}
        onPointerUp={(e) => {
          if (drag != null) engine.seek(at(e.clientX))
          setDrag(null)
        }}
      >
        <div className="scrub-fill" style={{ width: `${(v / dur) * 100}%` }}>
          <span className="scrub-knob" />
        </div>
      </div>
      <div className="scrub-times">
        <span>{fmt(v)}</span>
        <span>-{fmt(dur - v)}</span>
      </div>
    </div>
  )
}

export function NowPlaying({ onClose }: { onClose: () => void }) {
  const player = useStore((s) => s.player)
  const moment = useStore((s) => (s.player.momentId ? s.moments[s.player.momentId] : undefined))
  const toggle = useStore((s) => s.toggle)
  const next = useStore((s) => s.next)
  const prev = useStore((s) => s.prev)
  const push = useStore((s) => s.phonePush)
  const tr = currentTrack(player)
  const artRef = useRef<HTMLDivElement>(null)
  useFrame(() => {
    if (!artRef.current) return
    const l = player.playing ? engine.level() : 0
    artRef.current.style.transform = `scale(${player.playing ? 1 + l * 0.035 : 0.86})`
  })
  if (!tr) return null
  const q = player.queue[player.index]

  return (
    <motion.div
      className="nowplaying"
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={sheetT}
      drag="y"
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.7 }}
      onDragEnd={(_, i) => {
        if (i.offset.y > 120 || i.velocity.y > 700) onClose()
      }}
    >
      <motion.div className="np-bg" animate={{ background: `linear-gradient(180deg, ${tr.art[1]} 0%, ${tr.art[0]} 55%, #121212 100%)` }} transition={{ duration: 0.8 }} />
      <div className="np-top">
        <Press className="icon-btn" onClick={onClose} title="Close"><Icon name="chevron" size={22} style={{ transform: 'rotate(90deg)' }} /></Press>
        <div className="np-from">
          <span>{moment ? 'PLAYING FROM YOUR MOMENT' : 'PLAYING FROM'}</span>
          <b>{player.contextTitle || 'Spotify'}</b>
        </div>
        <button className="icon-btn"><Icon name="more" size={22} /></button>
      </div>
      <div className="np-art-wrap">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={tr.id} initial={{ opacity: 0, x: 60, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: -60, scale: 0.9 }} transition={{ duration: 0.34, ease: [0.32, 0.72, 0, 1] }}>
            <div ref={artRef} className="np-art-scale">
              <Art id={tr.id} size={338} radius={8} />
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="np-meta">
        <div>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={tr.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div className="np-title">{tr.title}</div>
              <div className="np-artist">{tr.artist}</div>
            </motion.div>
          </AnimatePresence>
        </div>
        <LikeButton trackId={tr.id} size={28} />
      </div>
      <Scrubber dur={tr.dur} big />
      <div className="np-controls">
        <button className="icon-btn"><Icon name="shuffle" size={22} color="#b3b3b3" /></button>
        <Press className="icon-btn" onClick={prev} title="Previous"><Icon name="prev" size={32} /></Press>
        <Press className="np-play" onClick={toggle} title={player.playing ? 'Pause' : 'Play'}>
          <Icon name={player.playing ? 'pause' : 'play'} size={30} color="#000" />
        </Press>
        <Press className="icon-btn" onClick={next} title="Next"><Icon name="next" size={32} /></Press>
        <button className="icon-btn"><Icon name="restart" size={20} color="#b3b3b3" /></button>
      </div>
      {moment && (
        <motion.button
          className="np-moment"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          onClick={() => {
            onClose()
            push({ name: 'moment', id: moment.id })
          }}
        >
          {moment.photo ? <img src={moment.photo} alt="" /> : <span className="np-moment-ph"><Icon name="sparkle" size={18} color="#1ED760" /></span>}
          <span className="np-moment-txt">
            <span className="np-moment-l"><Icon name="sparkle" size={10} color="#1ED760" /> Why this song · song {player.index + 1} of {player.queue.length}</span>
            <span className="np-moment-w">{q?.why}</span>
            <span className="np-moment-q">“{shortQuote(moment.sentence)}”</span>
          </span>
        </motion.button>
      )}
    </motion.div>
  )
}
