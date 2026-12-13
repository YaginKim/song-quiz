import { useEffect, useRef, useState } from 'react'
import { Eye, RotateCcw, ChevronRight, Flag, ExternalLink, Play } from 'lucide-react'
import { TopBar } from '../components/ui.jsx'
import { useYouTubePlayer, YT_STATE, errorMessage } from '../lib/useYouTube.js'
import { parseYouTube, appUrl, opensInApp } from '../lib/youtube.js'
import { reportEmbedError } from '../lib/embed.js'
import { quizTimes } from '../lib/storage.js'

// 다른 퀴즈: 유튜브 퀴즈 영상에서 고른 문제 구간만 틀어 준다
// 한 문제 = [문제 시작, +정답 나오는 때) 문제 구간 → [그 뒤, +문제 길이) 정답 구간
export default function VideoQuiz({ onHome, quiz, queue, onDone }) {
  const hostRef = useRef(null)
  const video = parseYouTube(quiz.url)
  const { playerRef, ready, state, error } = useYouTubePlayer(hostRef)
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState('ready') // ready → asking → asked → answering → answered
  const endRef = useRef(null) // { to, next }

  const n = queue[index]
  const { start: qStart, answer: ansStart, end: qEnd } = quizTimes(quiz, n + 1)
  const last = index + 1 >= queue.length

  // 문제가 바뀌면 그 문제의 시작 화면을 띄워 둔다
  useEffect(() => {
    if (ready && video) playerRef.current?.cueVideoById({ videoId: video.id, startSeconds: qStart })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, index])

  useEffect(() => {
    if (error && video) reportEmbedError(video.id, error)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error])

  // 정해진 구간 끝에서 멈춘다
  useEffect(() => {
    if (state !== YT_STATE.PLAYING) return
    const id = setInterval(() => {
      const end = endRef.current
      const p = playerRef.current
      if (!end || !p?.getCurrentTime) return
      if (p.getCurrentTime() >= end.to - 0.05) {
        p.pauseVideo()
        endRef.current = null
        setPhase(end.next)
      }
    }, 80)
    return () => clearInterval(id)
  }, [state, playerRef])

  const playRange = (from, to, during, next) => {
    const p = playerRef.current
    if (!p) return
    endRef.current = { to, next }
    setPhase(during)
    p.seekTo(from, true)
    p.playVideo()
  }

  const ask = () => playRange(qStart, ansStart, 'asking', 'asked')
  const answer = () => playRange(ansStart, qEnd, 'answering', 'answered')
  const next = () => {
    try {
      playerRef.current?.pauseVideo()
    } catch {
      /* 무시 */
    }
    endRef.current = null
    if (last) onDone()
    else {
      setIndex((i) => i + 1)
      setPhase('ready')
    }
  }

  const busy = phase === 'asking' || phase === 'answering'

  return (
    <main className="screen vquiz">
      <TopBar onHome={onHome}>
        <span className="topbar-title">{quiz.name}</span>
        <span className="q-count">
          <b>{index + 1}</b> / {queue.length}
        </span>
      </TopBar>
      <section className="vquiz-body">
        <div className="player-frame is-visible vquiz-frame">
          <div className="yt-host" ref={hostRef} />
          {error ? (
            <div className="cover cover-solid">
              <div className="cover-msg external-msg">
                <ExternalLink size={32} aria-hidden="true" />
                <p>{errorMessage(error)}</p>
                {video && (
                  <a className="btn btn-primary" href={appUrl(video.id, Math.floor(qStart))} {...(opensInApp() ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>
                    {opensInApp() ? '유튜브 앱으로 보기' : '유튜브로 보기'}
                  </a>
                )}
              </div>
            </div>
          ) : (
            !ready && (
              <div className="cover cover-solid">
                <p className="cover-label">영상 준비 중…</p>
              </div>
            )
          )}
        </div>
        <div className="vquiz-controls">
          <p className="vquiz-state" aria-live="polite">
            {phase === 'ready' && '[문제 보기]를 누르면 문제가 나와요.'}
            {phase === 'asking' && '문제가 나오는 중…'}
            {phase === 'asked' && '정답을 외쳐 보세요! 다 맞혔으면 [정답 보기]'}
            {phase === 'answering' && '정답이 나오는 중…'}
            {phase === 'answered' && (last ? '마지막 문제였어요!' : '다음 문제로 넘어가요.')}
          </p>
          <div className="vquiz-buttons">
            {phase === 'ready' || phase === 'asking' ? (
              <button type="button" className="btn btn-primary btn-lg" onClick={ask} disabled={!ready || busy}>
                <Play size={22} fill="currentColor" aria-hidden="true" />
                문제 보기
              </button>
            ) : (
              <button type="button" className="btn btn-secondary btn-lg" onClick={ask} disabled={busy}>
                <RotateCcw size={22} aria-hidden="true" />
                문제 다시 보기
              </button>
            )}
            {(phase === 'asked' || phase === 'answering') && (
              <button type="button" className="btn btn-yellow btn-lg" onClick={answer} disabled={busy}>
                <Eye size={22} aria-hidden="true" />
                정답 보기
              </button>
            )}
            {phase === 'answered' && (
              <button type="button" className="btn btn-primary btn-lg" onClick={next} autoFocus>
                {last ? <Flag size={22} aria-hidden="true" /> : null}
                {last ? '끝내기' : '다음 문제'}
                {!last && <ChevronRight size={22} aria-hidden="true" />}
              </button>
            )}
            {phase !== 'answered' && (
              <button type="button" className="btn btn-ghost btn-sm vquiz-skip" onClick={next} disabled={busy}>
                {last ? '그만하기' : '건너뛰기'}
              </button>
            )}
          </div>
        </div>
      </section>
    </main>
  )
}
