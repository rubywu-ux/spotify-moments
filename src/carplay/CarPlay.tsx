import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore, currentTrack, understoodIn, fmtClock, storyNow, type CarRoute } from '../state/store'
import { TRACKS, VOICE_SENTENCE, MADE_FOR_YOU, fmt, longerTitle, queueFromDescription, type TuneKey } from '../data'
import { Art, EqBars, Press, ToastHost, Understood, useFrame, usePosition, useStoryClock, artBg, spring } from '../ui/common'
import { Icon } from '../ui/Icon'
import { MicMeter, listen, hasSpeech, typeOut } from '../audio/mic'
import { engine, hasClip, speak, stopSpeaking } from '../audio/engine'

const carSpeak = (t: string, cb?: () => void) => {
  if (useStore.getState().carVoice) speak(t, cb)
  else cb?.()
}

// Conversational confirmations for each mood shift — spoken, not read off the UI.
const TUNE_SPOKEN: Record<TuneKey, string> = {
  last: 'Okay — more like last time. Soft and hazy.',
  darker: 'Got it. Taking it somewhere darker.',
  lighter: 'Sure — lifting it up a little.',
  fewer: 'Okay, easing off the vocals.',
  voice: 'Nice. Leaning into that voice.',
  longer: 'You got it — keeping this one going.',
}

function Sidebar() {
  const time = useStoryClock()
  const push = useStore((s) => s.carPush)
  const tab = useStore((s) => s.carTab)
  const top = useStore((s) => s.carStack[s.carStack.length - 1])
  const playing = useStore((s) => s.player.playing)
  const inMaps = top.name === 'maps'
  return (
    <aside className="cp-side">
      <div className="cp-clock">{time}</div>
      <Icon name="bars" size={14} color="#fff" style={{ opacity: 0.8, marginTop: 2 }} />
      <div className="cp-apps">
        <Press className={'cp-app' + (inMaps ? ' on-maps' : '')} onClick={() => !inMaps && push({ name: 'maps' })} title="Maps" hint="car-maps"><Icon name="pin" size={22} color={inMaps ? '#fff' : '#fff'} /></Press>
        <Press className="cp-app" title="Phone"><Icon name="phone" size={22} color="#fff" /></Press>
        <Press className={'cp-app' + (!inMaps ? ' on' : '')} onClick={() => inMaps && tab('moments')} title="Spotify">
          {playing && inMaps ? <EqBars size={18} color="#000" /> : <Icon name="note" size={22} color={!inMaps ? '#000' : '#fff'} />}
        </Press>
      </div>
      <Press className="cp-grid" title="Home"><Icon name="grid" size={22} color="#fff" /></Press>
    </aside>
  )
}

function Tabs({ active }: { active: string }) {
  const tab = useStore((s) => s.carTab)
  const push = useStore((s) => s.carPush)
  const started = useStore((s) => s.player.started)
  const playing = useStore((s) => s.player.playing)
  const items: [string, string][] = [['moments', 'Moments'], ['liked', 'Liked Songs'], ['library', 'Library'], ['search', 'Search']]
  return (
    <div className="cp-tabs">
      {items.map(([k, l]) => (
        <button key={k} className={'cp-tab' + (active === k ? ' on' : '')} onClick={() => tab(k as any)} data-hint={k === 'liked' ? 'car-liked-tab' : undefined}>
          {active === k && <motion.span layoutId="cp-tab-bg" className="cp-tab-bg" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
          <span>{l}</span>
        </button>
      ))}
      <span style={{ flex: 1 }} />
      <Press className="cp-np-btn" onClick={() => started && push({ name: 'playing' })} title="Now playing">
        {playing ? <EqBars size={16} /> : <Icon name="bars" size={16} color="#1ED760" />}
      </Press>
    </div>
  )
}

function TitleBar({ title, onBack, close, right }: { title: string; onBack?: () => void; close?: boolean; right?: React.ReactNode }) {
  const pop = useStore((s) => s.carPop)
  return (
    <div className="cp-titlebar">
      <Press className="cp-back" onClick={onBack ?? pop} title={close ? 'Close' : 'Back'}>
        <Icon name={close ? 'close' : 'back'} size={24} />
      </Press>
      <span className="cp-title">{title}</span>
      <span style={{ flex: 1 }} />
      {right}
    </div>
  )
}

// ---------- C1 Moments ----------
function MomentsTab() {
  const push = useStore((s) => s.carPush)
  const moments = useStore((s) => s.moments)
  const order = useStore((s) => s.momentOrder)
  const playMoment = useStore((s) => s.playMoment)
  const likedOnDrive = useStore((s) => s.drive.likedOnDrive.length)
  const tab = useStore((s) => s.carTab)
  return (
    <div className="cp-content">
      <div className="cp-row2">
        <motion.button
          className="cp-start"
          onClick={() => {
            useStore.setState({ carDraft: { transcript: '', match: { mood: true, voice: true, tempo: false } } })
            push({ name: 'listen', mode: 'new' })
          }}
          whileTap={{ scale: 0.97 }}
          data-hint="car-start"
        >
          <span className="cp-mic-sm">
            <motion.span className="cp-mic-ring" animate={{ scale: [1, 1.5], opacity: [0.5, 0] }} transition={{ duration: 1.8, repeat: Infinity }} />
            <Icon name="mic" size={26} color="#000" />
          </span>
          <span className="cp-start-txt">
            <b>Start a moment</b>
            <span>describe your type of vibe</span>
          </span>
        </motion.button>
        <motion.button className="cp-likedcard" whileTap={{ scale: 0.97 }} onClick={() => tab('liked')}>
          <Icon name="heartFill" size={22} color="#1ED760" />
          <b>Liked on your drives</b>
          <span>{likedOnDrive ? `${likedOnDrive} new tonight` : '4 drives · 9 songs'}</span>
        </motion.button>
      </div>
      <div className="cp-sub">Pick up a moment</div>
      <div className="cp-cards">
        {order.map((id) => {
          const m = moments[id]
          return (
            <motion.button key={id} className="cp-card" whileTap={{ scale: 0.97 }} onClick={() => { playMoment(id); push({ name: 'playing' }) }}>
              <span className="cp-card-img">{m.photo ? <img src={m.photo} alt="" /> : <span style={{ background: artBg(TRACKS[m.queue[0].id]) }} />}</span>
              <b>{m.title}</b>
              <span>{m.short}</span>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}

// ---------- C8 Liked Songs ----------
function LikedTab() {
  const liked = useStore((s) => s.liked)
  const playQueue = useStore((s) => s.playQueue)
  const push = useStore((s) => s.carPush)
  const list = [...liked.filter((l) => l.source === 'moment' || l.fresh), ...liked.filter((l) => !(l.source === 'moment' || l.fresh))]
  const queue = list.map((l) => ({ id: l.trackId, why: l.label }))
  return (
    <div className="cp-content cp-list-wrap">
      <div className="cp-list-head">
        <div>
          <b>Liked on all your drives</b>
          <span>Each song keeps the drive it came from</span>
        </div>
        <Press className="cp-btn green" onClick={() => { playQueue(queue, 0, { title: 'Liked Songs' }); push({ name: 'playing' }) }}><Icon name="play" size={18} color="#000" /> Play</Press>
      </div>
      <div className="cp-list">
        {list.map((l, i) => (
          <motion.button key={l.trackId} className={'cp-li' + (l.fresh ? ' fresh' : '')} layout onClick={() => { playQueue(queue, i, { title: 'Liked Songs' }); push({ name: 'playing' }) }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Art id={l.trackId} size={44} radius={4} />
            <span className="cp-li-txt">
              <b>{TRACKS[l.trackId].title}</b>
              <span>{TRACKS[l.trackId].artist} · {l.label.replace(/ · raining$/, '')}</span>
            </span>
            <Icon name="chevron" size={20} color="#777" />
          </motion.button>
        ))}
      </div>
    </div>
  )
}

function LibraryTab() {
  const moments = useStore((s) => s.moments)
  const order = useStore((s) => s.momentOrder)
  const playMoment = useStore((s) => s.playMoment)
  const playQueue = useStore((s) => s.playQueue)
  const push = useStore((s) => s.carPush)
  return (
    <div className="cp-content cp-list-wrap">
      <div className="cp-list">
        {order.map((id) => (
          <button key={id} className="cp-li" onClick={() => { playMoment(id); push({ name: 'playing' }) }}>
            {moments[id].photo ? <img className="cp-li-img" src={moments[id].photo} alt="" /> : <span className="cp-li-img" style={{ background: artBg(TRACKS[moments[id].queue[0].id]) }} />}
            <span className="cp-li-txt"><b>{moments[id].title}</b><span>Moment · {moments[id].short}</span></span>
            <Icon name="chevron" size={20} color="#777" />
          </button>
        ))}
        {MADE_FOR_YOU.map((m) => (
          <button key={m.id} className="cp-li" onClick={() => { playQueue(m.queue.map((q) => ({ id: q, why: '' })), 0, { title: m.title }); push({ name: 'playing' }) }}>
            <span className="cp-li-img" style={{ background: artBg(m) }} />
            <span className="cp-li-txt"><b>{m.title}</b><span>Playlist · Spotify</span></span>
            <Icon name="chevron" size={20} color="#777" />
          </button>
        ))}
      </div>
    </div>
  )
}

function SearchTab() {
  const push = useStore((s) => s.carPush)
  return (
    <div className="cp-content cp-search">
      <Press className="cp-bigmic" onClick={() => { useStore.setState({ carDraft: { transcript: '', match: { mood: true, voice: true, tempo: false } } }); push({ name: 'listen', mode: 'new' }) }}>
        <Icon name="mic" size={34} color="#000" />
      </Press>
      <b>Search by voice</b>
      <span>Typing is unavailable while driving</span>
      <div className="cp-recent">
        {['Phoebe Bridgers', 'Rainy night drive', 'half.cool'].map((r) => (
          <span key={r} className="cp-chip"><Icon name="clock" size={14} color="#999" /> {r}</span>
        ))}
      </div>
    </div>
  )
}

// ---------- C2 Say the moment ----------
function Listen({ mode = 'new' }: { mode?: 'new' | 'shift' }) {
  const set = useStore((s) => s.set)
  const replace = useStore((s) => s.carReplace)
  const pop = useStore((s) => s.carPop)
  const transcript = useStore((s) => s.carDraft.transcript)
  const [listening, setListening] = useState(true)
  const mic = useRef<MicMeter>()
  const ring = useRef<HTMLDivElement>(null)
  const ring2 = useRef<HTMLDivElement>(null)
  const cancel = useRef<() => void>()
  const rec = useRef<{ stop(): void }>()
  const script = mode === 'shift' ? 'More like the last one, but darker.' : VOICE_SENTENCE
  const setT = (t: string) => useStore.setState((s) => ({ carDraft: { ...s.carDraft, transcript: t } }))

  useEffect(() => {
    stopSpeaking()
    engine.earcon('listen')
    engine.duck(true)
    setT('')
    mic.current = new MicMeter()
    mic.current.start()
    let heard = false
    let fallbackTimer: number | undefined
    if (hasSpeech()) {
      rec.current = listen({
        onText: (t) => {
          heard = true
          setT(t)
        },
        onEnd: () => {},
      })
      fallbackTimer = window.setTimeout(() => {
        if (!heard) {
          rec.current?.stop()
          cancel.current = typeOut(script, setT, 26)
        }
      }, 2600)
    } else {
      fallbackTimer = window.setTimeout(() => (cancel.current = typeOut(script, setT, 26)), 700)
    }
    return () => {
      window.clearTimeout(fallbackTimer)
      cancel.current?.()
      rec.current?.stop()
      mic.current?.stop()
      engine.duck(false)
    }
  }, [])

  useFrame(() => {
    const l = mic.current?.ok ? mic.current.level() : 0.3 + 0.2 * Math.sin(performance.now() / 200)
    if (ring.current) ring.current.style.transform = `scale(${1 + l * 0.35})`
    if (ring2.current) ring2.current.style.transform = `scale(${1.1 + l * 0.7})`
  }, listening)

  const finish = () => {
    setListening(false)
    rec.current?.stop()
    mic.current?.stop()
    cancel.current?.()
    engine.earcon('done')
    engine.duck(false)
    const t = useStore.getState().carDraft.transcript || script
    setT(t)
    if (mode === 'shift') {
      const s = useStore.getState()
      const id = s.player.momentId ?? 'rainy'
      const key: TuneKey = /dark/i.test(t) ? 'darker' : /light|bright|happ/i.test(t) ? 'lighter' : /word|instrument/i.test(t) ? 'fewer' : /voice|like/i.test(t) ? 'voice' : /long/i.test(t) ? 'longer' : 'last'
      s.tune(id, key, 'car')
      carSpeak(TUNE_SPOKEN[key])
      // back to now playing
      s.set({ carStack: [{ name: 'tab', tab: 'moments' }, { name: 'playing' }] })
      return
    }
    useStore.getState().createFromVoice()
    replace({ name: 'ready' })
  }

  return (
    <div className="cp-screen">
      <TitleBar title={mode === 'shift' ? 'Shift the mood' : 'New moment'} close onBack={() => { pop() }} />
      <div className="cp-listen">
        <div className="cp-listen-l">
          <div className="cp-orb">
            <div className="cp-orb-ring2" ref={ring2} />
            <div className="cp-orb-ring" ref={ring} />
            <motion.div className="cp-orb-core" animate={listening ? { scale: [1, 1.04, 1] } : { scale: 0.92 }} transition={{ duration: 1.6, repeat: listening ? Infinity : 0 }}>
              <Icon name="mic" size={40} color="#000" />
            </motion.div>
          </div>
          <span className="cp-listen-state">{listening ? 'Listening…' : 'Got it'}</span>
        </div>
        <div className="cp-listen-r">
          <span className="cp-label">You said</span>
          <p className="cp-transcript">
            {transcript ? (
              <>“<Understood text={transcript} phrases={understoodIn(transcript)} />”</>
            ) : (
              <span className="cp-ph">Say what the moment is…</span>
            )}
          </p>
          <span className="cp-label">Try saying</span>
          <ul className="cp-try">
            <li><Icon name="sparkle" size={14} color="#1ED760" /> a feeling: “moody”, “calm”, “hype”</li>
            <li><Icon name="hum" size={14} color="#1ED760" /> “let me hum it” and hum a few seconds</li>
            <li><Icon name="note" size={14} color="#1ED760" /> a song you like: “like Motion Sickness”</li>
          </ul>
          <div className="cp-actions">
            {mode === 'new' && (
              <Press className="cp-btn" onClick={() => { rec.current?.stop(); mic.current?.stop(); cancel.current?.(); set({}); replace({ name: 'hum' }) }} hint="car-hum">Hum a song</Press>
            )}
            <Press className="cp-btn green" onClick={finish} hint="car-done">Done</Press>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------- C3 / C10 Hum ----------
function Hum() {
  const replace = useStore((s) => s.carReplace)
  const [phase, setPhase] = useState<'hum' | 'match' | 'fail'>('hum')
  const [secs, setSecs] = useState(0)
  const match = useStore((s) => s.carDraft.match)
  const mic = useRef<MicMeter>()
  const wave = useRef<HTMLDivElement>(null)
  const startAt = useRef(performance.now())
  const hist = useRef<number[]>(Array(23).fill(0.1))

  const begin = () => {
    setPhase('hum')
    setSecs(0)
    startAt.current = performance.now()
    mic.current?.stop()
    mic.current = new MicMeter()
    mic.current.start()
    engine.duck(true)
    engine.earcon('listen')
  }
  useEffect(() => {
    begin()
    return () => {
      mic.current?.stop()
      engine.duck(false)
    }
  }, [])
  useEffect(() => {
    if (phase !== 'hum') return
    const id = setInterval(() => {
      const s = Math.floor((performance.now() - startAt.current) / 1000)
      setSecs(s)
      if (s >= 6) {
        mic.current?.stop()
        engine.duck(false)
        engine.earcon('done')
        setPhase('match')
        carSpeak('Ooh — that sounds like Motion Sickness, by Phoebe Bridgers.')
      }
    }, 200)
    return () => clearInterval(id)
  }, [phase])

  useFrame(() => {
    if (!wave.current) return
    const live = mic.current?.ok ? mic.current.level() : 0.35 + 0.3 * Math.abs(Math.sin(performance.now() / 260))
    hist.current.push(phase === 'hum' ? live : phase === 'fail' ? 0.08 : 0.25 + 0.25 * Math.sin(performance.now() / 300 + hist.current.length))
    hist.current.shift()
    const kids = wave.current.children
    for (let i = 0; i < kids.length; i++) {
      const v = hist.current[i]
      const shape = 0.4 + 0.6 * Math.sin((i / kids.length) * Math.PI)
      ;(kids[i] as HTMLElement).style.transform = `scaleY(${Math.max(0.08, Math.min(1, v * shape * 1.6))})`
    }
  })

  const stopEarly = () => {
    const s = (performance.now() - startAt.current) / 1000
    mic.current?.stop()
    engine.duck(false)
    if (s < 4) {
      setSecs(Math.max(1, Math.floor(s)))
      setPhase('fail')
      engine.earcon('error')
      carSpeak('Hmm, I missed that — the road got a little loud. Wanna try again?')
    } else {
      setPhase('match')
      engine.earcon('done')
    }
  }
  const toggleMatch = (k: 'mood' | 'voice' | 'tempo') => useStore.setState((s) => ({ carDraft: { ...s.carDraft, match: { ...s.carDraft.match, [k]: !s.carDraft.match[k] } } }))
  const use = () => {
    useStore.setState((s) => ({ carDraft: { ...s.carDraft, song: 'motion', transcript: (s.carDraft.transcript || VOICE_SENTENCE).replace(/\s*Like Motion Sickness\.?$/, '') + ' Like Motion Sickness.' } }))
    useStore.getState().createFromVoice()
    replace({ name: 'ready' })
  }

  return (
    <div className="cp-screen">
      <TitleBar title="Hum a song" />
      <div className="cp-hum">
        <div className="cp-hum-l">
          <div className={'cp-wave' + (phase === 'fail' ? ' fail' : '')} ref={wave}>
            {Array.from({ length: 23 }).map((_, i) => <span key={i} />)}
          </div>
          <span className="cp-listen-state">{phase === 'hum' ? (secs ? `Heard ${secs} second${secs === 1 ? '' : 's'}` : 'Hum a few seconds…') : phase === 'fail' && secs === 1 ? 'Heard 1 second' : `Heard ${phase === 'fail' ? secs : 6} seconds`}</span>
        </div>
        <div className="cp-hum-r">
          <AnimatePresence mode="wait">
            {phase === 'hum' && (
              <motion.div key="hum" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="cp-hum-wait">
                <b>Listening for a melody</b>
                <span>Hum or sing a few seconds of any song. About 5 seconds works best.</span>
                <div className="cp-hum-prog"><motion.div initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 6, ease: 'linear' }} /></div>
              </motion.div>
            )}
            {phase === 'match' && (
              <motion.div key="match" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={spring}>
                <span className="cp-label">Sounds like</span>
                <div className="cp-match">
                  <Art id="motion" size={64} radius={6} />
                  <span><b>Motion Sickness</b><span>Phoebe Bridgers</span></span>
                </div>
                <span className="cp-q">What should your moment match?</span>
                <div className="cp-toggles">
                  {(['mood', 'voice', 'tempo'] as const).map((k) => (
                    <motion.button key={k} className={'cp-toggle' + (match[k] ? ' on' : '')} onClick={() => toggleMatch(k)} whileTap={{ scale: 0.95 }}>
                      {match[k] && <Icon name="check" size={16} color="#000" />} The {k}
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            )}
            {phase === 'fail' && (
              <motion.div key="fail" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={spring}>
                <b className="cp-fail-t">Didn’t catch that one</b>
                <span className="cp-fail-s">Road noise covered it.</span>
                <span className="cp-label">Try</span>
                <ul className="cp-try">
                  <li><Icon name="hum" size={14} color="#1ED760" /> humming a little longer, about 5 seconds</li>
                  <li><Icon name="sparkle" size={14} color="#1ED760" /> a few words: “sad but not slow”</li>
                  <li><Icon name="note" size={14} color="#1ED760" /> the artist: “that Phoebe Bridgers song”</li>
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="cp-actions">
            {phase === 'hum' && <Press className="cp-btn" onClick={stopEarly}>Stop</Press>}
            {phase === 'match' && (
              <>
                <Press className="cp-btn" onClick={begin}>Not it, hum again</Press>
                <Press className="cp-btn green" onClick={use} hint="car-use">Use it</Press>
              </>
            )}
            {phase === 'fail' && (
              <>
                <Press className="cp-btn" onClick={() => replace({ name: 'listen', mode: 'new' })}>Say words instead</Press>
                <Press className="cp-btn green" onClick={begin}>Hum again</Press>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------- C4 Ready ----------
function Ready() {
  const m = useStore((s) => s.moments.rainy)
  const cd = useStore((s) => s.carDraft)
  const playMoment = useStore((s) => s.playMoment)
  const replace = useStore((s) => s.carReplace)
  const said = useRef(false)
  const song = cd.song ? TRACKS[cd.song].title : undefined
  const matchList = Object.entries(cd.match).filter(([, v]) => v).map(([k]) => 'the ' + k).join(', ')
  const feeling = m?.tune === 'darker' ? 'moody · low, heavy, slower' : 'moody · soft & hazy, like last time'
  const rows: [string, string][] = [
    ['Doing', 'driving home'],
    ['Feeling', feeling],
    ['Sound', /words/i.test(cd.transcript) ? 'few words' : 'anything goes'],
    ...(song ? ([['Like', `${song} · ${matchList || 'the mood'}`]] as [string, string][]) : []),
    ['Length', 'until you arrive · 38 min'],
  ]
  const summary = `So — ${m?.title ?? 'Rainy night drive'}. You’re driving home, ${feeling.replace(' · ', ', ')}. ${song ? 'Kind of like ' + song + '. ' : ''}It’ll run about thirty-eight minutes, right up until you arrive.`
  useEffect(() => {
    if (said.current) return
    said.current = true
    carSpeak((m?.title ?? 'Rainy night drive') === 'Rainy night drive' ? 'Alright — Rainy night drive is ready whenever you are.' : 'Alright — it’s ready whenever you are.')
  }, [])
  return (
    <div className="cp-screen">
      <TitleBar title={m?.title ?? 'Rainy night drive'} />
      <div className="cp-ready">
        <div className="cp-ready-l">
          {rows.map(([k, v], i) => (
            <motion.div key={k} className="cp-kv" initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 + i * 0.07, ease: [0.22, 1, 0.36, 1], duration: 0.4 }}>
              <span>{k}</span>
              <b>{v}</b>
            </motion.div>
          ))}
          <motion.div className="cp-photo-later" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
            <Icon name="camera" size={16} color="#999" /> Add a photo for the cover after you park
          </motion.div>
        </div>
        <div className="cp-ready-r">
          <Press className="cp-play-xl" onClick={() => { stopSpeaking(); playMoment('rainy'); replace({ name: 'playing' }) }} hint="car-play">
            <Icon name="play" size={24} color="#000" /> Play
          </Press>
          <SayLive summary={summary} />
        </div>
      </div>
    </div>
  )
}

// Live voice line on the Ready screen: the mic (or tapping a phrase) shows the
// words as they're heard, then the assistant answers in context.
function SayLive({ summary }: { summary: string }) {
  const tune = useStore((s) => s.tune)
  const [live, setLive] = useState<string | null>(null)
  const [listening, setListening] = useState(false)
  const rec = useRef<{ stop(): void } | null>(null)
  const cancelType = useRef<(() => void) | null>(null)
  useEffect(() => () => { rec.current?.stop(); cancelType.current?.(); engine.duck(false) }, [])

  const respond = (t: string) => {
    const s = t.toLowerCase()
    const done = () => window.setTimeout(() => setLive(null), 1600)
    if (/read|summar|tell me|what.*(is|’s|'s) (this|it)/.test(s)) {
      // Custom moments compose a summary we have no clip for — use the
      // generic Kokoro line rather than ever switching voices.
      carSpeak(hasClip(summary) ? summary : 'So — your moment. I shaped it around what you told me. It’ll run about thirty-eight minutes, right up until you arrive.')
      done()
      return
    }
    const key: TuneKey | null =
      /darker|moodier|heavier|sadder/.test(s) ? 'darker'
      : /lighter|brighter|happier|sunnier/.test(s) ? 'lighter'
      : /(no|few).*(word|lyric|vocal)|instrumental/.test(s) ? 'fewer'
      : /more.*voice|sing/.test(s) ? 'voice'
      : /longer|keep.*going/.test(s) ? 'longer'
      : /last time|like last/.test(s) ? 'last'
      : null
    if (key) {
      tune('rainy', key, 'car')
      carSpeak(TUNE_SPOKEN[key])
      done()
      return
    }
    // Not a command — maybe they described the music they want.
    const d = queueFromDescription(t)
    if (d) {
      useStore.setState((st) => ({ carDraft: { ...st.carDraft, transcript: t } }))
      useStore.getState().createFromVoice()
      carSpeak('Okay — I’ll shape it around that.')
      done()
      return
    }
    carSpeak('Hmm, I missed that — tell me what you want to hear.')
    done()
  }

  const sayScripted = (phrase: string) => {
    rec.current?.stop()
    cancelType.current?.()
    setLive('')
    cancelType.current = typeOut(phrase, (t) => {
      setLive(t)
      if (t === phrase) window.setTimeout(() => respond(phrase), 400)
    }, 30)
  }

  const scripted = useRef(0)
  const startListen = () => {
    if (!hasSpeech()) {
      // No speech recognition: demo a different utterance each tap.
      const demos = ['make it darker', 'something calm and jazzy', 'read it to me']
      sayScripted(demos[scripted.current++ % demos.length])
      return
    }
    cancelType.current?.()
    setListening(true)
    setLive('')
    engine.duck(true)
    rec.current = listen({
      onText: (t) => setLive(t),
      onEnd: (t) => {
        engine.duck(false)
        setListening(false)
        if (t.trim()) respond(t.trim())
        else setLive(null)
      },
    })
    window.setTimeout(() => rec.current?.stop(), 6000)
  }

  return (
    <>
      <Press className={'cp-mic-xl' + (listening ? ' live' : '')} onClick={startListen} hint="car-say-mic" title="Say what you want to hear">
        <Icon name="mic" size={24} color={listening ? '#000' : '#fff'} />
      </Press>
      <div className="cp-say" data-hint="car-say">
        {live !== null ? (
          <span className="cp-say-live">“{live}<span className="cp-caret" />”</span>
        ) : (
          <span>
            Say <button onClick={() => sayScripted('read it to me')}>“read it to me”</button> or <button onClick={() => sayScripted('make it darker')}>“make it darker”</button> — or describe the music
          </span>
        )}
      </div>
    </>
  )
}

// ---------- C5 / C6 Now playing ----------
function Playing() {
  const player = useStore((s) => s.player)
  const m = useStore((s) => (s.player.momentId ? s.moments[s.player.momentId] : undefined))
  const liked = useStore((s) => s.liked.some((l) => l.trackId === currentTrack(s.player)?.id))
  const toggle = useStore((s) => s.toggle)
  const next = useStore((s) => s.next)
  const prev = useStore((s) => s.prev)
  const toggleLike = useStore((s) => s.toggleLike)
  const push = useStore((s) => s.carPush)
  const tr = currentTrack(player)
  const pos = usePosition()
  const artRef = useRef<HTMLDivElement>(null)
  useFrame(() => {
    if (artRef.current) artRef.current.style.transform = `scale(${player.playing ? 1 + engine.level() * 0.03 : 0.94})`
  })
  if (!tr) return null
  return (
    <div className="cp-screen">
      <TitleBar title={m?.title ?? player.contextTitle} onBack={() => useStore.getState().carTab('moments')} />
      <div className="cp-np">
        <div className="cp-np-art" ref={artRef}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={tr.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.05 }} transition={{ duration: 0.45 }}>
              <Art id={tr.id} size={176} radius={8} />
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="cp-np-r">
          <span className="cp-np-ctx">{m ? `In your moment · song ${player.index + 1} of ${player.queue.length}` : `Playing from ${player.contextTitle}`}</span>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={tr.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div className="cp-np-title">{tr.title}</div>
              <div className="cp-np-artist">{tr.artist}</div>
            </motion.div>
          </AnimatePresence>
          <div className="cp-prog">
            <div className="cp-prog-bar"><div style={{ width: `${Math.min(100, (pos / tr.dur) * 100)}%` }} /></div>
            <div className="cp-prog-t"><span>{fmt(pos)}</span><span>-{fmt(tr.dur - pos)}</span></div>
          </div>
          <div className="cp-ctrls">
            <Press className="cp-ctrl" onClick={prev} title="Previous"><Icon name="prev" size={30} /></Press>
            <Press className="cp-ctrl play" onClick={toggle} title={player.playing ? 'Pause' : 'Play'}><Icon name={player.playing ? 'pause' : 'play'} size={30} color="#000" /></Press>
            <Press className="cp-ctrl" onClick={next} title="Next"><Icon name="next" size={30} /></Press>
          </div>
        </div>
      </div>
      <div className="cp-np-actions">
        <motion.button className={'cp-act' + (liked ? ' liked' : ' like')} onClick={() => toggleLike(tr.id, 'car')} whileTap={{ scale: 0.95 }} data-hint="car-like" layout>
          <motion.span key={liked ? 'y' : 'n'} initial={{ scale: 0.4 }} animate={{ scale: [0.4, 1.3, 1] }} transition={{ duration: 0.35 }} style={{ display: 'inline-flex' }}>
            <Icon name={liked ? 'heartFill' : 'heart'} size={20} color={liked ? '#000' : '#1ED760'} />
          </motion.span>
          {liked ? 'Liked' : 'Like'}
        </motion.button>
        <Press className="cp-act" onClick={() => push({ name: 'shift' })} hint="car-shift"><Icon name="sparkle" size={18} /> Shift mood</Press>
        <Press className="cp-act" onClick={() => push({ name: 'upnext' })}><Icon name="queue" size={20} /> Up next</Press>
      </div>
    </div>
  )
}

// ---------- C7 Shift ----------
function Shift() {
  const tune = useStore((s) => s.tune)
  const pop = useStore((s) => s.carPop)
  const push = useStore((s) => s.carPush)
  const m = useStore((s) => (s.player.momentId ? s.moments[s.player.momentId] : undefined))
  const song = m?.song ? TRACKS[m.song].title : 'Motion Sickness'
  const opts: { k: TuneKey; t: string; s: string }[] = [
    { k: 'darker', t: 'Darker', s: 'moodier, slower' },
    { k: 'lighter', t: 'Lighter', s: 'brighter, still calm' },
    { k: 'fewer', t: 'Fewer words', s: 'more instrumental' },
    { k: 'voice', t: `More like ${song}`, s: 'the mood and the voice' },
    { k: 'longer', t: longerTitle(m), s: 'keep it going 20 min' },
  ]
  return (
    <div className="cp-screen">
      <TitleBar title="Shift the mood" close />
      <div className="cp-shift-sub">Change what plays next.</div>
      <div className="cp-shift">
        {opts.map((o, i) => (
          <motion.button
            key={o.k}
            className={'cp-tile' + (m?.tune === o.k ? ' current' : '')}
            data-hint={o.k === 'darker' ? 'car-darker' : undefined}
            onClick={() => {
              if (!m) return
              tune(m.id, o.k, 'car')
              carSpeak(TUNE_SPOKEN[o.k])
              pop()
            }}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            whileTap={{ scale: 0.96 }}
          >
            {m?.tune === o.k && <span className="cp-tile-cur">Now</span>}
            <b>{o.t}</b>
            <span>{o.s}</span>
          </motion.button>
        ))}
        <motion.button className="cp-tile green" onClick={() => push({ name: 'listen', mode: 'shift' })} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} whileTap={{ scale: 0.96 }}>
          <Icon name="mic" size={24} color="#000" />
          <b>Say it</b>
          <span>“more like the last one”</span>
        </motion.button>
      </div>
    </div>
  )
}

function UpNext() {
  const player = useStore((s) => s.player)
  const set = useStore((s) => s.set)
  const upcoming = player.queue.map((q, i) => ({ ...q, i })).slice(player.index)
  return (
    <div className="cp-screen">
      <TitleBar title="Up next" />
      <div className="cp-list" style={{ padding: '4px 24px' }}>
        {upcoming.map((q) => (
          <motion.button
            key={q.id + q.i}
            className={'cp-li' + (q.i === player.index ? ' cur' : '')}
            layout
            onClick={() => {
              const s = useStore.getState()
              s.playQueue(player.queue, q.i, { momentId: player.momentId, title: player.contextTitle })
              set({ carStack: [{ name: 'tab', tab: 'moments' }, { name: 'playing' }] })
            }}
          >
            <Art id={q.id} size={44} playing={q.i === player.index && player.playing} />
            <span className="cp-li-txt">
              <b>{TRACKS[q.id].title}</b>
              <span>{TRACKS[q.id].artist}{q.why ? ' · ' + q.why : ''}</span>
            </span>
            {q.i === player.index ? <span className="cp-now">Now</span> : <Icon name="play" size={18} color="#777" />}
          </motion.button>
        ))}
      </div>
    </div>
  )
}

// ---------- Maps (drive context + arrival) ----------
function Maps() {
  const arrive = useStore((s) => s.arrive)
  const tab = useStore((s) => s.carTab)
  const player = useStore((s) => s.player)
  const tr = currentTrack(player)
  useStoryClock(true)
  return (
    <div className="cp-screen cp-maps">
      <svg className="map-svg" viewBox="0 0 720 480" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id="blk" width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(18)">
            <rect width="60" height="60" fill="#1b2026" />
            <rect x="0" y="0" width="56" height="56" rx="3" fill="#232a31" />
          </pattern>
        </defs>
        <rect width="720" height="480" fill="url(#blk)" />
        <path d="M-20 380 C 120 360, 180 300, 300 280 S 520 160, 760 120" stroke="#2c3640" strokeWidth="26" fill="none" />
        <path d="M100 520 C 160 380, 260 300, 300 280" stroke="#2c3640" strokeWidth="18" fill="none" />
        <motion.path d="M 300 330 C 340 300, 420 230, 520 190 S 640 140, 690 110" stroke="#3a8bff" strokeWidth="10" fill="none" strokeLinecap="round" initial={{ pathLength: 0 } as any} animate={{ pathLength: 1 } as any} transition={{ duration: 1.4, ease: 'easeInOut' }} />
        <circle cx="690" cy="110" r="10" fill="#fff" />
        <circle cx="690" cy="110" r="5" fill="#ff3b30" />
        <g transform="translate(300 330)">
          <motion.circle r={20} fill="#3a8bff" opacity={0.25} style={{ transformBox: 'fill-box', transformOrigin: 'center' } as any} animate={{ scale: [0.7, 1.3, 0.7] }} transition={{ duration: 2, repeat: Infinity }} />
          <path d="M0 -12 L9 10 L0 5 L-9 10 Z" fill="#fff" />
        </g>
      </svg>
      <div className="map-card">
        <div className="map-eta"><b>38 min</b><span>14 mi · arrive {fmtClock(new Date(storyNow().getTime() + 38 * 60000))}</span></div>
        <div className="map-dest"><Icon name="rain" size={14} color="#9ab" /> Home · light rain</div>
        <Press className="cp-btn green" onClick={() => { arrive() }} hint="car-arrive">Arrive home</Press>
      </div>
      {tr && player.started && (
        <button className="map-np" onClick={() => tab('moments')}>
          <Art id={tr.id} size={36} />
          <span><b>{tr.title}</b><span>{tr.artist}</span></span>
          {player.playing && <EqBars size={14} />}
        </button>
      )}
    </div>
  )
}

// ---------- C9 Arrived ----------
function Arrived() {
  const drive = useStore((s) => s.drive)
  const m = useStore((s) => (s.drive.momentId ? s.moments[s.drive.momentId] : s.moments.rainy))
  const set = useStore((s) => s.set)
  const n = drive.likedOnDrive.length
  useEffect(() => {
    carSpeak((m?.title ?? '') === 'Rainy night drive' ? 'And… you’re here. I saved Rainy night drive for you.' : 'And… you’re here. Your moment is saved.')
  }, [])
  const done = (keep: boolean) => {
    const s = useStore.getState()
    if (!keep && s.player.playing) s.toggle()
    set({ carStack: keep ? [{ name: 'tab', tab: 'moments' }, { name: 'playing' }] : [{ name: 'tab', tab: 'moments' }] })
  }
  return (
    <div className="cp-screen">
      <TitleBar title={m?.title ?? 'Rainy night drive'} onBack={() => done(true)} />
      <div className="cp-arrived">
        <div className="cp-arr-l">
          <motion.span className="cp-check" initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 16, delay: 0.1 }}>
            <Icon name="check" size={30} color="#000" />
          </motion.span>
          <motion.h2 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>You’ve arrived. Moment saved.</motion.h2>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
            {m?.queue.length ?? 12} songs · 38 min{n ? ` · ${n} you liked ${n === 1 ? 'is' : 'are'} in Liked Songs, with this drive` : ''}
          </motion.p>
          <motion.div className="cp-later" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}>
            <Icon name="camera" size={22} color="#1ED760" />
            <span><b>Add a cover photo later</b><span>We’ll remind you once you’ve parked.</span></span>
          </motion.div>
        </div>
        <div className="cp-arr-r">
          <Press className="cp-play-xl" onClick={() => done(true)}><Icon name="play" size={20} color="#000" /> Keep playing</Press>
          <Press className="cp-btn wide" onClick={() => done(false)} hint="car-arrived-done">Done</Press>
        </div>
      </div>
    </div>
  )
}

export function CarPlay() {
  const stack = useStore((s) => s.carStack)
  const top = stack[stack.length - 1]
  const prevLen = useRef(stack.length)
  const dir = stack.length > prevLen.current ? 1 : stack.length < prevLen.current ? -1 : 0
  prevLen.current = stack.length
  const key = (r: CarRoute) => r.name + ('tab' in r ? r.tab : '') + ('mode' in r ? r.mode ?? '' : '')

  const body = (r: CarRoute) => {
    switch (r.name) {
      case 'tab':
        return (
          <div className="cp-screen">
            <Tabs active={r.tab} />
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={r.tab} className="cp-tabbody" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                {r.tab === 'moments' && <MomentsTab />}
                {r.tab === 'liked' && <LikedTab />}
                {r.tab === 'library' && <LibraryTab />}
                {r.tab === 'search' && <SearchTab />}
              </motion.div>
            </AnimatePresence>
          </div>
        )
      case 'listen': return <Listen mode={r.mode} />
      case 'hum': return <Hum />
      case 'ready': return <Ready />
      case 'playing': return <Playing />
      case 'shift': return <Shift />
      case 'upnext': return <UpNext />
      case 'arrived': return <Arrived />
      case 'maps': return <Maps />
    }
  }

  return (
    <div className="carplay">
      <Sidebar />
      <main className="cp-main">
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.div
            key={stack.length + key(top)}
            className="cp-layer"
            custom={dir}
            variants={{
              enter: (d: number) => ({ opacity: 0, x: d > 0 ? 40 : d < 0 ? -40 : 0 }),
              center: { opacity: 1, x: 0 },
              exit: (d: number) => ({ opacity: 0, x: d > 0 ? -40 : d < 0 ? 40 : 0 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          >
            {body(top)}
          </motion.div>
        </AnimatePresence>
        <ToastHost surface="car" bottom={0} />
      </main>
    </div>
  )
}
