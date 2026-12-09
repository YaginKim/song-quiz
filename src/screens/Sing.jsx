import { useEffect, useRef, useState } from 'react'
import { Pause, Play, Check, ChevronRight, Mic, ExternalLink } from 'lucide-react'
import { TopBar, YouTubeLink } from '../components/ui.jsx'
import { useYouTubePlayer, YT_STATE, errorMessage } from '../lib/useYouTube.js'
import { parseYouTube, appUrl, watchUrl, opensInApp, devicePlatform } from '../lib/youtube.js'
import { useEmbedStatus, reportEmbedError } from '../lib/embed.js'

const SECTIONS = [
  { key: 'intro', label: '도입' },
  { key: 'chorus', label: '후렴' },
  { key: 'chorus2', label: '2절 후렴' },
]

export default function Sing({ onHome, category, song, winner, players, isLast, onDone, onNoSing }) {
  const hostRef = useRef(null)
  const noHost = useRef(null)
  // 노래방 MR(부를 노래 링크)과 음원(맞출 노래 링크) 중에서 골라 부른다
  const mr = parseYouTube(song.sing.url)
  const orig = parseYouTube(song.quiz.url)
  const hasChoice = !!(mr && orig && mr.id !== orig.id)
  const [mode, setMode] = useState(mr ? 'mr' : 'orig')
  const video = mode === 'mr' ? mr || orig : orig
  // 구간 시각: MR은 부를 노래 구간, 음원은 음원 구간(없으면 맞출 부분부터)
  const sections =
    hasChoice && mode === 'orig'
      ? [{ key: 'start', label: '맞출 부분부터' }, ...SECTIONS]
      : SECTIONS
  // 음원 구간은 기본적으로 노래방 MR과 같은 시각. 관리자가 따로 정한 것만 바꿔 쓴다
  const origTimes = {
    start: song.quiz.start,
    intro: song.quiz.intro ?? song.sing.intro,
    chorus: song.quiz.chorus ?? song.sing.chorus,
    chorus2: song.quiz.chorus2 ?? song.sing.chorus2,
  }
  const times = hasChoice && mode === 'orig' ? origTimes : song.sing
  const known = useEmbedStatus(video?.id)
  // 관리자 화면에서 이미 "막힘"으로 확인된 영상은 사이트 안 재생을 시도하지 않는다
  const skipEmbed = known === 'blocked'
  const { playerRef, ready, state, error, setError } = useYouTubePlayer(skipEmbed ? noHost : hostRef)
  const firstOf = (t) => SECTIONS.map((s) => t[s.key]).find((v) => v !== null && v !== undefined) ?? t.start ?? 0
  const first = firstOf(times)
  const [section, setSection] = useState(null)
  const [friends, setFriends] = useState([])
  const [lastTime, setLastTime] = useState(first)

  const external = skipEmbed || !!error // 사이트 안에서 못 틀면 유튜브 앱(PC는 새 탭)으로
  const inApp = opensInApp()
  const ios = devicePlatform() === 'ios'

  useEffect(() => {
    if (ready && video && !external) playerRef.current?.cueVideoById({ videoId: video.id, startSeconds: first })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, video?.id])

  const switchMode = (m) => {
    if (m === mode) return
    try {
      playerRef.current?.stopVideo?.()
    } catch {
      /* 무시 */
    }
    setError(null)
    setSection(null)
    setMode(m)
    setLastTime(firstOf(m === 'orig' ? origTimes : song.sing))
  }

  useEffect(() => {
    if (error && video) reportEmbedError(video.id, error)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error])

  const playing = state === YT_STATE.PLAYING || state === YT_STATE.BUFFERING

  const jump = (s) => {
    const t = times[s.key]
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
  const where = inApp ? '유튜브 앱' : '유튜브(새 탭)'

  return (
    <main className="screen sing">
      <TopBar onHome={onHome}>
        <span className="topbar-title">{category.name}</span>
        <span className="topbar-meta">한 소절 부르기</span>
      </TopBar>
      <section className="sing-body">
        <div className="sing-left">
          {hasChoice && (
            <div className="sing-mode" role="radiogroup" aria-label="무엇으로 부를까요?">
              <span className="sing-mode-label">무엇으로 부를까요?</span>
              {[
                ['mr', '노래방 MR'],
                ['orig', '음원'],
              ].map(([m, name]) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={mode === m}
                  className={`btn btn-mode ${mode === m ? 'is-on' : ''}`}
                  onClick={() => switchMode(m)}
                >
                  {name}
                </button>
              ))}
            </div>
          )}
          <div className="player-frame is-visible">
            {!skipEmbed && <div className="yt-host" ref={hostRef} />}
            {external && (
              <div className="cover cover-solid">
                <div className="cover-msg external-msg">
                  <ExternalLink size={32} aria-hidden="true" />
                  <p>
                    {error && error !== 101 && error !== 150 ? errorMessage(error) : '이 영상은 사이트 안에서 재생이 막혀 있어요.'}
                  </p>
                  <p className="cover-sub">
                    아래 [도입]·[후렴]·[2절 후렴]을 누르면 그 부분부터 <b>{where}</b>으로 열려요.
                  </p>
                  <p className="cover-sub">
                    다 부르면 이 화면으로 돌아와 점수를 주세요.
                    {ios && ' (아이패드: 화면 왼쪽 위 ‘◀ Safari’)'}
                  </p>
                  {inApp && video && (
                    <a className="yt-link" href={watchUrl(video.id, lastTime)} target="_blank" rel="noopener noreferrer">
                      유튜브 앱이 없으면 브라우저로 열기
                    </a>
                  )}
                </div>
              </div>
            )}
            {!external && !ready && (
              <div className="cover cover-solid">
                <p className="cover-label">영상 준비 중…</p>
              </div>
            )}
          </div>
          <div className="sing-controls">
            {sections.map((s) => {
              const t = times[s.key]
              const off = t === null || t === undefined
              if (external && video && !off)
                return (
                  <a
                    key={s.key}
                    className={`btn btn-section btn-external ${section === s.key ? 'is-on' : ''}`}
                    href={appUrl(video.id, t)}
                    onClick={() => {
                      setSection(s.key)
                      setLastTime(t)
                    }}
                    {...(inApp ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                  >
                    {s.label}
                    <ExternalLink size={18} aria-hidden="true" />
                  </a>
                )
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
            {!external && (
              <button type="button" className="btn btn-secondary btn-icon-text" onClick={toggle} disabled={!ready}>
                {playing ? <Pause size={22} fill="currentColor" aria-hidden="true" /> : <Play size={22} fill="currentColor" aria-hidden="true" />}
                {playing ? '일시정지' : '재생'}
              </button>
            )}
            <YouTubeLink id={video?.id} t={lastTime} />
          </div>
        </div>

        <aside className="sing-panel">
          <div className="singer">
            <Mic size={22} aria-hidden="true" />
            <span className="singer-name">{winner.name}</span>
            <span className="pill pill-mint">+3</span>
          </div>
          <p className="song-line">
            {song.artist} - {song.title}
          </p>
          <h2 className="panel-title">
            함께 부른 친구 <span className="muted">+1점 · 최대 2명 · {friends.length}/2</span>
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
          <button type="button" className="btn btn-ghost btn-sm sing-skip" onClick={onNoSing}>
            안 불렀어요 (맞힌 점수 +2점만)
          </button>
        </aside>
      </section>
    </main>
  )
}
