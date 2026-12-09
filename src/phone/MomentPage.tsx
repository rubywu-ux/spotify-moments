import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore } from '../state/store'
import { TRACKS, TUNE_LABEL, LIKE_SUGGESTIONS, type TuneKey, type Moment } from '../data'
import { Art, EqBars, Press, RainGlass, Understood, artBg, spring } from '../ui/common'
import { Icon } from '../ui/Icon'

export function shortQuote(s: string) {
  const parts = s.split(/(?<=\.)\s+/)
  if (parts.length <= 2) return s
  const want = parts.find((p) => /I want|moody|feel/i.test(p))
  if (want && want !== parts[0]) return `${parts[0].replace(/\.$/, '')}… ${want}`
  return `${parts[0].replace(/\.$/, '')}… ${parts[1]}`
}

export function LikeButton({ trackId, size = 22, hint }: { trackId: string; size?: number; hint?: string }) {
  const liked = useStore((s) => s.liked.some((l) => l.trackId === trackId))
  const toggleLike = useStore((s) => s.toggleLike)
  return (
    <motion.button
      className="like-btn"
      data-hint={hint}
      onClick={(e) => {
        e.stopPropagation()
        toggleLike(trackId, 'phone')
      }}
      whileTap={{ scale: 0.8 }}
      aria-label={liked ? 'Remove from Liked Songs' : 'Add to Liked Songs'}
    >
      <AnimatePresence mode="wait" initial={false}>
        {liked ? (
          <motion.span key="on" className="like-on" initial={{ scale: 0.3, rotate: -30 }} animate={{ scale: [0.3, 1.25, 1], rotate: 0 }} exit={{ scale: 0.3, opacity: 0 }} transition={{ duration: 0.38 }}>
            <Icon name="checkCircle" size={size} color="#1ED760" />
            <motion.span className="like-burst" initial={{ scale: 0.6, opacity: 0.8 }} animate={{ scale: 2.2, opacity: 0 }} transition={{ duration: 0.5 }} />
          </motion.span>
        ) : (
          <motion.span key="off" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ duration: 0.15 }}>
            <Icon name="plusCircle" size={size} color="#b3b3b3" />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  )
}

export function MomentPage({ id }: { id: string }) {
  const m = useStore((s) => s.moments[id])
  const player = useStore((s) => s.player)
  const pop = useStore((s) => s.phonePop)
  const playMoment = useStore((s) => s.playMoment)
  const toggle = useStore((s) => s.toggle)
  const toggleSaved = useStore((s) => s.toggleSaved)
  const tune = useStore((s) => s.tune)
  const rename = useStore((s) => s.renameMoment)
  const [tuneOpen, setTuneOpen] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [likePick, setLikePick] = useState(false)
  if (!m) return null
  const isThis = player.momentId === id
  const playing = isThis && player.playing
  const cur = isThis ? player.queue[player.index]?.id : undefined
  const meta = [m.photo ? 'Your photo' : null, m.song ? TRACKS[m.song].title : null, m.context.time, m.context.weather?.toLowerCase(), ...(m.context.extra ?? []).map((x) => x.toLowerCase())].filter(Boolean).join(' · ')
  const raining = m.context.weather === 'Raining'
  const firstUnliked = m.queue[0]?.id

  const applyTune = (k: TuneKey) => {
    tune(id, k, 'phone')
    setTimeout(() => setTuneOpen(null), 380)
  }

  return (
    <div className="scroll moment-page">
      <div className="cover">
        {m.photo ? <img src={m.photo} alt="" /> : <div className="cover-gen" style={{ background: artBg(TRACKS[m.queue[0].id]) }} />}
        {raining && m.photo && <RainGlass intensity={0.9} />}
        <div className="cover-fade" />
        <Press className="round-btn back" onClick={pop} title="Back"><Icon name="back" size={20} /></Press>
        <div className="cover-title">
          {editing ? (
            <input
              autoFocus
              defaultValue={m.title}
              onBlur={(e) => {
                rename(id, e.target.value.trim() || m.title)
                setEditing(false)
              }}
              onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            />
          ) : (
            <motion.h1 layoutId={`mtitle-${id}`}>{m.title}</motion.h1>
          )}
          <button className="edit-btn" onClick={() => setEditing(true)} aria-label="Rename"><Icon name="pencil" size={15} color="#b3b3b3" /></button>
        </div>
      </div>

      <div className="moment-body">
        <p className="quote">
          “<Understood text={shortQuote(m.sentence)} phrases={m.understood.filter((p) => /moody|end credits|calm|soft|chill|upbeat|lo-fi|dark|happy|sad|fun|relaxed|sunny|fuzzy|focus/i.test(p))} onTap={(p) => setTuneOpen(tuneOpen === p ? null : p)} highlight={tuneOpen?.toLowerCase()} />”
        </p>
        <p className="meta">{meta}</p>

        <AnimatePresence initial={false}>
          {tuneOpen && (
            <motion.div className="tune-card" initial={{ opacity: 0, height: 0, y: -8 }} animate={{ opacity: 1, height: 'auto', y: 0 }} exit={{ opacity: 0, height: 0, y: -8 }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}>
              <div className="tune-inner">
                <div className="tune-h">
                  <span>“{tuneOpen.toLowerCase()}”</span>
                  <button className="icon-btn sm" onClick={() => setTuneOpen(null)} aria-label="Close"><Icon name="close" size={16} color="#b3b3b3" /></button>
                </div>
                <p className="tune-sub">What should it mean tonight?</p>
                {(['last', 'darker', 'lighter'] as TuneKey[]).map((k, i) => (
                  <motion.button key={k} className="tune-row" data-hint={k === 'darker' ? 'darker' : undefined} onClick={() => applyTune(k)} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 + i * 0.05 }}>
                    <span className={'radio' + (m.tune === k ? ' on' : '')}>{m.tune === k && <motion.span layoutId={`radio-${id}`} className="radio-dot" transition={spring} />}</span>
                    <span className="tune-txt">
                      <span className="tune-t">{TUNE_LABEL[k].title}</span>
                      <span className="tune-s">{TUNE_LABEL[k].sub}</span>
                    </span>
                    <span className="tune-play"><Icon name="play" size={14} color="#000" /></span>
                  </motion.button>
                ))}
                <button className="tune-like" onClick={() => setLikePick(!likePick)}>
                  <Icon name="note" size={16} color="#1ED760" /> Like a song…
                  <Icon name="chevron" size={16} color="#b3b3b3" style={{ marginLeft: 'auto', transform: likePick ? 'rotate(90deg)' : undefined, transition: 'transform .2s' }} />
                </button>
                <AnimatePresence>
                  {likePick && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
                      {LIKE_SUGGESTIONS.slice(0, 4).map((sg) => (
                        <button key={sg.id} className="sugg-row" onClick={() => { useStore.setState((s) => ({ moments: { ...s.moments, [id]: { ...s.moments[id], song: sg.id } } })); setLikePick(false); applyTune('voice') }}>
                          <Art id={sg.id} size={32} />
                          <span className="sugg-txt"><span className="sugg-t">{TRACKS[sg.id].title}</span><span className="sugg-c">{sg.context}</span></span>
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="action-row">
          <Press className={'btn-pill' + (m.saved ? ' saved' : '')} onClick={() => toggleSaved(id)}>
            <Icon name={m.saved ? 'check' : 'plus'} size={16} /> {m.saved ? 'Saved to Your moments' : 'Save to Your moments'}
          </Press>
          <Press className="play-big" onClick={() => (isThis ? toggle() : playMoment(id))} title={playing ? 'Pause' : 'Play'} hint="moment-play">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={playing ? 'p' : 'l'} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={{ duration: 0.15 }}>
                <Icon name={playing ? 'pause' : 'play'} size={24} color="#000" />
              </motion.span>
            </AnimatePresence>
          </Press>
        </div>

        <TrackList m={m} cur={cur} playing={playing} firstHint={firstUnliked} />

        <NotQuite m={m} />
        <div style={{ height: 110 }} />
      </div>
    </div>
  )
}

function TrackList({ m, cur, playing, firstHint }: { m: Moment; cur?: string; playing: boolean; firstHint?: string }) {
  const playMoment = useStore((s) => s.playMoment)
  return (
    <motion.ul className="tracks" layout>
      <AnimatePresence initial={false} mode="popLayout">
        {m.queue.map((q, i) => {
          const tr = TRACKS[q.id]
          const isCur = cur === q.id
          return (
            <motion.li
              key={m.tune + q.id}
              layout
              className={'track' + (isCur ? ' cur' : '')}
              onClick={() => playMoment(m.id, i)}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24, transition: { duration: 0.15 } }}
              transition={{ delay: Math.min(i, 8) * 0.035, duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            >
              <Art id={q.id} size={44} playing={isCur && playing} />
              <div className="track-txt">
                <div className="track-t">{tr.title}</div>
                <div className="track-a">{tr.artist}</div>
                <div className="track-why">{isCur ? (playing ? 'Now playing' : 'Paused') : q.why}</div>
              </div>
              <LikeButton trackId={q.id} hint={q.id === firstHint ? 'like-first' : undefined} />
            </motion.li>
          )
        })}
      </AnimatePresence>
    </motion.ul>
  )
}

function NotQuite({ m }: { m: Moment }) {
  const tune = useStore((s) => s.tune)
  const chips: { k: TuneKey; l: string }[] = [
    { k: 'darker', l: 'Darker' },
    { k: 'fewer', l: 'Fewer words' },
    { k: 'voice', l: 'More like the voice' },
    { k: 'lighter', l: 'Lighter' },
    { k: 'longer', l: 'Keep it going' },
  ]
  return (
    <div className="notquite">
      <span className="nq-l">Not quite?</span>
      {chips.map((c) => (
        <Press key={c.k} className={'chip nq' + (m.tune === c.k ? ' chip-white' : '')} onClick={() => tune(m.id, m.tune === c.k ? 'last' : c.k, 'phone')}>
          {c.l}
        </Press>
      ))}
    </div>
  )
}

export function NowPlayingBadge() {
  return <EqBars size={12} />
}
