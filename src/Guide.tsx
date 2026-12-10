// Coach marks: figures out the next suggested tap for each device (mirrors the
// "Tap: …" annotations in the Figma prototype) and pulses that element.
import { useEffect, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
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
  if (s.phoneSheet?.kind === 'memory') return { target: 'replay', step: 'Keep it', text: 'Words, photo, when and where. Tap Replay.' }
  if (s.phoneSheet?.kind === 'nowplaying') return { text: 'Swipe down to close · tap “Why this song”.', step: 'Hear it' }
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
      if (has(root, 'use-suggestion')) return { target: 'use-suggestion', step: 'Say it', text: 'Drafted from your phone’s signals — use it as is.' }
      if (root?.querySelector('.suggest.open')) return { text: 'Reading time, weather, CarPlay, Health and Oura…', step: 'Say it' }
      return { target: 'suggested', step: 'Say it', text: 'Tap the suggestion — or type, or hold the mic.' }
    }
    if (/I want (it|something)\s*$/i.test(d.text)) return { text: 'Finish the sentence. Pick a feeling or type your own.', step: 'Say it' }
    if (root?.querySelector('.talkbar.on')) return { text: 'Listening… tap the mic again to stop.', step: 'Say it' }
    if (!d.song) return { target: 'like-song', step: 'Say it', text: 'Underlines = what Spotify understood. Tap Like a song.' }
    if (!d.photo) return { target: 'add-photo', step: 'Say it', text: 'The song is now part of the sentence. Tap Add a photo (or play).' }
    return { target: 'play-moment', step: 'Say it', text: 'Words, photo, song and context, all in one place. Tap Play this moment.' }
  }
  const toast = s.toasts.phone
  if (toast?.action?.kind === 'view-liked') return { target: 'toast-view', step: 'Keep it', text: 'A like keeps the moment. Tap View.' }
  if (top.name === 'liked') {
    if (has(root, 'memory-mark')) return { target: 'memory-mark', step: 'Keep it', text: 'Tap the green ✦ to see how this song got here.' }
    return { text: 'Each song keeps where it came from — tap any ✦.', step: 'Keep it' }
  }
  if (top.name === 'moment') {
    const m = s.moments[top.id]
    if (!m) return { text: '', step: '' }
    if (has(root, 'darker')) return { target: 'darker', step: 'Hear it', text: 'Tuning happens while it plays. Tap Darker tonight.' }
    if (m.tune === 'last' && has(root, 'moody')) return { target: 'moody', step: 'Hear it', text: 'Tap the underlined “moody” to tune it.' }
    const first = m.queue[0]?.id
    if (first && !s.liked.some((l) => l.trackId === first) && has(root, 'like-first')) return { target: 'like-first', step: 'Keep it', text: `The queue refreshed. Tap ⊕ on ${TRACKS[first].title} to like it.` }
    return { text: 'Like a song to keep it — or steer with Not quite?', step: 'Hear it' }
  }
  if (top.name === 'home') return { target: 'create', step: 'Before you start', text: 'Tap Create (+) — or ▶ on Right now.' }
  return { text: '', step: '' }
}

function carHint(root: HTMLElement | null): Hint {
  const s = useStore.getState()
  const top = s.carStack[s.carStack.length - 1]
  switch (top.name) {
    case 'tab':
      if (s.drive.arrived) return { text: 'Moment saved. Your phone will remind you to add a cover.', step: 'After you park' }
      if (!s.drive.momentId) return { text: '', step: '' }
      return { target: 'car-maps', step: 'While it plays', text: 'Open Maps to finish the drive.' }
    case 'listen':
      if (!s.carDraft.transcript) return { text: 'Say the moment out loud, or wait for the example.', step: 'In the car' }
      return top.mode === 'shift' ? { target: 'car-done', step: 'While it plays', text: 'Tap Done.' } : { target: 'car-hum', step: 'In the car', text: 'Add a reference: tap Hum a song (or Done).' }
    case 'hum':
      if (has(root, 'car-use')) return { target: 'car-use', step: 'In the car', text: 'Choose what to match, then tap Use it.' }
      return { text: 'Hum a few seconds. Tap Stop early to see the road-noise case.', step: 'In the car' }
    case 'ready':
      return { target: 'car-say-mic', step: 'In the car', text: 'Tap the mic and say what you want to hear — or tap “read it to me”.' }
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

// Figma-style annotation: a dot on the element, a dashed leader line out of
// the device, and bare text sitting in the black space beside (or below) it.
type AnnoPos =
  | { kind: 'h'; side: 'r' | 'l'; y: number; lineX: number; lineW: number; maxW: number }
  | { kind: 'v'; x: number; lineY: number; lineH: number }
  | { kind: 'u'; x: number; lineY: number; lineH: number; tx: number; maxW: number }
  | { kind: 'scroll'; x: number; y: number }
  | { kind: 'fb'; x: number; y: number }

const LEAD = 24 // leader length outside the frame; the line never enters the screen

export function Annotation({ hint, root }: { hint: Hint; root: RefObject<HTMLElement> }) {
  const [pos, setPos] = useState<AnnoPos | null>(null)
  useEffect(() => {
    const tick = () => {
      if (!hint.text) return setPos(null)
      // The intro overlay covers the stage; annotations would float above it.
      if (document.querySelector('.intro')) return setPos(null)
      const surf = root.current?.getBoundingClientRect()
      if (!surf) return setPos(null)
      const el = hint.target ? (root.current!.querySelector(`[data-hint="${hint.target}"]`) as HTMLElement | null) : null
      if (!el || el.offsetParent === null) {
        setPos({ kind: 'fb', x: surf.left + surf.width / 2, y: surf.bottom + 34 })
        return
      }
      const r = el.getBoundingClientRect()
      const cx = r.left + r.width / 2
      // Target is scrolled below the fold: show an animated "scroll down" cue
      // under the device instead of pointing at something invisible.
      if (r.top > surf.bottom - 12) {
        const x = Math.max(surf.left + 24, Math.min(surf.right - 24, cx))
        setPos({ kind: 'scroll', x, y: surf.bottom + 14 })
        return
      }
      const cy = Math.max(surf.top + 10, Math.min(surf.bottom - 10, r.top + r.height / 2))
      // The other device (phone or dash) blocks that side of the margin, but
      // only where it actually sits at that row — e.g. the space to the
      // bottom-right of the phone, below the shorter dash, stays usable.
      const others: DOMRect[] = []
      document.querySelectorAll<HTMLElement>('.iphone, .dash').forEach((d) => {
        if (!d.contains(root.current)) others.push(d.getBoundingClientRect())
      })
      const spaceAt = (y: number, side: 'l' | 'r') => {
        let limL = 0
        let limR = window.innerWidth
        for (const o of others) {
          if (o.top - 22 > y || y > o.bottom + 22) continue
          if (o.right <= surf.left + 1) limL = Math.max(limL, o.right)
          if (o.left >= surf.right - 1) limR = Math.min(limR, o.left)
        }
        return side === 'l' ? surf.left - limL - 28 : limR - surf.right - 28
      }
      // Pointer sits on the device frame beside (or under) the target; only a
      // short leader runs out to the text, so nothing crosses screen content.
      // Side order: toward the target if it hugs an edge; otherwise the left
      // margin first. The text stays on the target's exact row.
      const nearL = cx < surf.left + surf.width / 3
      const nearR = cx > surf.right - surf.width / 3
      // A left-leaning target never annotates on the far right — when its
      // margin is blocked it goes above (top half) or below the device.
      const order: ('l' | 'r')[] = nearR ? ['r', 'l'] : nearL ? ['l'] : ['l', 'r']
      let side: 'l' | 'r' | null = null
      for (const s of order) {
        if (spaceAt(cy, s) >= 170) { side = s; break }
      }
      const x = Math.max(surf.left + 24, Math.min(surf.right - 24, cx))
      // Shorter lines, and always a breathing gap at the viewport edge.
      if (side === 'l') {
        setPos({ kind: 'h', side: 'l', y: cy, lineX: surf.left - 10 - LEAD, lineW: LEAD, maxW: Math.min(210, spaceAt(cy, 'l') - 42) })
      } else if (side === 'r') {
        setPos({ kind: 'h', side: 'r', y: cy, lineX: surf.right + 10, lineW: LEAD, maxW: Math.min(210, spaceAt(cy, 'r') - 42) })
      } else if (cy < surf.top + surf.height / 2 && surf.top > 150) {
        // Rise from the top of the frame, above the target's column. Center
        // the text in the free gap so it clears the other device and the
        // device label instead of overlaying either.
        let lo = 16
        for (const o of others) if (o.right <= surf.left + 1 && o.top < surf.top) lo = Math.max(lo, o.right + 14)
        const label = root.current!.closest('.device-col')?.querySelector('.device-label')?.getBoundingClientRect()
        const hi = label ? label.left - 14 : surf.right
        const maxW = Math.max(150, Math.min(340, hi - lo))
        const tx = Math.max(lo + maxW / 2, Math.min(hi - maxW / 2, x))
        setPos({ kind: 'u', x, lineY: surf.top - 54, lineH: 44, tx, maxW })
      } else {
        // Drop from the bottom of the frame, under the target's column.
        const lineY = surf.bottom + 10
        setPos({ kind: 'v', x, lineY, lineH: Math.max(10, Math.min(20, window.innerHeight - 44 - lineY)) })
      }
    }
    tick()
    const id = setInterval(tick, 200)
    return () => clearInterval(id)
  }, [hint, root])
  if (!pos || !hint.text) return null
  const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.3 } }
  return createPortal(
    <AnimatePresence mode="wait">
      {pos.kind === 'fb' ? (
        <motion.div key={hint.text} className="anno-fb" style={{ left: pos.x, top: pos.y }} {...fade}>
          {hint.text}
        </motion.div>
      ) : pos.kind === 'scroll' ? (
        <motion.div key={hint.text} className="anno-scroll" style={{ left: pos.x, top: pos.y }} {...fade}>
          <span className="anno-chevron" />
          <span className="anno-text">{hint.text}</span>
        </motion.div>
      ) : pos.kind === 'h' ? (
        <motion.div key={hint.text} className={'anno-h anno-h-' + pos.side} style={{ left: pos.lineX, top: pos.y, width: pos.lineW }} {...fade}>
          <span className="anno-line" />
          <span className="anno-dot" />
          <span className="anno-text" style={{ maxWidth: pos.maxW }}>{hint.text}</span>
        </motion.div>
      ) : (
        <motion.div key={hint.text} className={pos.kind === 'u' ? 'anno-u' : 'anno-v'} style={{ left: pos.x, top: pos.lineY, height: pos.lineH }} {...fade}>
          <span className="anno-line" />
          <span className="anno-dot" />
          <span className="anno-text" style={pos.kind === 'u' ? { left: pos.tx - pos.x, maxWidth: pos.maxW } : undefined}>
            {hint.text}
          </span>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
