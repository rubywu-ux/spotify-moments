// Coach marks: figures out the next suggested tap for each device (mirrors the
// "Tap: …" annotations in the Figma prototype) and pulses that element.
import { useEffect, useState, type RefObject } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore, currentTrack } from './state/store'
import { TRACKS } from './data'

type Hint = { target?: string; text: string; step: string }

function has(root: HTMLElement | null, h: string) {
  const el = root?.querySelector(`[data-hint="${h}"]`) as HTMLElement | null
  return !!el && el.offsetParent !== null
}

function phoneHint(root: HTMLElement | null): Hint {
  const s = useStore.getState()
  const top = s.phoneStack[s.phoneStack.length - 1]
  if (s.phoneLock) return { target: 'notif', step: 'Keep it', text: 'You parked. Tap the notification to finish your moment.' }
  if (s.phoneFinish) {
    const m = s.drive.momentId ? s.moments[s.drive.momentId] : s.moments.rainy
    if (root?.querySelector('.camera')) return has(root, 'use-photo') && !root.querySelector('.use.disabled') ? { target: 'use-photo', step: 'Keep it', text: 'Tap Use photo. It becomes the cover.' } : { target: 'shutter', step: 'Keep it', text: 'Tap the shutter, or pick from Photos.' }
    return m?.photo ? { target: 'finish-done', step: 'Keep it', text: 'The cover joins your words. Tap Done.' } : { target: 'take-photo', step: 'Keep it', text: 'Add a cover photo for the drive.' }
  }
  if (s.phoneSheet?.kind === 'create') return { target: 'moment-option', step: 'Say it', text: 'Tap Moment. It’s a playlist that remembers where you were.' }
  if (s.phoneSheet?.kind === 'memory') return { target: 'replay', step: 'Keep it', text: 'The meaning that stays: words, photo, when and where. Tap Replay the moment, or Done.' }
  if (s.phoneSheet?.kind === 'nowplaying') return { text: 'Swipe down to close. Tap “Why this song” to open the moment.', step: 'Hear it' }
  if (s.phoneCompose) {
    const d = s.draft
    if (root?.querySelector('.camera')) {
      if (root.querySelector('.picker')) return { text: 'Pick a photo.', step: 'Say it' }
      return has(root, 'use-photo') && !root.querySelector('.use.disabled')
        ? { target: 'use-photo', step: 'Say it', text: 'Spotify hears the mood in the photo. Tap Use photo.' }
        : { target: 'shutter', step: 'Say it', text: 'Tap the shutter to take the photo.' }
    }
    if (has(root, 'sugg-motion')) return { target: 'sugg-motion', step: 'Say it', text: 'Suggestions come from your Liked Songs. Tap Motion Sickness.' }
    if (!d.text.trim()) {
      if (has(root, 'use-suggestion')) return { target: 'use-suggestion', step: 'Say it', text: 'Spotify drafted it from 4 signals. Tap “Based on…” to adjust them, or use it as is.' }
      if (root?.querySelector('.suggest.open')) return { text: 'Reading time, weather, CarPlay, Health and Oura…', step: 'Say it' }
      return { target: 'suggested', step: 'Say it', text: 'Tap the suggestion to let Spotify read the moment, start from an idea, type, or hold the mic.' }
    }
    if (/I want (it|something)\s*$/i.test(d.text)) return { text: 'Finish the sentence. Pick a feeling or type your own.', step: 'Say it' }
    if (root?.querySelector('.talkbar.on')) return { text: 'Listening… tap the mic again to stop.', step: 'Say it' }
    if (!d.song) return { target: 'like-song', step: 'Say it', text: 'Underlines show what Spotify understood. Tap Like a song (or Play this moment).' }
    if (!d.photo) return { target: 'add-photo', step: 'Say it', text: 'The song is now part of the sentence. Tap Add a photo (or play).' }
    return { target: 'play-moment', step: 'Say it', text: 'Words, photo, song and context, all in one place. Tap Play this moment.' }
  }
  const toast = s.toasts.phone
  if (toast?.action?.kind === 'view-liked') return { target: 'toast-view', step: 'Keep it', text: 'A like keeps the moment. Tap View.' }
  if (top.name === 'liked') {
    if (has(root, 'memory-mark')) return { target: 'memory-mark', step: 'Keep it', text: 'Tap the green ✦ to see how this song got here.' }
    return { text: 'Every liked song keeps where it came from. Tap any ✦ or friend badge.', step: 'Keep it' }
  }
  if (top.name === 'moment') {
    const m = s.moments[top.id]
    if (!m) return { text: '', step: '' }
    if (has(root, 'darker')) return { target: 'darker', step: 'Hear it', text: 'Tuning happens while it plays. Tap Darker tonight.' }
    if (m.tune === 'last' && has(root, 'moody')) return { target: 'moody', step: 'Hear it', text: 'The music is the confirmation. Tap the underlined “moody” to tune it.' }
    const first = m.queue[0]?.id
    if (first && !s.liked.some((l) => l.trackId === first) && has(root, 'like-first')) return { target: 'like-first', step: 'Keep it', text: `The queue refreshed. Tap ⊕ on ${TRACKS[first].title} to like it.` }
    return { text: 'Like any song to keep it with this moment, or tap Not quite? to steer.', step: 'Hear it' }
  }
  if (top.name === 'home') return { target: 'create', step: 'Before you start', text: 'Spotify guessed a moment from the time and weather. Tap Create (+), or ▶ on Right now.' }
  return { text: '', step: '' }
}

function carHint(root: HTMLElement | null): Hint {
  const s = useStore.getState()
  const top = s.carStack[s.carStack.length - 1]
  switch (top.name) {
    case 'tab':
      if (s.drive.arrived) return { text: 'Moment saved. Your phone will remind you to add a cover.', step: 'After you park' }
      if (!s.drive.momentId) return { target: 'car-start', step: 'In the car', text: 'Start a moment by voice, hands-free.' }
      return { target: 'car-maps', step: 'While it plays', text: 'Open Maps to finish the drive.' }
    case 'listen':
      if (!s.carDraft.transcript) return { text: 'Say the moment out loud, or wait for the example.', step: 'In the car' }
      return top.mode === 'shift' ? { target: 'car-done', step: 'While it plays', text: 'Tap Done.' } : { target: 'car-hum', step: 'In the car', text: 'Add a reference: tap Hum a song (or Done).' }
    case 'hum':
      if (has(root, 'car-use')) return { target: 'car-use', step: 'In the car', text: 'Choose what to match, then tap Use it.' }
      return { text: 'Hum a few seconds. Tap Stop early to see the road-noise case.', step: 'In the car' }
    case 'ready':
      return { target: 'car-play', step: 'In the car', text: 'Everything Spotify understood, in one glance. Tap Play.' }
    case 'playing': {
      const tr = currentTrack(s.player)
      const liked = tr && s.liked.some((l) => l.trackId === tr.id)
      const m = s.player.momentId ? s.moments[s.player.momentId] : undefined
      if (!liked) return { target: 'car-like', step: 'While it plays', text: 'Tap Like. It keeps this drive with the song.' }
      if (m && m.tune === 'last') return { target: 'car-shift', step: 'While it plays', text: 'Tap Shift mood to steer what plays next.' }
      return { target: 'car-maps', step: 'After you park', text: 'Open Maps (left) to finish the drive.' }
    }
    case 'shift':
      return { target: 'car-darker', step: 'While it plays', text: 'Pick a direction, or say it.' }
    case 'maps':
      return { target: 'car-arrive', step: 'After you park', text: 'Tap Arrive home to end the drive.' }
    case 'arrived':
      return { target: 'car-arrived-done', step: 'After you park', text: 'Tap Done, then look at the phone.' }
    default:
      return { text: '', step: '' }
  }
}

export function useGuide(kind: 'phone' | 'car', root: RefObject<HTMLElement>) {
  const guide = useStore((s) => s.guide)
  const [hint, setHint] = useState<Hint>({ text: '', step: '' })
  useEffect(() => {
    let prev: Element | null = null
    const tick = () => {
      const r = root.current
      const h = kind === 'phone' ? phoneHint(r) : carHint(r)
      setHint((o) => (o.text === h.text && o.target === h.target ? o : h))
      const el = guide && h.target ? r?.querySelector(`[data-hint="${h.target}"]`) ?? null : null
      if (el !== prev) {
        prev?.classList.remove('hint-on')
        el?.classList.add('hint-on')
        prev = el
      }
    }
    tick()
    const id = setInterval(tick, 250)
    return () => {
      clearInterval(id)
      prev?.classList.remove('hint-on')
    }
  }, [guide, kind])
  return guide ? hint : { text: '', step: '' }
}

export function HintPill({ hint, width }: { hint: Hint; width: number }) {
  return (
    <div className="hint-wrap" style={{ width }}>
      <AnimatePresence mode="wait">
        {hint.text && (
          <motion.div key={hint.text} className="hint-pill" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.25 }}>
            {hint.step && <span className="hint-step">{hint.step}</span>}
            <span>{hint.text}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
