import { motion } from 'framer-motion'
import { useStore, fmtClock, storyNow } from '../state/store'
import { MADE_FOR_YOU, RAINY_SENTENCE, RAINY_QUEUES } from '../data'
import { Press, RainGlass, artBg, EqBars } from '../ui/common'
import { Icon } from '../ui/Icon'

export function startRightNow() {
  const s = useStore.getState()
  if (!s.moments.rainy) {
    s.set({ draft: { text: RAINY_SENTENCE, song: 'motion', photo: 'img/rain.jpg', chips: { time: true, weather: true, where: true } } })
    s.createFromDraft()
  }
  const m = useStore.getState().moments.rainy
  if (s.player.momentId !== 'rainy') s.playMoment('rainy')
  else if (!s.player.playing) s.toggle()
  s.phonePush({ name: 'moment', id: m.id })
}

export function Home() {
  const moments = useStore((s) => s.moments)
  const order = useStore((s) => s.momentOrder)
  const push = useStore((s) => s.phonePush)
  const tab = useStore((s) => s.phoneTab)
  const player = useStore((s) => s.player)
  const rainyPlaying = player.momentId === 'rainy' && player.playing
  const list = order.map((id) => moments[id]).filter(Boolean)

  return (
    <div className="scroll home">
      <div className="home-head">
        <span className="avatar">E</span>
        {['All', 'Music', 'Podcasts'].map((c, i) => (
          <span key={c} className={'chip' + (i === 0 ? ' chip-on' : '')}>{c}</span>
        ))}
      </div>

      <section>
        <h2 className="sec-title">Right now</h2>
        <motion.div className="rightnow" whileTap={{ scale: 0.985 }} onClick={startRightNow} data-hint="rightnow-card">
          <div className="rightnow-img">
            <img src="img/rain.jpg" alt="" />
            <RainGlass intensity={0.8} />
            <div className="rightnow-tag">
              <Icon name="sparkle" size={12} color="#1ED760" /> Guessed from the time and weather
            </div>
            <Press className="play-fab" onClick={(e) => { e.stopPropagation(); startRightNow() }} hint="rightnow-play" title="Play Rainy night drive">
              {rainyPlaying ? <EqBars size={18} color="#000" /> : <Icon name="play" size={24} color="#000" />}
            </Press>
          </div>
          <div className="rightnow-t">Rainy night drive</div>
          <div className="rightnow-s">{fmtClock(storyNow())} · raining · in your car</div>
        </motion.div>
      </section>

      <section>
        <div className="sec-row">
          <h2 className="sec-title">Your moments</h2>
          <button className="show-all" onClick={() => tab({ name: 'library' })}>Show all</button>
        </div>
        <div className="carousel">
          {list.map((m, i) => (
            <motion.button
              key={m.id}
              className="card"
              onClick={() => push({ name: 'moment', id: m.id })}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.05 * i, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              whileTap={{ scale: 0.97 }}
              layout
            >
              <div className="card-img">
                {m.photo ? <img src={m.photo} alt="" /> : <div className="card-ph"><Icon name="sparkle" size={28} color="#1ED760" /></div>}
                {player.momentId === m.id && player.playing && <span className="card-eq"><EqBars size={12} /></span>}
                {m.date === 'Tonight' && <span className="card-new">Tonight</span>}
              </div>
              <div className="card-t">{m.title}</div>
              <div className="card-s">{m.short}</div>
            </motion.button>
          ))}
        </div>
      </section>

      <section>
        <div className="sec-row">
          <h2 className="sec-title">Made For You</h2>
          <button className="show-all">Show all</button>
        </div>
        <div className="carousel">
          {MADE_FOR_YOU.map((m) => (
            <motion.button key={m.id} className="card" whileTap={{ scale: 0.97 }} onClick={() => push({ name: 'mix', id: m.id })}>
              <div className="card-img mix" style={{ background: artBg(m) }}>
                <div className="art-grain" />
                <span className="mix-label">{m.title}</span>
              </div>
              <div className="card-s two">{m.sub}</div>
            </motion.button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="sec-title">Because you liked Motion Sickness</h2>
        <div className="carousel">
          {RAINY_QUEUES.voice.slice(0, 6).map((q) => (
            <MixTrackCard key={q.id} id={q.id} />
          ))}
        </div>
      </section>
      <div style={{ height: 170 }} />
    </div>
  )
}

import { TRACKS } from '../data'
function MixTrackCard({ id }: { id: string }) {
  const tr = TRACKS[id]
  const playQueue = useStore((s) => s.playQueue)
  return (
    <motion.button className="card" whileTap={{ scale: 0.97 }} onClick={() => playQueue(RAINY_QUEUES.voice, RAINY_QUEUES.voice.findIndex((q) => q.id === id), { title: 'Because you liked Motion Sickness' })}>
      <div className="card-img" style={{ background: artBg(tr) }}>
        <div className="art-grain" />
      </div>
      <div className="card-t">{tr.title}</div>
      <div className="card-s">{tr.artist}</div>
    </motion.button>
  )
}
