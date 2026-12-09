import { useLayoutEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore, currentTrack, type PhoneRoute } from '../state/store'
import { Art, EqBars, Press, Sheet, ToastHost, usePosition, useStoryClock } from '../ui/common'
import { Icon } from '../ui/Icon'
import { Home } from './Home'
import { Compose } from './Compose'
import { MomentPage } from './MomentPage'
import { LikedSongs, MemorySheet } from './Liked'
import { NowPlaying } from './NowPlaying'
import { Library, Search, MixPage } from './Library'
import { LockScreen, FinishMoment } from './AfterPark'

export function StatusBar({ dark = false }: { dark?: boolean }) {
  const time = useStoryClock()
  const c = dark ? '#000' : '#fff'
  return (
    <div className="statusbar" style={{ color: c }}>
      <span className="sb-time">{time}</span>
      <span className="sb-right">
        <svg width="18" height="12" viewBox="0 0 18 12" fill={c}><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
        <svg width="16" height="12" viewBox="0 0 16 12" fill={c}><path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3A10.3 10.3 0 0 0 8 .4C5.2.4 2.7 1.5.8 3.3L2 4.6a8.5 8.5 0 0 1 6-2.4zm0 3.6c1.3 0 2.5.5 3.4 1.3l1.2-1.3A6.7 6.7 0 0 0 8 4c-1.8 0-3.4.7-4.6 1.8l1.2 1.3c.9-.8 2.1-1.3 3.4-1.3zm0 3.6c-.6 0-1.1.2-1.5.6L8 11.6l1.5-1.6c-.4-.4-.9-.6-1.5-.6z" /></svg>
        <svg width="27" height="13" viewBox="0 0 27 13" fill="none"><rect x="0.5" y="0.5" width="23" height="12" rx="3.8" stroke={c} opacity="0.4" /><rect x="2" y="2" width="17" height="9" rx="2.5" fill={c} /><path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2z" fill={c} opacity="0.5" /></svg>
      </span>
    </div>
  )
}

export function MiniPlayer({ hint }: { hint?: string }) {
  const player = useStore((s) => s.player)
  const toggle = useStore((s) => s.toggle)
  const set = useStore((s) => s.set)
  const tr = currentTrack(player)
  const pos = usePosition()
  if (!tr) return null
  const pct = player.started ? Math.min(1, pos / tr.dur) : 0.36
  return (
    <motion.div className="mini" layout data-hint={hint} onClick={() => set({ phoneSheet: { kind: 'nowplaying' } })} initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 30 }}>
      <div className="mini-bg" style={{ background: `linear-gradient(90deg, ${tr.art[1]}55, ${tr.art[0]}cc)` }} />
      <Art id={tr.id} size={40} radius={4} />
      <div className="mini-txt">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={tr.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
            <div className="mini-title">{tr.title}</div>
            <div className="mini-sub">
              {player.playing && <EqBars size={9} />}
              <span>{tr.artist}</span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      <button className="icon-btn" onClick={(e) => e.stopPropagation()} aria-label="Devices">
        <Icon name="devices" size={20} color="#b3b3b3" />
      </button>
      <Press className="icon-btn" onClick={(e) => { e.stopPropagation(); toggle() }} title={player.playing ? 'Pause' : 'Play'}>
        <Icon name={player.playing ? 'pause' : 'play'} size={22} />
      </Press>
      <div className="mini-prog"><div style={{ width: `${pct * 100}%` }} /></div>
    </motion.div>
  )
}

function BottomNav({ active }: { active: string }) {
  const phoneTab = useStore((s) => s.phoneTab)
  const set = useStore((s) => s.set)
  const items: { key: string; label: string; icon: string; go: () => void }[] = [
    { key: 'home', label: 'Home', icon: 'home', go: () => phoneTab({ name: 'home' }) },
    { key: 'search', label: 'Search', icon: 'search', go: () => phoneTab({ name: 'search' }) },
    { key: 'library', label: 'Your Library', icon: 'library', go: () => phoneTab({ name: 'library' }) },
    { key: 'create', label: 'Create', icon: 'plus', go: () => set({ phoneSheet: { kind: 'create' } }) },
  ]
  return (
    <nav className="bnav">
      {items.map((it) => (
        <Press key={it.key} className={'bnav-item' + (active === it.key ? ' on' : '')} onClick={it.go} hint={it.key === 'create' ? 'create' : undefined}>
          <span className="bnav-ic">
            <Icon name={it.icon} size={24} />
            {it.key === 'create' && <span className="badge-new" />}
          </span>
          <span>{it.label}</span>
        </Press>
      ))}
    </nav>
  )
}

function CreateSheet() {
  const sheet = useStore((s) => s.phoneSheet)
  const set = useStore((s) => s.set)
  const toast = useStore((s) => s.toast)
  const open = sheet?.kind === 'create'
  const rows = [
    { k: 'playlist', icon: 'note', t: 'Playlist', s: 'Build a playlist with songs or episodes' },
    { k: 'blend', icon: 'blend', t: 'Blend', s: 'Combine tastes in a playlist with friends' },
    { k: 'prompted', icon: 'pencil', t: 'Prompted Playlist', s: 'Describe what you want to hear' },
    { k: 'moment', icon: 'sparkle', t: 'Moment', s: 'A playlist that remembers where you were', isNew: true },
  ]
  return (
    <Sheet open={open} onClose={() => set({ phoneSheet: null })}>
      <div className="create-sheet">
        <h3>Create</h3>
        {rows.map((r, i) => (
          <motion.button
            key={r.k}
            className={'create-row' + (r.isNew ? ' is-new' : '')}
            data-hint={r.k === 'moment' ? 'moment-option' : undefined}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 + i * 0.045, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              if (r.k === 'moment') {
                set({ phoneSheet: null, phoneCompose: true, draft: { text: '', chips: { time: true, weather: true, where: true }, extra: [], fromSignals: false } })
              } else {
                set({ phoneSheet: null })
                toast('phone', { title: `${r.t} isn’t part of this prototype`, sub: 'Try Moment — it’s new.' })
              }
            }}
          >
            <span className={'create-ic' + (r.isNew ? ' green' : '')}>
              <Icon name={r.icon} size={20} color={r.isNew ? '#000' : '#fff'} />
            </span>
            <span className="create-txt">
              <span className="create-t">
                {r.t}
                {r.isNew && <span className="pill-new">New</span>}
              </span>
              <span className="create-s">{r.s}</span>
            </span>
          </motion.button>
        ))}
      </div>
    </Sheet>
  )
}

const tabOf = (r: PhoneRoute) => (r.name === 'search' ? 'search' : r.name === 'library' || r.name === 'liked' ? 'library' : 'home')

// Spotify / iOS navigation push curve: fast start, long settle, no overshoot.
const PUSH_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1]

// Remembers each screen's scroll offset so popping back doesn't jump to the top.
const scrollMemory = new Map<string, number>()

export function Phone() {
  const stack = useStore((s) => s.phoneStack)
  const compose = useStore((s) => s.phoneCompose)
  const finish = useStore((s) => s.phoneFinish)
  const lock = useStore((s) => s.phoneLock)
  const sheet = useStore((s) => s.phoneSheet)
  const set = useStore((s) => s.set)
  const push = useStore((s) => s.phonePush)
  const started = useStore((s) => s.player.queue.length > 0)
  const top = stack[stack.length - 1]
  const prevLen = useRef(stack.length)
  const dir = stack.length > prevLen.current ? 1 : stack.length < prevLen.current ? -1 : 0
  prevLen.current = stack.length
  const showNav = top.name !== 'moment' && top.name !== 'mix'
  const routeKey = stack.map((r) => r.name + ('id' in r ? r.id : '')).join('/')

  const screenRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = screenRef.current?.querySelector<HTMLElement>('.scroll')
    if (!el) return
    el.scrollTop = scrollMemory.get(routeKey) ?? 0
    const onScroll = () => scrollMemory.set(routeKey, el.scrollTop)
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [routeKey])

  const screen = (r: PhoneRoute) => {
    switch (r.name) {
      case 'home': return <Home />
      case 'search': return <Search />
      case 'library': return <Library />
      case 'liked': return <LikedSongs />
      case 'moment': return <MomentPage id={r.id} />
      case 'mix': return <MixPage id={r.id} />
    }
  }

  return (
    <div className="phone-app">
      <div className="phone-stack">
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.div
            key={routeKey}
            ref={screenRef}
            className="phone-screen"
            custom={dir}
            variants={{
              enter: (d: number) => (d === 0 ? { opacity: 0 } : { x: d > 0 ? '100%' : '-28%', opacity: d > 0 ? 1 : 0.6, zIndex: d > 0 ? 2 : 0 }),
              center: { x: 0, opacity: 1, zIndex: 1 },
              exit: (d: number) => (d === 0 ? { opacity: 0 } : { x: d > 0 ? '-28%' : '100%', opacity: d > 0 ? 0.6 : 1, zIndex: d > 0 ? 0 : 2 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={dir === 0 ? { duration: 0.16, ease: 'easeOut' } : { duration: 0.4, ease: PUSH_EASE }}
          >
            {screen(top)}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className={'phone-bottom' + (showNav ? '' : ' no-nav')}>
        {started && <MiniPlayer />}
        {showNav && <BottomNav active={tabOf(top)} />}
      </div>

      <ToastHost
        surface="phone"
        bottom={showNav ? 152 : 96}
        onView={(kind, payload) => {
          if (kind === 'view-liked') {
            void payload
            push({ name: 'liked' })
          }
        }}
      />

      <CreateSheet />
      <MemorySheet />
      <AnimatePresence>{sheet?.kind === 'nowplaying' && <NowPlaying onClose={() => set({ phoneSheet: null })} />}</AnimatePresence>
      <AnimatePresence>{compose && <Compose key="compose" />}</AnimatePresence>
      <AnimatePresence>{finish && <FinishMoment key="finish" />}</AnimatePresence>
      <AnimatePresence>{lock && <LockScreen key="lock" />}</AnimatePresence>
      <StatusBar />
      <div className="home-indicator" />
    </div>
  )
}
