import { useState } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store'
import { MADE_FOR_YOU, TRACKS } from '../data'
import { Art, EqBars, Press, artBg } from '../ui/common'
import { Icon } from '../ui/Icon'

export function Library() {
  const liked = useStore((s) => s.liked)
  const moments = useStore((s) => s.moments)
  const order = useStore((s) => s.momentOrder)
  const push = useStore((s) => s.phonePush)
  const set = useStore((s) => s.set)
  const player = useStore((s) => s.player)
  const [f, setF] = useState<'all' | 'moments' | 'playlists'>('all')
  return (
    <div className="scroll library">
      <div className="lib-head">
        <span className="avatar">E</span>
        <h1>Your Library</h1>
        <button className="icon-btn" onClick={() => set({ phoneSheet: { kind: 'create' } })} aria-label="Create"><Icon name="plus" size={24} /></button>
      </div>
      <div className="chip-row filters">
        {(['all', 'moments', 'playlists'] as const).map((k) => (
          <button key={k} className={'chip' + (f === k ? ' chip-green' : '')} onClick={() => setF(k)}>
            {k === 'all' ? 'All' : k === 'moments' ? 'Moments' : 'Playlists'}
          </button>
        ))}
      </div>
      <ul className="lib-list">
        {f !== 'moments' && (
          <motion.li whileTap={{ scale: 0.98 }} onClick={() => push({ name: 'liked' })} data-hint="lib-liked">
            <span className="lib-liked-tile"><Icon name="heartFill" size={22} color="#fff" /></span>
            <span className="lib-txt">
              <span className="lib-t">Liked Songs</span>
              <span className="lib-s"><Icon name="pin" size={11} color="#1ED760" /> Playlist · {liked.length} songs</span>
            </span>
          </motion.li>
        )}
        {f !== 'playlists' &&
          order.map((id) => {
            const m = moments[id]
            return (
              <motion.li key={id} whileTap={{ scale: 0.98 }} onClick={() => push({ name: 'moment', id })} layout>
                {m.photo ? <img className="lib-img" src={m.photo} alt="" /> : <span className="lib-img" style={{ background: artBg(TRACKS[m.queue[0].id]) }} />}
                <span className="lib-txt">
                  <span className={'lib-t' + (player.momentId === id ? ' green' : '')}>{m.title}</span>
                  <span className="lib-s"><Icon name="sparkle" size={11} color="#1ED760" /> Moment · {m.short}</span>
                </span>
                {player.momentId === id && player.playing && <EqBars size={14} />}
              </motion.li>
            )
          })}
        {f !== 'moments' &&
          MADE_FOR_YOU.map((m) => (
            <motion.li key={m.id} whileTap={{ scale: 0.98 }} onClick={() => push({ name: 'mix', id: m.id })}>
              <span className="lib-img" style={{ background: artBg(m) }} />
              <span className="lib-txt">
                <span className="lib-t">{m.title}</span>
                <span className="lib-s">Playlist · Spotify</span>
              </span>
            </motion.li>
          ))}
      </ul>
      <div style={{ height: 170 }} />
    </div>
  )
}

const BROWSE = [
  ['Moments', '#1ED760', '#0c8c3f'], ['Made For You', '#8c6be5', '#3d2a7a'], ['Chill', '#2d46b9', '#1b2a6b'], ['Rainy Day', '#477d95', '#22404d'],
  ['Focus', '#503750', '#2b1d2b'], ['Driving', '#e13300', '#7a1c00'], ['Indie', '#608108', '#334504'], ['Sleep', '#1e3264', '#0f1a33'],
]

export function Search() {
  const set = useStore((s) => s.set)
  const [q, setQ] = useState('')
  const results = q ? Object.values(TRACKS).filter((t) => (t.title + t.artist).toLowerCase().includes(q.toLowerCase())).slice(0, 8) : []
  const playQueue = useStore((s) => s.playQueue)
  return (
    <div className="scroll search">
      <div className="lib-head"><span className="avatar">E</span><h1>Search</h1></div>
      <label className="search-box">
        <Icon name="search" size={20} color="#121212" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="What do you want to listen to?" />
      </label>
      {q ? (
        <ul className="tracks">
          {results.map((t, i) => (
            <li key={t.id} className="track" onClick={() => playQueue(results.map((r) => ({ id: r.id, why: 'from search' })), i, { title: `Search · ${q}` })}>
              <Art id={t.id} size={44} />
              <div className="track-txt"><div className="track-t">{t.title}</div><div className="track-a">Song · {t.artist}</div></div>
            </li>
          ))}
          <li className="search-moment" onClick={() => { useStore.setState((s) => ({ draft: { ...s.draft, text: q } })); set({ phoneCompose: true }) }}>
            <Icon name="sparkle" size={18} color="#1ED760" /> Make a moment from “{q}”
          </li>
        </ul>
      ) : (
        <>
          <Press className="describe-card" onClick={() => set({ phoneCompose: true, draft: { text: '', chips: { time: true, weather: true, where: true }, extra: [], fromSignals: false } })}>
            <span className="describe-ic"><Icon name="sparkle" size={20} color="#000" /></span>
            <span>
              <b>Describe a moment</b>
              <span>“Driving home in the rain, moody, not too many words”</span>
            </span>
          </Press>
          <h2 className="sec-title" style={{ marginTop: 20 }}>Browse all</h2>
          <div className="browse">
            {BROWSE.map(([t, a, b]) => (
              <div key={t} className="browse-tile" style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}>
                <span>{t}</span>
              </div>
            ))}
          </div>
        </>
      )}
      <div style={{ height: 170 }} />
    </div>
  )
}

export function MixPage({ id }: { id: string }) {
  const mix = MADE_FOR_YOU.find((m) => m.id === id)!
  const pop = useStore((s) => s.phonePop)
  const player = useStore((s) => s.player)
  const playQueue = useStore((s) => s.playQueue)
  const toggle = useStore((s) => s.toggle)
  const queue = mix.queue.map((q) => ({ id: q, why: '' }))
  const isThis = player.contextTitle === mix.title
  return (
    <div className="scroll moment-page">
      <div className="cover mix-cover" style={{ background: artBg(mix) }}>
        <div className="art-grain" />
        <div className="cover-fade" />
        <Press className="round-btn back" onClick={pop} title="Back"><Icon name="back" size={20} /></Press>
        <div className="cover-title"><h1>{mix.title}</h1></div>
      </div>
      <div className="moment-body">
        <p className="meta">{mix.sub}</p>
        <div className="action-row">
          <span />
          <Press className="play-big" onClick={() => (isThis ? toggle() : playQueue(queue, 0, { title: mix.title }))}>
            <Icon name={isThis && player.playing ? 'pause' : 'play'} size={24} color="#000" />
          </Press>
        </div>
        <ul className="tracks">
          {queue.map((q, i) => {
            const t = TRACKS[q.id]
            const cur = isThis && player.index === i
            return (
              <li key={q.id} className={'track' + (cur ? ' cur' : '')} onClick={() => playQueue(queue, i, { title: mix.title })}>
                <Art id={q.id} size={44} playing={cur && player.playing} />
                <div className="track-txt"><div className="track-t">{t.title}</div><div className="track-a">{t.artist}</div></div>
              </li>
            )
          })}
        </ul>
        <div style={{ height: 110 }} />
      </div>
    </div>
  )
}
