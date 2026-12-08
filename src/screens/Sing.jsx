import { useEffect, useRef, useState } from 'react'
import { Pause, Play, Check, ChevronRight, Mic, CircleAlert } from 'lucide-react'
import { TopBar, YouTubeLink } from '../components/ui.jsx'
import { useYouTubePlayer, YT_STATE, errorMessage } from '../lib/useYouTube.js'
import { parseYouTube, watchUrl } from '../lib/youtube.js'

const SECTIONS = [
  { key: 'intro', label: '도입' },
  { key: 'chorus', label: '후렴' },
  { key: 'chorus2', label: '2절 후렴' },
]

export default function Sing({ onHome, category, song, winner, players, isLast, onDone }) {
  const hostRef = useRef(null)
  const { playerRef, ready, state, error } = useYouTubePlayer(hostRef)
  const video = parseYouTube(song.sing.url) || parseYouTube(song.quiz.url)
  const first = SECTIONS.map((s) => song.sing[s.key]).find((v) => v !== null && v !== undefined) ?? 0
  const [section, setSection] = useState(null)
  const [friends, setFriends] = useState([])
  const [lastTime, setLastTime] = useState(first)

  useEffect(() => {
    if (ready && video) playerRef.current?.cueVideoById({ videoId: video.id, startSeconds: first })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])

  const playing = state === YT_STATE.PLAYING || state === YT_STATE.BUFFERING

  const jump = (s) => {
    const t = song.sing[s.key]
    const p = playerRef.current
    if (!p || t === null || t === undefined) return
    setSection(s.key)
    setLastTime(t)
    p.seekTo(t, true)
    p.playVideo()
  }
  const toggle = () => {
    const p = playerRef.current
    if (!p) return
    if (playing) {
      p.pauseVideo()
      setLastTime(p.getCurrentTime?.() ?? lastTime)
    } else p.playVideo()
  }
  const toggleFriend = (id) =>
    setFriends((f) => (f.includes(id) ? f.filter((x) => x !== id) : f.length >= 2 ? f : [...f, id]))

  const others = players.filter((p) => p.id !== winner.id)

  return (
    <main className="screen sing">
      <TopBar onHome={onHome}>
        <span className="topbar-title">{category.name}</span>
        <span className="topbar-meta">한 소절 부르기</span>
      </TopBar>
      <section className="sing-body">
        <div className="sing-left">
          <div className="player-frame is-visible">
            <div className="yt-host" ref={hostRef} />
            {error && (
              <div className="cover cover-solid">
                <div className="cover-msg cover-error">
                  <CircleAlert size={32} aria-hidden="true" />
                  <p>{errorMessage(error)}</p>
                  <p className="cover-sub">[유튜브에서 보기]로 열어서 불러 주세요.</p>
                </div>
              </div>
            )}
          </div>
          <div className="sing-controls">
            {SECTIONS.map((s) => {
              const t = song.sing[s.key]
              const off = t === null || t === undefined
              return (
                <button
                  key={s.key}
                  type="button"
                  className={`btn btn-section ${section === s.key ? 'is-on' : ''}`}
                  onClick={() => jump(s)}
                  disabled={off || !ready}
                  title={off ? '관리자가 시각을 아직 정하지 않았어요' : undefined}
                >
                  {s.label}
                </button>
              )
            })}
            <button type="button" className="btn btn-secondary btn-icon-text" onClick={toggle} disabled={!ready}>
              {playing ? <Pause size={22} fill="currentColor" aria-hidden="true" /> : <Play size={22} fill="currentColor" aria-hidden="true" />}
              {playing ? '일시정지' : '재생'}
            </button>
            <YouTubeLink href={video && watchUrl(video.id, lastTime)} />
          </div>
        </div>

        <aside className="sing-panel">
          <div className="singer">
            <Mic size={22} aria-hidden="true" />
            <span className="singer-name">{winner.name}</span>
            <span className="pill pill-mint">+2</span>
          </div>
          <p className="song-line">
            {song.artist} - {song.title}
          </p>
          <h2 className="panel-title">
            함께 부른 친구 <span className="muted">최대 2명 · {friends.length}/2</span>
          </h2>
          <div className="friend-grid">
            {others.length === 0 && <p className="muted">혼자 하는 게임이에요.</p>}
            {others.map((p) => {
              const on = friends.includes(p.id)
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`btn btn-friend ${on ? 'is-on' : ''}`}
                  aria-pressed={on}
                  disabled={!on && friends.length >= 2}
                  onClick={() => toggleFriend(p.id)}
                >
                  {on && <Check size={18} aria-hidden="true" />}
                  {p.name}
                </button>
              )
            })}
          </div>
          <button type="button" className="btn btn-primary btn-lg sing-next" onClick={() => onDone(friends)}>
            {isLast ? '점수 주고 결과 보기' : '점수 주고 다음 문제'}
            <ChevronRight size={22} aria-hidden="true" />
          </button>
        </aside>
      </section>
    </main>
  )
}
