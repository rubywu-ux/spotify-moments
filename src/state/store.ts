import { create } from 'zustand'
import {
  TRACKS, RAINY_QUEUES, LONGER_EXTRA, SEED_MOMENTS, SEED_LIKED, RAINY_SENTENCE, VOICE_SENTENCE, UNDERSTOOD_PHRASES, TUNE_LABEL, longerTitle, queueFromDescription,
  type Moment, type QueueItem, type TuneKey, type LikedEntry, type Track,
} from '../data'
import { engine } from '../audio/engine'

export type Surface = 'phone' | 'car'
export type PhoneRoute =
  | { name: 'home' } | { name: 'search' } | { name: 'library' } | { name: 'liked' }
  | { name: 'moment'; id: string } | { name: 'mix'; id: string }
export type CarRoute =
  | { name: 'tab'; tab: 'moments' | 'liked' | 'library' | 'search' }
  | { name: 'listen'; mode?: 'new' | 'shift' } | { name: 'hum' } | { name: 'ready' } | { name: 'playing' }
  | { name: 'shift' } | { name: 'upnext' } | { name: 'arrived' } | { name: 'maps' }

export interface Toast {
  id: number
  title: string
  sub?: string
  action?: { label: string; kind: 'undo-like' | 'undo-tune' | 'view-liked' | 'view-moment' }
  payload?: any
  icon?: 'check' | 'heart' | 'sparkle'
}

export interface Draft {
  text: string
  song?: string
  photo?: string
  chips: { time: boolean; weather: boolean; where: boolean }
  extra?: string[] // extra context picked up from the phone (Health, Oura…)
  fromSignals?: boolean
}

export interface Player {
  queue: QueueItem[]
  index: number
  playing: boolean
  momentId?: string
  contextTitle: string
  started: boolean
}

// Story clock: the scenario starts Wed, Dec 3, 11:42 pm and runs in real time from launch.
// Arriving home skips the 38-minute drive, so the lock screen reads Thursday, just after midnight.
const STORY_BASE = new Date(2025, 11, 3, 23, 42, 0).getTime()
let realStart = Date.now()
let storySkip = 0
export const storyNow = () => new Date(STORY_BASE + storySkip + (Date.now() - realStart))
export const fmtClock = (d: Date, ampm = true) => {
  let h = d.getHours() % 12
  if (h === 0) h = 12
  const m = String(d.getMinutes()).padStart(2, '0')
  return ampm ? `${h}:${m} ${d.getHours() >= 12 ? 'pm' : 'am'}` : `${h}:${m}`
}

const rainyMomentFrom = (over: Partial<Moment>): Moment => ({
  id: 'rainy',
  title: 'Rainy night drive',
  sentence: RAINY_SENTENCE,
  short: 'driving home · moody, soft & hazy',
  photo: 'img/rain.jpg',
  song: 'motion',
  context: { time: '11:42 pm', weather: 'Raining', where: 'In your car' },
  tune: 'last',
  saved: false,
  createdBy: 'phone',
  date: 'Tonight',
  queue: RAINY_QUEUES.last,
  understood: [],
  ...over,
})

export function understoodIn(text: string) {
  const found: string[] = []
  for (const p of UNDERSTOOD_PHRASES) {
    if (text.toLowerCase().includes(p.toLowerCase()) && !found.some((f) => f.toLowerCase().includes(p.toLowerCase()))) found.push(p)
  }
  return found
}

function titleFor(text: string, photo?: string) {
  const s = text.toLowerCase()
  if ((s.includes('rain') || photo === 'img/rain.jpg') && (s.includes('driv') || s.includes('car'))) return 'Rainy night drive'
  if (s.includes('drive') || s.includes('driving')) return 'Late drive home'
  if (s.includes('rain')) return 'Rainy walk'
  if (s.includes('sleep')) return 'Can’t sleep'
  if (s.includes('cook')) return 'Cooking for friends'
  if (s.includes('study') || s.includes('focus')) return 'Lock in'
  const w = text.trim().split(/[.,!]/)[0].split(' ').slice(0, 4).join(' ')
  return w ? w[0].toUpperCase() + w.slice(1) : 'Tonight'
}

function queueFor(text: string, tune: TuneKey): QueueItem[] {
  const s = text.toLowerCase()
  if (s.includes('cook') || s.includes('upbeat') || s.includes('party')) return SEED_MOMENTS[2].queue
  if (s.includes('study') || s.includes('focus') || s.includes('lo-fi')) return SEED_MOMENTS[0].queue
  if (s.includes('sleep')) return RAINY_QUEUES.fewer
  if (s.includes('happy') || s.includes('sunny')) return RAINY_QUEUES.lighter
  // The scripted demo sentences keep their hand-curated queue; anything else the
  // user says is matched against the library by how it sounds.
  const scripted = text.trim() === RAINY_SENTENCE || text.trim() === VOICE_SENTENCE || !text.trim()
  if (!scripted) {
    const d = queueFromDescription(text)
    if (d) return d.queue
  }
  return tune === 'longer' ? [...RAINY_QUEUES.last, ...LONGER_EXTRA] : RAINY_QUEUES[tune]
}

function shortFor(text: string) {
  const u = understoodIn(text).map((x) => x.toLowerCase())
  const doing = u.find((x) => /driv|walk|cook|study|sleep/.test(x)) || 'tonight'
  const feel = u.filter((x) => !/driv|walk|cook|study|sleep|shift/.test(x)).slice(0, 2).join(', ') || 'your mood'
  return `${doing} · ${feel}`
}

interface State {
  device: 'both' | 'phone' | 'car'
  guide: boolean
  carVoice: boolean
  moments: Record<string, Moment>
  momentOrder: string[]
  liked: LikedEntry[]
  player: Player
  phoneStack: PhoneRoute[]
  phoneSheet: null | { kind: 'create' } | { kind: 'memory'; trackId: string } | { kind: 'nowplaying' }
  phoneCompose: boolean
  phoneCamera: boolean
  phoneFinish: boolean
  phoneLock: boolean
  draft: Draft
  carStack: CarRoute[]
  carDraft: { transcript: string; song?: string; match: { mood: boolean; voice: boolean; tempo: boolean } }
  drive: { momentId?: string; arrived: boolean; likedOnDrive: string[] }
  toasts: Partial<Record<Surface, Toast>>
  lastTune?: { momentId: string; prev: TuneKey; prevQueue: QueueItem[] }

  set: (p: Partial<State>) => void
  reset: () => void
  // nav
  phonePush: (r: PhoneRoute) => void
  phonePop: () => void
  phoneTab: (r: PhoneRoute) => void
  carPush: (r: CarRoute) => void
  carPop: () => void
  carTab: (tab: 'moments' | 'liked' | 'library' | 'search') => void
  carReplace: (r: CarRoute) => void
  // playback
  playQueue: (queue: QueueItem[], index: number, ctx: { momentId?: string; title: string }) => void
  playMoment: (id: string, index?: number) => void
  toggle: () => void
  next: () => void
  prev: () => void
  // moments
  createFromDraft: () => string
  createFromVoice: () => string
  tune: (momentId: string, key: TuneKey, surface: Surface) => void
  undoTune: (surface: Surface) => void
  toggleSaved: (id: string) => void
  renameMoment: (id: string, title: string) => void
  setCover: (id: string, photo: string) => void
  // likes
  isLiked: (trackId: string) => boolean
  toggleLike: (trackId: string, surface: Surface) => void
  setNote: (trackId: string, note: string) => void
  toast: (s: Surface, t: Omit<Toast, 'id'>) => void
  dismissToast: (s: Surface) => void
  arrive: () => void
}

const initial = () => ({
  moments: Object.fromEntries(SEED_MOMENTS.map((m) => [m.id, m])) as Record<string, Moment>,
  momentOrder: SEED_MOMENTS.map((m) => m.id),
  liked: SEED_LIKED.map((x) => ({ ...x })),
  player: { queue: SEED_MOMENTS[0].queue, index: 0, playing: false, contextTitle: '', started: false } as Player,
  phoneStack: [{ name: 'home' }] as PhoneRoute[],
  phoneSheet: null,
  phoneCompose: false,
  phoneCamera: false,
  phoneFinish: false,
  phoneLock: false,
  draft: { text: '', chips: { time: true, weather: true, where: true } } as Draft,
  carStack: [{ name: 'tab', tab: 'moments' }] as CarRoute[],
  carDraft: { transcript: '', match: { mood: true, voice: true, tempo: false } },
  drive: { arrived: false, likedOnDrive: [] as string[] },
  toasts: {},
  lastTune: undefined,
})

let toastSeq = 1
const toastTimers: Partial<Record<Surface, number>> = {}

export const useStore = create<State>((set, get) => ({
  device: 'both',
  guide: true,
  carVoice: true,
  ...initial(),

  set: (p) => set(p),
  reset: () => {
    engine.pause()
    engine.setRain(false)
    realStart = Date.now()
    storySkip = 0
    set(initial())
    // the "Right now" mini player starts on Motion Sickness, paused, like in B01
    const s = get()
    set({ player: { ...s.player, queue: [{ id: 'motion', why: '' }], index: 0, playing: false, contextTitle: 'Liked Songs', started: false } })
  },

  phonePush: (r) => set((s) => ({ phoneStack: [...s.phoneStack, r], phoneSheet: null })),
  phonePop: () => set((s) => ({ phoneStack: s.phoneStack.length > 1 ? s.phoneStack.slice(0, -1) : s.phoneStack })),
  phoneTab: (r) => set({ phoneStack: [r], phoneSheet: null }),
  carPush: (r) => set((s) => ({ carStack: [...s.carStack, r] })),
  carPop: () => set((s) => ({ carStack: s.carStack.length > 1 ? s.carStack.slice(0, -1) : s.carStack })),
  carTab: (tab) => set({ carStack: [{ name: 'tab', tab }] }),
  carReplace: (r) => set((s) => ({ carStack: [...s.carStack.slice(0, -1), r] })),

  playQueue: (queue, index, ctx) => {
    const tr = TRACKS[queue[index].id]
    engine.playTrack(tr, 0, true)
    // No ambience bed under real recordings — the synthetic rain noise reads as hiss.
    engine.setRain(false)
    set({ player: { queue, index, playing: true, momentId: ctx.momentId, contextTitle: ctx.title, started: true } })
  },
  playMoment: (id, index = 0) => {
    const m = get().moments[id]
    if (!m) return
    get().playQueue(m.queue, index, { momentId: id, title: m.title })
  },
  toggle: () => {
    const p = get().player
    if (!p.started) {
      get().playQueue(p.queue, p.index, { momentId: p.momentId, title: p.contextTitle })
      return
    }
    if (p.playing) engine.pause()
    else engine.resume()
    set({ player: { ...p, playing: !p.playing } })
  },
  next: () => {
    const p = get().player
    const i = (p.index + 1) % p.queue.length
    engine.playTrack(TRACKS[p.queue[i].id], 0, p.playing || !p.started)
    set({ player: { ...p, index: i, playing: true, started: true } })
  },
  prev: () => {
    const p = get().player
    if (engine.position > 4) {
      engine.seek(0)
      return
    }
    const i = (p.index - 1 + p.queue.length) % p.queue.length
    engine.playTrack(TRACKS[p.queue[i].id], 0, true)
    set({ player: { ...p, index: i, playing: true, started: true } })
  },

  createFromDraft: () => {
    const d = get().draft
    const text = d.text.trim() || RAINY_SENTENCE
    const isRainy = /rain/i.test(text) && /driv|car|home/i.test(text)
    const id = isRainy ? 'rainy' : `m${Date.now()}`
    const now = fmtClock(storyNow())
    const m = rainyMomentFrom({
      id,
      title: titleFor(text, d.photo),
      sentence: text,
      short: isRainy ? 'driving home · moody, soft & hazy' : shortFor(text),
      photo: d.photo ?? (isRainy ? undefined : undefined),
      song: d.song,
      context: {
        time: d.chips.time ? now : '',
        weather: d.chips.weather ? 'Raining' : '',
        where: d.chips.where ? 'In your car' : '',
        extra: d.extra ?? [],
      },
      createdBy: 'phone',
      queue: queueFor(text, 'last'),
      understood: understoodIn(text),
    })
    set((s) => ({ moments: { ...s.moments, [id]: m }, momentOrder: s.momentOrder.includes(id) ? s.momentOrder : [id, ...s.momentOrder] }))
    return id
  },
  createFromVoice: () => {
    const cd = get().carDraft
    const text = cd.transcript || 'Something moody for the drive home. Not too many words.'
    const m = rainyMomentFrom({
      id: 'rainy',
      sentence: text,
      short: 'driving home · moody, soft & hazy',
      photo: undefined,
      song: cd.song,
      createdBy: 'voice',
      context: { time: fmtClock(storyNow()), weather: 'Raining', where: 'Driving home' },
      queue: queueFor(text, 'last'),
      understood: understoodIn(text),
    })
    set((s) => ({
      moments: { ...s.moments, rainy: m },
      momentOrder: s.momentOrder.includes('rainy') ? s.momentOrder : ['rainy', ...s.momentOrder],
      drive: { momentId: 'rainy', arrived: false, likedOnDrive: [] },
    }))
    return 'rainy'
  },
  tune: (momentId, key, surface) => {
    const s = get()
    const m = s.moments[momentId]
    if (!m) return
    const base = m.id === 'rainy' || m.queue === RAINY_QUEUES[m.tune as Exclude<TuneKey, 'longer'>]
    let queue: QueueItem[]
    if (key === 'longer') {
      // Extend with the 4 unused tracks that sound closest to this queue's vibe,
      // so "Keep it going" on a soft study mix stays soft.
      const have = new Set(m.queue.map((q) => q.id))
      const cur = m.queue.map((q) => TRACKS[q.id]).filter(Boolean)
      const avg = (f: (t: Track) => number) => cur.reduce((a, t) => a + f(t), 0) / Math.max(1, cur.length)
      const [b0, k0, v0] = [avg((t) => t.bright), avg((t) => t.beat), avg((t) => t.voice)]
      const extras = Object.values(TRACKS)
        .filter((t) => !have.has(t.id) && t.file)
        .sort((a, b) => (Math.abs(a.bright - b0) + 0.6 * Math.abs(a.beat - k0) + 0.4 * Math.abs(a.voice - v0)) - (Math.abs(b.bright - b0) + 0.6 * Math.abs(b.beat - k0) + 0.4 * Math.abs(b.voice - v0)))
        .slice(0, 4)
        .map((t) => ({ id: t.id, why: 'keeping it going · 20 min' }))
      queue = [...m.queue, ...extras]
    }
    else if (base) queue = RAINY_QUEUES[key]
    else {
      // other moments: re-rank their own songs by how they sound
      const orig = SEED_MOMENTS.find((x) => x.id === m.id)?.queue ?? m.queue
      const score = (q: QueueItem) => {
        const tr = TRACKS[q.id]
        if (key === 'darker') return tr.bright + tr.bpm / 300
        if (key === 'lighter') return -(tr.bright + tr.bpm / 300)
        if (key === 'fewer') return tr.voice
        if (key === 'voice') return -tr.voice
        return 0
      }
      queue = key === 'last' ? orig : [...orig].sort((a, b) => score(a) - score(b))
    }
    const lastTune = { momentId, prev: m.tune, prevQueue: m.queue }
    const nm = { ...m, tune: key, queue }
    set({ moments: { ...s.moments, [momentId]: nm }, lastTune })
    const p = get().player
    if (p.momentId === momentId) {
      if (key === 'longer') {
        set({ player: { ...p, queue } })
      } else {
        // queue refreshes in place: the new first song starts with a crossfade
        engine.playTrack(TRACKS[queue[0].id], 0, true)
        set({ player: { ...p, queue, index: 0, playing: true, started: true } })
      }
    }
    engine.earcon('tune')
    const lbl = TUNE_LABEL[key]
    get().toast(surface, {
      title: key === 'longer' ? longerTitle(nm) : lbl.title,
      sub: key === 'longer' ? '+4 songs · keeps going 20 min' : `“moody” · ${lbl.sub}`,
      action: { label: 'Undo', kind: 'undo-tune' },
      icon: 'check',
    })
  },
  undoTune: (surface) => {
    const lt = get().lastTune
    if (!lt) return
    const s = get()
    const m = s.moments[lt.momentId]
    set({ moments: { ...s.moments, [lt.momentId]: { ...m, tune: lt.prev, queue: lt.prevQueue } }, lastTune: undefined })
    const p = get().player
    if (p.momentId === lt.momentId) {
      engine.playTrack(TRACKS[lt.prevQueue[0].id], 0, true)
      set({ player: { ...p, queue: lt.prevQueue, index: 0, playing: true } })
    }
    get().dismissToast(surface)
  },
  toggleSaved: (id) => {
    const m = get().moments[id]
    set((s) => ({ moments: { ...s.moments, [id]: { ...m, saved: !m.saved } } }))
    if (!m.saved) get().toast('phone', { title: 'Saved to Your moments', sub: m.title, icon: 'check' })
  },
  renameMoment: (id, title) => set((s) => ({ moments: { ...s.moments, [id]: { ...s.moments[id], title } } })),
  setCover: (id, photo) => set((s) => ({
    moments: { ...s.moments, [id]: { ...s.moments[id], photo } },
    liked: s.liked.map((l) => (l.momentId === id ? { ...l, photo } : l)),
  })),

  isLiked: (trackId) => get().liked.some((l) => l.trackId === trackId),
  toggleLike: (trackId, surface) => {
    const s = get()
    const existing = s.liked.find((l) => l.trackId === trackId)
    if (existing) {
      set({ liked: s.liked.filter((l) => l.trackId !== trackId), drive: { ...s.drive, likedOnDrive: s.drive.likedOnDrive.filter((x) => x !== trackId) } })
      if (surface === 'phone') get().toast(surface, { title: 'Removed from Liked Songs', sub: TRACKS[trackId].title, icon: 'check' })
      else get().dismissToast(surface)
      return
    }
    const p = s.player
    const m = p.momentId ? s.moments[p.momentId] : undefined
    const time = fmtClock(storyNow())
    let entry: LikedEntry
    if (m) {
      const tags = m.tune === 'darker' ? ['low', 'heavy', 'slower'] : m.tune === 'lighter' ? ['warm', 'hopeful'] : m.tune === 'fewer' ? ['instrumental', 'slow build'] : m.tune === 'voice' ? ['the voice', 'close'] : ['soft', 'hazy', 'few words']
      const where = m.context.where === 'In your car' ? 'Driving home' : m.context.where || 'Here'
      const isSeed = m.createdBy === 'seed'
      entry = {
        trackId, source: 'moment', momentId: m.id, momentTitle: m.title, fresh: true,
        label: `${m.title} · ${isSeed ? 'today' : 'tonight'}, ${time}${m.context.weather ? ' · ' + m.context.weather.toLowerCase() : ''}`,
        quote: m.sentence.replace(/^.*?(?=\b(I want it|Moody|moody|Something)\b)/, '').replace(/^I want it /, '').replace(/^\w/, (c) => c.toUpperCase()) || m.sentence,
        time, weather: m.context.weather || '—', where, tags, photo: m.photo,
      }
    } else {
      entry = { trackId, source: 'elsewhere', label: `Liked tonight · ${time}`, fresh: true }
    }
    const likedOnDrive = surface === 'car' || s.drive.momentId ? [...s.drive.likedOnDrive, trackId] : s.drive.likedOnDrive
    set({ liked: [entry, ...s.liked], drive: { ...s.drive, likedOnDrive } })
    engine.earcon('like')
    if (navigator.vibrate) navigator.vibrate(12)
    if (surface === 'car') {
      get().toast('car', { title: 'Saved to Liked Songs, with this drive', sub: m ? `${m.title} · ${time} · raining` : time, action: { label: 'Undo', kind: 'undo-like' }, payload: trackId, icon: 'check' })
    } else {
      get().toast('phone', { title: m ? 'Liked, with this moment' : 'Added to Liked Songs', sub: m ? `${m.title} · ${time}${m.context.weather ? ' · ' + m.context.weather.toLowerCase() : ''}` : TRACKS[trackId].title, action: { label: 'View', kind: 'view-liked' }, payload: trackId, icon: 'check' })
    }
  },
  setNote: (trackId, note) => set((s) => ({ liked: s.liked.map((l) => (l.trackId === trackId ? { ...l, note } as any : l)) })),
  toast: (surface, t) => {
    window.clearTimeout(toastTimers[surface])
    const toast = { ...t, id: toastSeq++ }
    set((s) => ({ toasts: { ...s.toasts, [surface]: toast } }))
    toastTimers[surface] = window.setTimeout(() => {
      if (get().toasts[surface]?.id === toast.id) get().dismissToast(surface)
    }, 5200)
  },
  dismissToast: (surface) => set((s) => ({ toasts: { ...s.toasts, [surface]: undefined } })),
  arrive: () => {
    const s = get()
    storySkip += 38 * 60 * 1000
    set({ drive: { ...s.drive, momentId: s.drive.momentId ?? s.player.momentId, arrived: true }, carStack: [...s.carStack, { name: 'arrived' }] })
    engine.earcon('done')
    // "We'll remind you once you've parked" — the phone lock screen gets the nudge
    window.setTimeout(() => {
      const st = useStore.getState()
      if (st.drive.arrived) st.set({ phoneLock: true, phoneSheet: null })
    }, 2800)
  },
}))

// initialise mini player state like B01 (Motion Sickness paused)
useStore.getState().reset()

// Auto-advance when a track reaches its end
window.setInterval(() => {
  const s = useStore.getState()
  const p = s.player
  if (!p.playing) return
  const tr = TRACKS[p.queue[p.index]?.id]
  if (tr && (engine.songEnded || engine.position >= tr.dur)) s.next()
}, 500)

export const currentTrack = (p: Player) => TRACKS[p.queue[p.index]?.id]

// handy for debugging in the console
;(window as any).__moments = { useStore, engine }
