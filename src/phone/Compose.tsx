import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore, understoodIn, fmtClock, storyNow } from '../state/store'
import { LIKE_SUGGESTIONS, RAINY_SENTENCE, TRACKS } from '../data'
import { SuggestedCard, IdeaStarters, FeelingPills } from './Suggest'
import { Art, Press, RainGlass, Understood, sheetT, spring, useFrame } from '../ui/common'
import { Icon } from '../ui/Icon'
import { MicMeter, listen, hasSpeech, typeOut } from '../audio/mic'
import { engine } from '../audio/engine'

const PHOTOS: { src: string; heard: string[] }[] = [
  { src: 'img/rain.jpg', heard: ['rain on glass', 'night', 'city lights'] },
  { src: 'img/cat-window.jpg', heard: ['soft light', 'lace', 'quiet morning'] },
  { src: 'img/cooking.jpg', heard: ['kitchen', 'warm', 'fresh herbs'] },
  { src: 'img/notebook.jpg', heard: ['desk', 'focus', 'pen on paper'] },
  { src: 'img/drinks.jpg', heard: ['cranberries', 'sparkle', 'friends'] },
  { src: 'img/wallpaper.jpg', heard: ['amber', 'glow', 'glass'] },
]

export { Camera }

export function Compose() {
  const draft = useStore((s) => s.draft)
  const set = useStore((s) => s.set)
  const [songMode, setSongMode] = useState(false)
  const [camera, setCamera] = useState(false)
  const [listening, setListening] = useState(false)
  const [focused, setFocused] = useState(false)
  const taRef = useRef<HTMLTextAreaElement>(null)
  const cancelType = useRef<() => void>()
  const text = draft.text
  const setText = (t: string) => useStore.setState((s) => ({ draft: { ...s.draft, text: t } }))
  const phrases = useMemo(() => understoodIn(text), [text])
  const songQuery = songMode ? (text.match(/Like ([^.]*)$/i)?.[1] ?? '') : ''
  const suggestions = LIKE_SUGGESTIONS.filter((s) => {
    const tr = TRACKS[s.id]
    const q = songQuery.trim().toLowerCase()
    return !q || tr.title.toLowerCase().includes(q) || tr.artist.toLowerCase().includes(q)
  }).slice(0, 3)

  useEffect(() => () => cancelType.current?.(), [])

  const close = () => set({ phoneCompose: false })

  const autoType = (full: string) => {
    cancelType.current?.()
    cancelType.current = typeOut(full, setText, 52)
  }

  const enterSongMode = () => {
    let t = text.replace(/\s*Like [^.]*\.?\s*$/i, '').trimEnd()
    if (!t) t = RAINY_SENTENCE
    setText(t + (t.endsWith('.') ? ' ' : '. ') + 'Like ')
    useStore.setState((s) => ({ draft: { ...s.draft, song: undefined } }))
    setSongMode(true)
    setTimeout(() => {
      const ta = taRef.current
      if (ta) {
        ta.focus({ preventScroll: true })
        ta.setSelectionRange(ta.value.length, ta.value.length)
      }
    }, 50)
  }
  const pickSong = (id: string) => {
    const tr = TRACKS[id]
    const t = text.replace(/Like [^.]*$/i, `Like ${tr.title}.`)
    useStore.setState((s) => ({ draft: { ...s.draft, text: t, song: id } }))
    setSongMode(false)
    taRef.current?.blur()
    engine.earcon('like')
  }
  const removeSong = () => {
    const t = text.replace(/\s*Like [^.]*\.?\s*$/i, '')
    useStore.setState((s) => ({ draft: { ...s.draft, text: t, song: undefined } }))
  }

  const play = () => {
    const s = useStore.getState()
    if (!s.draft.text.trim()) set({ draft: { ...s.draft, text: RAINY_SENTENCE } })
    const id = useStore.getState().createFromDraft()
    useStore.getState().playMoment(id)
    set({ phoneCompose: false, phoneStack: [{ name: 'home' }, { name: 'moment', id }] })
  }

  const hasText = text.trim().length > 0
  const wantsFeeling = /I want (it|something)\s*$/i.test(text)
  const now = fmtClock(storyNow())

  return (
    <motion.div className="modal compose" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%', transition: { duration: 0.28, ease: [0.4, 0, 1, 1] } }} transition={sheetT}>
      <div className="modal-top">
        <Press className="icon-btn" onClick={close} title="Close"><Icon name="close" size={22} /></Press>
        <span className="modal-title">New moment</span>
        <span style={{ width: 40 }} />
      </div>

      <div className="compose-body" onClick={() => !focused && !songMode && taRef.current?.focus()}>
        <div className={'sentence' + (songMode ? ' song-mode' : '')} data-hint="textarea">
          <div className="sentence-mirror" aria-hidden>
            {text ? (
              songMode ? (
                <>
                  <Understood text={text.replace(/Like [^.]*$/i, '')} phrases={phrases} />
                  <span className="u-song-typing">{text.match(/Like [^.]*$/i)?.[0]}</span>
                </>
              ) : (
                <Understood text={text} phrases={phrases} song={draft.song} />
              )
            ) : (
              <span className="placeholder">What’s the moment?</span>
            )}
            {'​'}
          </div>
          <textarea
            ref={taRef}
            value={text}
            spellCheck={false}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => {
              cancelType.current?.()
              const v = e.target.value
              setText(v)
              if (songMode && !/Like [^.]*$/i.test(v)) setSongMode(false)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                if (songMode && suggestions[0]) pickSong(suggestions[0].id)
                else taRef.current?.blur()
              }
            }}
            aria-label="Describe the moment"
          />
        </div>

        <AnimatePresence initial={false}>
          {!hasText && (
            <motion.div key="start" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0, transition: { duration: 0.2 } }}>
              <SuggestedCard onUse={(t) => autoType(t)} />
              <IdeaStarters onPick={(t) => { autoType(t); setTimeout(() => taRef.current?.focus(), 60) }} />
            </motion.div>
          )}
          {hasText && !songMode && wantsFeeling && (
            <FeelingPills key="feel" onPick={(w) => { setText(text.replace(/\s*$/, ' ') + w + '. '); taRef.current?.focus() }} />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {songMode && (
            <motion.div className="sugg" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.25 }}>
              <p className="hint-line">Underlined is what Spotify understood. Tap any underline to change what it means.</p>
              <div className="sugg-card">
                <div className="sugg-h">From your Liked Songs</div>
                <AnimatePresence initial={false}>
                  {suggestions.map((sg, i) => {
                    const tr = TRACKS[sg.id]
                    return (
                      <motion.button key={sg.id} layout className={'sugg-row' + (i === 0 ? ' first' : '')} data-hint={sg.id === 'motion' ? 'sugg-motion' : undefined} onMouseDown={(e) => e.preventDefault()} onClick={() => pickSong(sg.id)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        <Art id={sg.id} size={36} />
                        <span className="sugg-txt">
                          <span className="sugg-t">{tr.title}</span>
                          <span className="sugg-a">{tr.artist}</span>
                          <span className="sugg-c">{sg.context}</span>
                        </span>
                      </motion.button>
                    )
                  })}
                </AnimatePresence>
                {suggestions.length === 0 && <div className="sugg-empty">No match in Liked Songs. Keep typing to search everything.</div>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!songMode && (draft.song || draft.photo) && (
          <motion.div className="chip-row" layout>
            {draft.photo && (
              <motion.span className="chip chip-token" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={spring}>
                <img src={draft.photo} alt="" className="chip-thumb" /> Your photo
                <button className="chip-x" onClick={(e) => { e.stopPropagation(); useStore.setState((s) => ({ draft: { ...s.draft, photo: undefined } })) }}>×</button>
              </motion.span>
            )}
            {draft.song && (
              <motion.span className="chip chip-token" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={spring}>
                <Icon name="note" size={13} color="#1ED760" /> {TRACKS[draft.song].title}
                <button className="chip-x" onClick={(e) => { e.stopPropagation(); removeSong() }}>×</button>
              </motion.span>
            )}
          </motion.div>
        )}

        {!songMode && hasText && (
          <motion.div className="chip-row ctx" layout>
            <AnimatePresence>
              {(draft.extra ?? []).map((x) => (
                <CtxChip key={x} label={x} onX={() => useStore.setState((s) => ({ draft: { ...s.draft, extra: (s.draft.extra ?? []).filter((e) => e !== x) } }))} />
              ))}
              {draft.chips.time && <CtxChip key="t" label={now} onX={() => useStore.setState((s) => ({ draft: { ...s.draft, chips: { ...s.draft.chips, time: false } } }))} />}
              {draft.chips.weather && <CtxChip key="w" label="Raining" onX={() => useStore.setState((s) => ({ draft: { ...s.draft, chips: { ...s.draft.chips, weather: false } } }))} />}
              {draft.chips.where && <CtxChip key="c" label="In your car" onX={() => useStore.setState((s) => ({ draft: { ...s.draft, chips: { ...s.draft.chips, where: false } } }))} />}
            </AnimatePresence>
          </motion.div>
        )}
        {!songMode && hasText && phrases.length > 0 && !draft.song && !draft.photo && (
          <motion.p className="hint-line" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
            {draft.fromSignals ? 'Drafted from your phone. Edit anything. ' : ''}Underlined is what Spotify understood. Add a song or a photo if you want, or just play it.
          </motion.p>
        )}
      </div>

      <div className="compose-bottom">
        {!songMode && (
          <div className="two-btn">
            <Press className="btn-outline" onClick={() => setCamera(true)} hint="add-photo">
              <Icon name="camera" size={17} /> {draft.photo ? 'Change photo' : 'Add a photo'}
            </Press>
            <Press className="btn-outline" onClick={enterSongMode} hint="like-song">
              <Icon name="note" size={17} /> {draft.song ? 'Change song' : 'Like a song'}
            </Press>
          </div>
        )}
        <AnimatePresence mode="wait" initial={false}>
          {hasText && !listening ? (
            <motion.div key="play" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <Press className="btn-green big" onClick={play} hint="play-moment">Play this moment</Press>
            </motion.div>
          ) : (
            <motion.div key="talk" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <TalkBar listening={listening} setListening={setListening} onText={(t) => setText(t)} onFocusType={() => taRef.current?.focus()} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>{camera && <Camera onClose={() => setCamera(false)} onUse={(src) => { useStore.setState((s) => ({ draft: { ...s.draft, photo: src } })); setCamera(false) }} />}</AnimatePresence>
    </motion.div>
  )
}

function CtxChip({ label, onX }: { label: string; onX: () => void }) {
  return (
    <motion.span className="chip chip-ctx" layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6, width: 0, padding: 0, margin: 0 }} transition={{ duration: 0.22 }}>
      {label}
      <button className="chip-x" onClick={(e) => { e.stopPropagation(); onX() }} aria-label={`Remove ${label}`}>×</button>
    </motion.span>
  )
}

function TalkBar({ listening, setListening, onText, onFocusType }: { listening: boolean; setListening: (b: boolean) => void; onText: (t: string) => void; onFocusType: () => void }) {
  const mic = useRef<MicMeter>()
  const rec = useRef<{ stop(): void }>()
  const downAt = useRef(0)
  const bars = useRef<HTMLDivElement>(null)
  const got = useRef('')
  const fallbackCancel = useRef<() => void>()

  useFrame(() => {
    if (!bars.current) return
    const lvl = mic.current?.ok ? mic.current.level() : 0.25 + 0.25 * Math.sin(performance.now() / 120)
    const kids = bars.current.children
    for (let i = 0; i < kids.length; i++) {
      const v = Math.max(0.12, Math.min(1, lvl * (0.6 + Math.sin(performance.now() / 90 + i * 0.9) * 0.4 + Math.random() * 0.3)))
      ;(kids[i] as HTMLElement).style.transform = `scaleY(${v})`
    }
  }, listening)

  const start = async () => {
    if (listening) return
    got.current = ''
    setListening(true)
    engine.earcon('listen')
    engine.duck(true)
    mic.current = new MicMeter()
    mic.current.start()
    if (hasSpeech()) {
      rec.current = listen({
        onText: (t) => {
          got.current = t
          onText(t)
        },
        onEnd: () => {},
      })
    } else {
      fallbackCancel.current = typeOut(RAINY_SENTENCE, (t) => {
        got.current = t
        onText(t)
      }, 30)
    }
  }
  const stop = () => {
    if (!listening) return
    setListening(false)
    engine.earcon('done')
    engine.duck(false)
    rec.current?.stop()
    mic.current?.stop()
    if (!hasSpeech()) {
      // let the scripted transcript finish
    } else if (!got.current) {
      // nothing recognised — fall back to the example so the flow continues
      fallbackCancel.current = typeOut(RAINY_SENTENCE, onText, 60)
    }
  }

  return (
    <div className={'talkbar' + (listening ? ' on' : '')}>
      <motion.button
        className="mic-btn"
        data-hint="mic"
        onPointerDown={(e) => {
          e.preventDefault()
          downAt.current = Date.now()
          if (listening) stop()
          else start()
        }}
        onPointerUp={() => {
          if (listening && Date.now() - downAt.current > 450) stop()
        }}
        whileTap={{ scale: 0.92 }}
        aria-label="Hold to talk"
      >
        <Icon name="mic" size={18} color={listening ? '#000' : '#fff'} />
      </motion.button>
      {listening ? (
        <div className="talk-live">
          <div className="talk-bars" ref={bars}>
            {Array.from({ length: 28 }).map((_, i) => <span key={i} />)}
          </div>
          <span className="talk-label">Listening… tap to stop</span>
        </div>
      ) : (
        <button className="talk-ph" onClick={onFocusType}>Hold to talk, or type</button>
      )}
      <span className="talk-send"><Icon name="chevron" size={16} color="#777" /></span>
    </div>
  )
}

function Camera({ onClose, onUse, initialPicker = false }: { onClose: () => void; onUse: (src: string) => void; initialPicker?: boolean }) {
  const [photo, setPhoto] = useState(PHOTOS[0])
  const [shot, setShot] = useState(false)
  const [flash, setFlash] = useState(false)
  const [heard, setHeard] = useState(0)
  const [picker, setPicker] = useState(initialPicker)

  useEffect(() => {
    if (!shot) {
      setHeard(0)
      return
    }
    const ids = [450, 800, 1150].map((ms, i) => setTimeout(() => setHeard(i + 1), ms))
    return () => ids.forEach(clearTimeout)
  }, [shot, photo])

  const capture = () => {
    setFlash(true)
    setTimeout(() => setFlash(false), 180)
    setShot(true)
    if (navigator.vibrate) navigator.vibrate(8)
  }

  return (
    <motion.div className="modal camera" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.02 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
      <div className="modal-top">
        <Press className="icon-btn" onClick={shot ? () => setShot(false) : onClose} title={shot ? 'Retake' : 'Close'}>
          <Icon name={shot ? 'back' : 'close'} size={22} />
        </Press>
        <span className="modal-title">Add a photo</span>
        <span style={{ width: 40 }} />
      </div>
      <div className="viewfinder">
        <AnimatePresence mode="popLayout">
          <motion.img key={photo.src} src={photo.src} alt="" initial={{ opacity: 0, scale: 1.05 }} animate={{ opacity: 1, scale: shot ? 1 : 1.03 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} />
        </AnimatePresence>
        {photo.src === 'img/rain.jpg' && !shot && <RainGlass intensity={1.2} />}
        {!shot && <motion.div className="focus-box" animate={{ scale: [1.2, 1, 1, 1], opacity: [0, 1, 1, 0.5] }} transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 2.2 }} />}
        {shot && heard < 3 && (
          <motion.div className="scan" initial={{ top: '0%' }} animate={{ top: ['0%', '100%', '0%'] }} transition={{ duration: 1.4, ease: 'easeInOut' }} />
        )}
        <AnimatePresence>{flash && <motion.div className="flash" initial={{ opacity: 1 }} animate={{ opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} />}</AnimatePresence>
      </div>
      <div className="heard-row">
        {shot ? (
          <>
            {photo.heard.slice(0, heard).map((h) => (
              <motion.span key={h} className="chip chip-heard" initial={{ opacity: 0, y: 8, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={spring}>
                <Icon name="sparkle" size={11} color="#1ED760" /> {h}
              </motion.span>
            ))}
            {heard < 3 && <span className="heard-wait">Listening to your photo…</span>}
          </>
        ) : (
          <span className="heard-wait">Spotify hears the mood in your photo. It becomes the cover.</span>
        )}
      </div>
      <div className="shutter-row">
        <button className="photos-btn" onClick={() => setPicker(true)}>
          <Icon name="image" size={18} /> Photos
        </button>
        <motion.button className="shutter" onClick={capture} whileTap={{ scale: 0.9 }} data-hint="shutter" aria-label="Take photo">
          <span />
        </motion.button>
        <Press className={'btn-green use' + (shot && heard >= 3 ? '' : ' disabled')} onClick={() => (shot ? onUse(photo.src) : capture())} hint="use-photo">
          Use photo
        </Press>
      </div>
      <AnimatePresence>
        {picker && (
          <motion.div className="picker" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%', transition: { duration: 0.26, ease: [0.4, 0, 1, 1] } }} transition={sheetT}>
            <div className="picker-top">
              <span>Recents</span>
              <button onClick={() => setPicker(false)}>Cancel</button>
            </div>
            <div className="picker-grid">
              {PHOTOS.map((p) => (
                <motion.button key={p.src} whileTap={{ scale: 0.95 }} onClick={() => { setPhoto(p); setPicker(false); setShot(true) }}>
                  <img src={p.src} alt="" />
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
