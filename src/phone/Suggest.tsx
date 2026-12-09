// Empty-state helpers for "New moment":
//  1. Suggested for right now: Spotify reads the phone (clock, weather, motion/CarPlay,
//     location, Apple Health, Oura/Garmin, listening history), folds it into four plain
//     signals, and leads with the drafted moment. The signal list lives behind a drop-down.
//  2. Or start from an idea: pills that start an open sentence, then feeling pills to finish it.
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore, fmtClock, storyNow } from '../state/store'
import { SIGNAL_GROUPS, IDEAS, FEELINGS, sentenceFromGroups, titleFromGroups } from '../data'
import { Press } from '../ui/common'
import { Icon } from '../ui/Icon'
import { engine } from '../audio/engine'

type Phase = 'idle' | 'reading' | 'review'

export function SuggestedCard({ onUse }: { onUse: (text: string) => void }) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [lit, setLit] = useState(0) // how many signal dots have lit up while reading
  const [expanded, setExpanded] = useState(false)
  const [garmin, setGarmin] = useState(false)
  const [off, setOff] = useState<Set<string>>(new Set())
  const endRef = useRef<HTMLDivElement>(null)
  const now = fmtClock(storyNow())

  const groups = useMemo(
    () =>
      SIGNAL_GROUPS.map((g) => {
        if (g.id === 'now') return { ...g, value: `${now} · raining · 54°F` }
        if (g.id === 'body' && garmin) return { ...g, value: '9h shift · body battery 28', sources: 'Apple Health · Oura · Garmin' }
        return g
      }),
    [garmin, now],
  )
  const on = useMemo(() => new Set(groups.map((g) => g.id).filter((id) => !off.has(id))), [groups, off])
  const preview = sentenceFromGroups(on)
  const title = titleFromGroups(on)

  useEffect(() => {
    if (phase !== 'reading') return
    setLit(0)
    const ids = groups.map((_, i) => setTimeout(() => setLit(i + 1), 220 + i * 260))
    const done = setTimeout(() => {
      setPhase('review')
      engine.earcon('tune')
    }, 220 + groups.length * 260 + 300)
    return () => {
      ids.forEach(clearTimeout)
      clearTimeout(done)
    }
  }, [phase])

  useEffect(() => {
    if (phase !== 'review') return
    const id = setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), 380)
    return () => clearTimeout(id)
  }, [phase, expanded, garmin])

  const toggle = (id: string) =>
    setOff((o) => {
      const n = new Set(o)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })

  const use = () => {
    useStore.setState((s) => ({
      draft: {
        ...s.draft,
        chips: { time: on.has('now'), weather: on.has('now'), where: on.has('drive') },
        extra: on.has('body') ? ['After a 9h shift', 'Low energy'] : [],
        fromSignals: true,
      },
    }))
    onUse(preview)
  }

  return (
    <motion.div layout className={'suggest' + (phase !== 'idle' ? ' open' : '')} transition={{ layout: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } }}>
      {phase === 'idle' ? (
        <motion.button layout="position" className="suggest-idle" data-hint="suggested" onClick={() => setPhase('reading')} whileTap={{ scale: 0.98 }}>
          <span className="suggest-kicker"><Icon name="sparkle" size={12} color="#1ED760" /> Suggested for right now</span>
          <span className="suggest-title">Rainy night drive</span>
          <span className="suggest-why">{now} · raining · driving home · after a long shift</span>
          <span className="suggest-foot">
            <span className="src-stack">
              {SIGNAL_GROUPS.map((g, i) => (
                <span key={g.id} className="src-dot" style={{ zIndex: 4 - i }}><Icon name={g.icon} size={12} color="#fff" /></span>
              ))}
            </span>
            <span className="suggest-from">From your phone</span>
            <span className="suggest-go">Use <Icon name="chevron" size={14} color="#000" /></span>
          </span>
        </motion.button>
      ) : (
        <motion.div layout="position" className="suggest-open" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="suggest-head">
            <span className="suggest-kicker">
              <Icon name="sparkle" size={12} color="#1ED760" /> {phase === 'reading' ? 'Reading the moment…' : 'Suggested for right now'}
            </span>
            <button className="icon-btn sm" onClick={() => setPhase('idle')} aria-label="Collapse"><Icon name="close" size={15} color="#999" /></button>
          </div>

          {phase === 'reading' ? (
            <div className="read-strip">
              <div className="read-dots">
                {groups.map((g, i) => (
                  <motion.span key={g.id} className={'read-dot' + (i < lit ? ' lit' : '')} animate={i < lit ? { scale: [0.7, 1.15, 1] } : {}} transition={{ duration: 0.3 }}>
                    <Icon name={g.icon} size={15} color={i < lit ? '#000' : '#4a5a50'} />
                  </motion.span>
                ))}
              </div>
              <div className="read-lines">
                <span className="sig-shimmer" style={{ width: '82%' }} />
                <span className="sig-shimmer" style={{ width: '58%' }} />
              </div>
            </div>
          ) : (
            <>
              {/* 1 · The result leads */}
              <motion.div className="suggest-hero" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
                <span className="suggest-pt">{title}</span>
                <motion.p key={preview} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }}>
                  {preview || 'Turn a signal back on to draft the moment.'}
                </motion.p>
              </motion.div>

              {/* 2 · Sources, folded into one row */}
              <button className={'srcs-row' + (expanded ? ' open' : '')} onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
                <span className="src-stack">
                  {groups.filter((g) => on.has(g.id)).map((g, i) => (
                    <span key={g.id} className="src-dot" style={{ zIndex: 4 - i }}><Icon name={g.icon} size={12} color="#fff" /></span>
                  ))}
                </span>
                <span className="srcs-label">
                  Based on {on.size === groups.length ? `${groups.length} signals` : `${on.size} of ${groups.length} signals`} from your phone
                </span>
                <Icon name="chevron" size={15} color="#8aa694" style={{ transform: expanded ? 'rotate(90deg)' : undefined, transition: 'transform .2s' }} />
              </button>
              <AnimatePresence initial={false}>
                {expanded && (
                  <motion.div className="srcs-drop" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
                    <ul className="sig-list">
                      {groups.map((g) => {
                        const enabled = on.has(g.id)
                        return (
                          <li key={g.id} className={'sig' + (enabled ? '' : ' off')}>
                            <span className="sig-ic"><Icon name={g.icon} size={14} color={enabled ? '#1ED760' : '#666'} /></span>
                            <span className="sig-txt">
                              <span className="sig-val">{g.label} · <em>{g.value}</em></span>
                              <span className="sig-src">{g.sources}</span>
                            </span>
                            <button className={'sig-check' + (enabled ? ' on' : '')} onClick={() => toggle(g.id)} aria-label={enabled ? `Don’t use ${g.label}` : `Use ${g.label}`}>
                              {enabled && <Icon name="check" size={12} color="#000" />}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                    {!garmin && (
                      <button className="sig-connect" onClick={() => setGarmin(true)}>
                        <Icon name="watch" size={14} color="#b3b3b3" /> Connect Garmin <span>Body Battery, stress</span>
                      </button>
                    )}
                    <p className="suggest-privacy"><Icon name="lock" size={11} color="#777" /> Read on your phone, never shared.</p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* 3 · One action */}
              <Press className="btn-green" onClick={use} hint="use-suggestion" disabled={!preview}>
                <Icon name="sparkle" size={15} color="#000" /> Use this moment
              </Press>
              <div ref={endRef} />
            </>
          )}
        </motion.div>
      )}
    </motion.div>
  )
}

export function IdeaStarters({ onPick }: { onPick: (text: string) => void }) {
  return (
    <div className="ideas">
      <span className="ideas-l">Or start from an idea</span>
      <div className="chip-row">
        {IDEAS.map((i, k) => (
          <motion.span key={i.label} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + k * 0.04 }}>
            <Press className="chip chip-idea-pill" onClick={() => onPick(i.text)}>{i.label}</Press>
          </motion.span>
        ))}
      </div>
    </div>
  )
}

export function FeelingPills({ onPick }: { onPick: (w: string) => void }) {
  return (
    <motion.div className="ideas" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      <span className="ideas-l">How should it feel?</span>
      <div className="chip-row">
        {FEELINGS.map((f) => (
          <Press key={f} className="chip chip-idea-pill" onClick={() => onPick(f)}>{f}</Press>
        ))}
      </div>
    </motion.div>
  )
}
