import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore } from '../state/store'
import { TRACKS, type LikeSource } from '../data'
import { Art, Press, RainGlass, Sheet, artBg } from '../ui/common'
import { Icon } from '../ui/Icon'

const FILTERS: { k: 'all' | LikeSource; l: string }[] = [
  { k: 'all', l: 'All' },
  { k: 'moment', l: 'From moments' },
  { k: 'friend', l: 'From friends' },
  { k: 'elsewhere', l: 'From elsewhere' },
]

export function LikedSongs() {
  const liked = useStore((s) => s.liked)
  const pop = useStore((s) => s.phonePop)
  const set = useStore((s) => s.set)
  const player = useStore((s) => s.player)
  const playQueue = useStore((s) => s.playQueue)
  const [f, setF] = useState<'all' | LikeSource>('all')
  const list = liked.filter((l) => f === 'all' || l.source === f)
  const queue = liked.map((l) => ({ id: l.trackId, why: l.label }))
  const fromLiked = player.contextTitle === 'Liked Songs'
  const curId = player.queue[player.index]?.id

  return (
    <div className="scroll liked">
      <div className="liked-hero">
        <div className="liked-glow" />
        <div className="liked-top">
          <Press className="icon-btn" onClick={pop} title="Back"><Icon name="back" size={22} /></Press>
          <Press className="play-big sm" onClick={() => (fromLiked ? useStore.getState().toggle() : playQueue(queue, 0, { title: 'Liked Songs' }))} title="Play Liked Songs">
            <Icon name={fromLiked && player.playing ? 'pause' : 'play'} size={20} color="#000" />
          </Press>
        </div>
        <h1>Liked Songs</h1>
        <p className="liked-count">{liked.length} songs · each one keeps where it came from</p>
        <div className="chip-row filters">
          {FILTERS.map((x) => (
            <button key={x.k} className={'chip' + (f === x.k ? ' chip-white' : '')} onClick={() => setF(x.k)}>
              {f === x.k && <motion.span layoutId="liked-filter" className="chip-white-bg" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
              <span style={{ position: 'relative' }}>{x.l}</span>
            </button>
          ))}
        </div>
      </div>
      <ul className="tracks liked-list">
        <AnimatePresence initial={false} mode="popLayout">
          {list.map((l, i) => {
            const tr = TRACKS[l.trackId]
            const isCur = fromLiked && curId === l.trackId
            return (
              <motion.li
                key={l.trackId}
                layout
                className={'track' + (l.fresh ? ' fresh' : '') + (isCur ? ' cur' : '')}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20, transition: { duration: 0.15 } }}
                transition={{ duration: 0.3, delay: i * 0.02 }}
                onClick={() => playQueue(queue, queue.findIndex((q) => q.id === l.trackId), { title: 'Liked Songs' })}
              >
                <Art id={l.trackId} size={48} playing={isCur && player.playing} />
                <div className="track-txt">
                  <div className="track-t">{tr.title}</div>
                  <div className="track-a">{tr.artist}</div>
                  <button className={'origin origin-' + l.source} onClick={(e) => { e.stopPropagation(); set({ phoneSheet: { kind: 'memory', trackId: l.trackId } }) }}>
                    {l.source === 'moment' && <Icon name="sparkle" size={11} color="#1ED760" />}
                    {l.source === 'friend' && <span className="mini-av">{l.friend?.[0]}</span>}
                    <span>{l.label}</span>
                  </button>
                </div>
                {l.source === 'moment' ? (
                  <motion.button
                    className="origin-mark"
                    data-hint={l.fresh && i === list.findIndex((x) => x.fresh) ? 'memory-mark' : undefined}
                    onClick={(e) => { e.stopPropagation(); set({ phoneSheet: { kind: 'memory', trackId: l.trackId } }) }}
                    whileTap={{ scale: 0.85 }}
                    aria-label="How it got here"
                  >
                    <Icon name="sparkle" size={18} color="#1ED760" />
                  </motion.button>
                ) : l.source === 'friend' ? (
                  <button className="origin-mark" onClick={(e) => { e.stopPropagation(); set({ phoneSheet: { kind: 'memory', trackId: l.trackId } }) }}>
                    <span className="mini-av lg">{l.friend?.[0]}</span>
                  </button>
                ) : (
                  <span className="origin-mark" />
                )}
              </motion.li>
            )
          })}
        </AnimatePresence>
        {list.length === 0 && <li className="empty">Nothing here yet. Like a song while a moment plays and it lands here, with the moment.</li>}
      </ul>
      <div style={{ height: 170 }} />
    </div>
  )
}

export function MemorySheet() {
  const sheet = useStore((s) => s.phoneSheet)
  const liked = useStore((s) => s.liked)
  const set = useStore((s) => s.set)
  const setNote = useStore((s) => s.setNote)
  const playMoment = useStore((s) => s.playMoment)
  const moments = useStore((s) => s.moments)
  const open = sheet?.kind === 'memory'
  const entry = open ? liked.find((l) => l.trackId === (sheet as any).trackId) : undefined
  const tr = entry ? TRACKS[entry.trackId] : undefined
  const close = () => set({ phoneSheet: null })

  const replay = () => {
    if (!entry) return
    const s = useStore.getState()
    if (entry.momentId && moments[entry.momentId]) {
      const m = moments[entry.momentId]
      const idx = Math.max(0, m.queue.findIndex((q) => q.id === entry.trackId))
      playMoment(entry.momentId, idx)
      s.set({ phoneSheet: null, phoneStack: [{ name: 'home' }, { name: 'moment', id: entry.momentId }] })
    } else {
      s.playQueue([{ id: entry.trackId, why: entry.label }], 0, { title: 'Liked Songs' })
      close()
    }
  }

  return (
    <Sheet open={open && !!entry} onClose={close} className="memory-sheet">
      {entry && tr && (
        <div className="memory">
          <div className="mem-head">
            <Art id={tr.id} size={44} />
            <div className="track-txt">
              <div className="track-t">{tr.title}</div>
              <div className="track-a">{tr.artist}</div>
            </div>
            <button className="done-btn" onClick={close}>Done</button>
          </div>

          {entry.source === 'moment' ? (
            <>
              <motion.div className="mem-card" initial={{ opacity: 0, y: 20, rotateX: 12 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ delay: 0.12, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
                {entry.photo ? <img src={entry.photo} alt="" /> : <div className="mem-gen" style={{ background: artBg(tr) }} />}
                {entry.weather === 'Raining' && entry.photo && <RainGlass intensity={0.7} />}
                <div className="mem-fade" />
                <span className="mem-pill"><Icon name="sparkle" size={11} color="#1ED760" /> {entry.momentTitle}</span>
                <p className="mem-quote">“{entry.quote}”</p>
              </motion.div>
              <motion.div className="mem-stats" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
                <div><span>Liked</span><b>{entry.time}</b></div>
                <div><span>Weather</span><b>{entry.weather}</b></div>
                <div><span>Where</span><b>{entry.where}</b></div>
              </motion.div>
              <div className="mem-why">
                <span className="mem-why-l">Why it matched</span>
                <div className="chip-row">
                  {entry.tags?.map((t, i) => (
                    <motion.span key={t} className="chip chip-heard" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.35 + i * 0.06 }}>
                      <Icon name="sparkle" size={10} color="#1ED760" /> {t}
                    </motion.span>
                  ))}
                </div>
              </div>
            </>
          ) : entry.source === 'friend' ? (
            <motion.div className="mem-friend" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
              <span className="mini-av xl">{entry.friend?.[0]}</span>
              <p className="mem-quote">“this is so us”</p>
              <span className="meta">Sent by {entry.friend} · Nov 2 · in your messages</span>
            </motion.div>
          ) : (
            <motion.div className="mem-friend" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
              <Icon name="heartFill" size={34} color="#1ED760" />
              <span className="meta">{entry.label}</span>
              <span className="meta dim">No moment attached. Like songs while a moment plays to keep where you were.</span>
            </motion.div>
          )}

          <label className="mem-note">
            <input placeholder="Add a note…" defaultValue={(entry as any).note ?? ''} onBlur={(e) => setNote(entry.trackId, e.target.value)} />
            <Icon name="lock" size={14} color="#777" />
          </label>
          <Press className="btn-green big" onClick={replay} hint="replay">
            <Icon name="play" size={16} color="#000" /> {entry.momentId ? 'Replay the moment' : 'Play'}
          </Press>
        </div>
      )}
    </Sheet>
  )
}
