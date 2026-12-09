import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore, storyNow } from '../state/store'
import { TRACKS } from '../data'
import { Art, Press, sheetT, useStoryClock } from '../ui/common'
import { Icon } from '../ui/Icon'
import { Camera } from './Compose'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function LockScreen() {
  const time = useStoryClock()
  const set = useStore((s) => s.set)
  const drive = useStore((s) => s.drive)
  const m = useStore((s) => (s.drive.momentId ? s.moments[s.drive.momentId] : undefined))
  const d = storyNow()
  const n = drive.likedOnDrive.length
  const open = () => set({ phoneLock: false, phoneFinish: true })
  return (
    <motion.div className="lock" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -60, transition: { duration: 0.35, ease: [0.4, 0, 1, 1] } }} transition={{ duration: 0.5 }}>
      <img className="lock-wall" src="img/wallpaper.jpg" alt="" />
      <div className="lock-dim" />
      <div className="lock-clock">
        <Icon name="lock" size={16} color="#fff" />
        <div className="lock-date">{DAYS[d.getDay()]}, {MONTHS[d.getMonth()]} {d.getDate()}</div>
        <div className="lock-time">{time}</div>
      </div>
      <motion.button
        className="notif"
        data-hint="notif"
        onClick={open}
        initial={{ y: -40, opacity: 0, scale: 0.95 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ delay: 0.7, type: 'spring', stiffness: 300, damping: 24 }}
        whileTap={{ scale: 0.98 }}
      >
        <span className="notif-ic"><Icon name="note" size={18} color="#000" /></span>
        <span className="notif-txt">
          <span className="notif-top"><b>Finish “{m?.title ?? 'Rainy night drive'}”</b><span>now</span></span>
          <span className="notif-body">Add a cover photo? {n === 0 ? 'Your moment is saved.' : `The ${n === 1 ? 'song' : n + ' songs'} you liked on the drive ${n === 1 ? 'is' : 'are'} already in Liked Songs.`}</span>
        </span>
      </motion.button>
      <div className="lock-bottom">
        <span className="lock-round"><Icon name="bell" size={20} color="#fff" /></span>
        <span className="lock-swipe">Tap the notification to open</span>
        <span className="lock-round"><Icon name="camera" size={20} color="#fff" /></span>
      </div>
    </motion.div>
  )
}

export function FinishMoment() {
  const set = useStore((s) => s.set)
  const drive = useStore((s) => s.drive)
  const liked = useStore((s) => s.liked)
  const setCover = useStore((s) => s.setCover)
  const m = useStore((s) => (s.drive.momentId ? s.moments[s.drive.momentId] : s.moments.rainy))
  const [camera, setCamera] = useState(false)
  const [startPicker, setStartPicker] = useState(false)
  if (!m) return null
  const likedHere = drive.likedOnDrive.map((id) => liked.find((l) => l.trackId === id)).filter(Boolean)
  const done = () => {
    set({ phoneFinish: false, phoneStack: [{ name: 'home' }, { name: 'moment', id: m.id }] })
  }
  return (
    <motion.div className="modal finish" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%', transition: { duration: 0.28, ease: [0.4, 0, 1, 1] } }} transition={sheetT}>
      <div className="modal-top">
        <Press className="icon-btn" onClick={() => set({ phoneFinish: false })} title="Close"><Icon name="close" size={22} /></Press>
        <span className="modal-title">Finish your moment</span>
        <span style={{ width: 40 }} />
      </div>
      <div className="finish-body">
        <motion.button className={'cover-drop' + (m.photo ? ' has' : '')} onClick={() => setCamera(true)} layout data-hint="cover-drop">
          <AnimatePresence mode="wait">
            {m.photo ? (
              <motion.img key={m.photo} src={m.photo} alt="" initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6 }} />
            ) : (
              <motion.span key="ph" className="cover-ph" exit={{ opacity: 0 }}>
                <Icon name="camera" size={26} color="#fff" />
                <b>Add a cover photo</b>
                <span>It joins your description</span>
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
        <h2 className="finish-title">{m.title}</h2>
        <p className="finish-desc">driving home · moody, soft &amp; hazy · few words · 38 min</p>
        <p className="finish-made">Made by voice in the car{m.song ? `, with ${TRACKS[m.song].title}` : ''}</p>
        <div className="finish-liked-h">Liked on this drive</div>
        {likedHere.length === 0 && <p className="finish-made">No likes this time. The moment is still saved with its words, time and weather.</p>}
        {likedHere.map((l) => (
          <motion.div key={l!.trackId} className="finish-row" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}>
            <Art id={l!.trackId} size={40} />
            <span className="track-txt">
              <span className="track-t">{TRACKS[l!.trackId].title}</span>
              <span className="track-a">{TRACKS[l!.trackId].artist} · liked {l!.time}</span>
            </span>
            <Icon name="heartFill" size={16} color="#1ED760" />
          </motion.div>
        ))}
      </div>
      <div className="finish-actions">
        {m.photo ? (
          <Press className="btn-green big" onClick={done} hint="finish-done">
            <Icon name="check" size={18} color="#000" /> Done · open the moment
          </Press>
        ) : (
          <>
            <Press className="btn-green big" onClick={() => setCamera(true)} hint="take-photo"><Icon name="camera" size={18} color="#000" /> Take a photo</Press>
            <Press className="btn-outline big" onClick={() => { setStartPicker(true); setCamera(true) }}><Icon name="image" size={18} /> Choose from Photos</Press>
            <button className="text-btn" onClick={() => set({ phoneFinish: false })}>Not now</button>
          </>
        )}
      </div>
      <AnimatePresence>
        {camera && (
          <Camera
            key="cam"
            initialPicker={startPicker}
            onClose={() => { setCamera(false); setStartPicker(false) }}
            onUse={(src) => { setCover(m.id, src); setCamera(false); setStartPicker(false) }}
          />
        )}
      </AnimatePresence>
    </motion.div>
  )
}
