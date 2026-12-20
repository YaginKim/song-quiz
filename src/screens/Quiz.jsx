import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import {
  Play,
  RotateCcw,
  FastForward,
  BadgeCheck,
  Eye,
  Trophy,
  Pointer,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Mic,
  CircleAlert,
  CircleCheckBig,
  Lightbulb,
} from 'lucide-react'
import { TopBar, Modal, YouTubeLink, Equalizer } from '../components/ui.jsx'
import Scoreboard from '../components/Scoreboard.jsx'
import Stamp from '../components/Stamp.jsx'
import { useYouTubePlayer, YT_STATE, errorMessage } from '../lib/useYouTube.js'
import { parseYouTube } from '../lib/youtube.js'
import { reportEmbedError } from '../lib/embed.js'
import { checkAnswer } from '../lib/answer.js'

const SLICE = 5

// 힌트: 글자(한글·영문·숫자)만 앞에서부터 shown개 보여 주고 나머지는 ○, 띄어쓰기·기호는 그대로
const isLetter = (ch) => /[\p{L}\p{N}]/u.test(ch)
const letterCount = (text) => Array.from(text || '').filter(isLetter).length
function maskHint(text, shown) {
  let k = 0
  return Array.from(text || '').map((ch) => {
    if (!isLetter(ch)) return { ch, open: true, sep: true }
    k += 1
    return { ch: k <= shown ? ch : '○', open: k <= shown }
  })
}
const HINT_PARTS = [
  { key: 'artist', name: '가수' },
  { key: 'title', name: '제목' },
]

export default function Quiz({ onHome, category, song, index, total, players, roundScores, totals, showTotals, onCorrect, onNoSing, onReveal }) {
  const hostRef = useRef(null)
  const { playerRef, ready, state, error } = useYouTubePlayer(hostRef)
  const video = parseYouTube(song.quiz.url)
  const start = song.quiz.start || 0

  const endRef = useRef(null) // 멈출 시각(초). null이면 자유 재생 아님
  const stateRef = useRef(state)
  stateRef.current = state
  const tapTimer = useRef(null)

  const [listened, setListened] = useState(false)
  const [maxHeard, setMaxHeard] = useState(0) // 시작 시각 기준 가장 멀리 들은 지점
  const [now, setNow] = useState(0) // 시작 시각 기준 현재 위치
  const [pos, setPos] = useState(start) // 다음 "5초만 더"가 이어질 지점
  const [active, setActive] = useState(false)
  const [needTap, setNeedTap] = useState(false)

  const [step, setStep] = useState(null) // 'who' | 'type' | 'wrong' | 'correct' | 'reveal' | 'scores' | 'skip'
  const [who, setWho] = useState(null)
  const [artist, setArtist] = useState('')
  const [title, setTitle] = useState('')
  const [part, setPart] = useState('artist') // 정답 쓰기: 가수 먼저, 그다음 노래 제목
  const titleRef = useRef(null)
  const artistRef = useRef(null)
  const [result, setResult] = useState(null)
  const [hints, setHints] = useState({ artist: 0, title: 0 }) // 힌트로 보여 준 글자 수

  // 문제가 바뀌면 처음 상태로, 영상은 미리 준비
  useEffect(() => {
    endRef.current = null
    setListened(false)
    setMaxHeard(0)
    setNow(0)
    setPos(start)
    setActive(false)
    setNeedTap(false)
    setStep(null)
    setWho(null)
    setArtist('')
    setTitle('')
    setResult(null)
    setHints({ artist: 0, title: 0 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song.id])

  useEffect(() => {
    if (ready && video) playerRef.current?.cueVideoById({ videoId: video.id, startSeconds: start })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song.id, ready])

  const stopAt = useCallback(
    (p) => {
      const player = playerRef.current
      endRef.current = null
      setActive(false)
      try {
        player?.pauseVideo()
        const t = player?.getCurrentTime?.() ?? p
        setPos(Math.max(start, p ?? t))
      } catch {
        /* player gone */
      }
    },
    [playerRef, start],
  )

  // 재생 중에는 위치를 읽어 5초가 되면 멈춘다
  useEffect(() => {
    if (state === YT_STATE.PLAYING) {
      setNeedTap(false)
      clearTimeout(tapTimer.current)
    }
    if (state !== YT_STATE.PLAYING) return
    const id = setInterval(() => {
      const player = playerRef.current
      if (!player?.getCurrentTime) return
      const t = player.getCurrentTime()
      const rel = Math.max(0, t - start)
      setNow(rel)
      setMaxHeard((m) => Math.max(m, rel))
      if (endRef.current !== null && t >= endRef.current - 0.05) {
        const end = endRef.current
        setMaxHeard((m) => Math.max(m, end - start))
        stopAt(end)
      }
    }, 80)
    return () => clearInterval(id)
  }, [state, playerRef, start, stopAt])

  useEffect(() => {
    if (state === YT_STATE.ENDED) {
      endRef.current = null
      setActive(false)
    }
  }, [state])

  useEffect(() => () => clearTimeout(tapTimer.current), [])

  // 막힌 영상이면 관리자 화면에도 보이도록 기록
  useEffect(() => {
    if (error && video) reportEmbedError(video.id, error)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error])

  const play = (from, to) => {
    const player = playerRef.current
    if (!player || !video) return
    endRef.current = to
    setActive(true)
    setListened(true)
    setNow(from - start)
    player.seekTo(from, true)
    player.playVideo()
    clearTimeout(tapTimer.current)
    tapTimer.current = setTimeout(() => {
      if (stateRef.current !== YT_STATE.PLAYING && endRef.current !== null) setNeedTap(true)
    }, 1500)
  }

  const listenFromStart = () => play(start, start + SLICE)
  const more = () => {
    if (active && endRef.current !== null) {
      endRef.current += SLICE // 재생 중이면 그대로 5초 연장
      return
    }
    play(pos, pos + SLICE)
  }

  const openAnswer = () => {
    if (active) stopAt()
    setResult(null)
    setStep('who')
  }

  // 아이패드에서 키보드가 닫히지 않도록 누른 순간 바로 다음 칸에 커서를 둔다
  const goPart = (next) => {
    flushSync(() => setPart(next))
    ;(next === 'title' ? titleRef : artistRef).current?.focus({ preventScroll: true })
  }

  const submit = () => {
    const r = checkAnswer(song, artist, title)
    setResult(r)
    setStep(r.artist && r.title ? 'correct' : 'wrong')
  }

  const playing = state === YT_STATE.PLAYING && active
  const slots = Math.max(1, Math.ceil((maxHeard - 0.05) / SLICE) + (listened ? 1 : 0))
  const winner = players.find((p) => p.id === who)
  const busy = !ready || !video

  return (
    <main className="screen quiz">
      <TopBar
        onHome={onHome}
        right={
          <>
          <YouTubeLink id={video?.id} t={start} />
          <button type="button" className="btn btn-ghost" onClick={() => setStep('scores')}>
            <Trophy size={20} aria-hidden="true" />
            점수판
          </button>
          </>
        }
      >
        <span className="topbar-title">{category.name}</span>
        <span className="q-count">
          <b>{index + 1}</b> / {total}
        </span>
      </TopBar>

      <section className="stage">
        <div className="player-frame">
          <div className="yt-host" ref={hostRef} />
          <div className={`cover ${playing ? 'is-playing' : ''}`}>
            {error ? (
              <div className="cover-msg cover-error">
                <CircleAlert size={32} aria-hidden="true" />
                <p>{errorMessage(error)}</p>
                <p className="cover-sub">[정답 공개하고 넘어가기]로 다음 문제로 갈 수 있어요.</p>
              </div>
            ) : (
              <>
                <Equalizer playing={playing} />
                <p className="cover-label" aria-live="polite">
                  {!ready ? '노래 준비 중…' : playing ? '듣는 중' : listened ? '누가 알까요?' : '[듣기]를 눌러 주세요'}
                </p>
                {needTap && (
                  <div className="tap-hint" role="status">
                    <Pointer size={22} aria-hidden="true" />
                    가운데를 한 번 눌러 주세요
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {(hints.artist > 0 || hints.title > 0) && (
          <div className="hint-board" aria-live="polite" aria-label="힌트">
            {HINT_PARTS.filter((h) => hints[h.key] > 0).map((h) => (
              <div key={h.key} className="hint-line">
                <span className="hint-tag">{h.name}</span>
                <span className="hint-word" aria-label={`${h.name} 힌트: ${maskHint(song[h.key], hints[h.key]).map((c) => c.ch).join('')}`}>
                  {maskHint(song[h.key], hints[h.key]).map((c, i) =>
                    c.sep ? (
                      <span key={i} className={c.ch === ' ' ? 'hint-gap' : 'hint-sep'}>
                        {c.ch === ' ' ? '' : c.ch}
                      </span>
                    ) : (
                      <span key={i} className={`hint-ch ${c.open ? 'is-open' : ''}`}>
                        {c.ch}
                      </span>
                    ),
                  )}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="slices" aria-label="들은 구간">
          {Array.from({ length: slots }, (_, k) => {
            const fill = Math.min(1, Math.max(0, (maxHeard - k * SLICE) / SLICE))
            const cur = active && now >= k * SLICE && now < (k + 1) * SLICE
            return (
              <div key={k} className={`slice ${fill >= 0.98 ? 'is-full' : ''} ${cur ? 'is-current' : ''}`}>
                <span className="slice-fill" style={{ transform: `scaleX(${fill})` }} />
                <span className="slice-label">
                  {k * SLICE}–{(k + 1) * SLICE}초
                </span>
              </div>
            )
          })}
        </div>
      </section>

      <footer className="quiz-actions">
        <div className="qa-left">
          <button type="button" className="btn btn-ghost btn-reveal" onClick={() => { if (active) stopAt(); setStep('reveal') }}>
            <Eye size={20} aria-hidden="true" />
            정답 공개하고 넘어가기
          </button>
          <button type="button" className="btn btn-ghost btn-reveal" onClick={() => { if (active) stopAt(); setStep('skip') }}>
            <CircleCheckBig size={20} aria-hidden="true" />
            맞은 걸로 치고 넘어가기
          </button>
          <button type="button" className="btn btn-mint btn-hint" onClick={() => setStep('hint')}>
            <Lightbulb size={20} aria-hidden="true" />
            힌트
          </button>
        </div>
        <div className="qa-main">
          {!listened ? (
            <button type="button" className="btn btn-primary btn-xl" onClick={listenFromStart} disabled={busy}>
              <Play size={26} fill="currentColor" aria-hidden="true" />
              듣기
            </button>
          ) : (
            <>
              <button type="button" className="btn btn-secondary btn-lg" onClick={listenFromStart} disabled={busy}>
                <RotateCcw size={22} aria-hidden="true" />
                처음부터 다시
              </button>
              <button type="button" className="btn btn-yellow btn-lg" onClick={more} disabled={busy}>
                <FastForward size={22} fill="currentColor" aria-hidden="true" />
                5초만 더!
              </button>
            </>
          )}
          <button type="button" className={`btn ${listened ? 'btn-primary' : 'btn-secondary'} btn-lg`} onClick={openAnswer}>
            <BadgeCheck size={24} aria-hidden="true" />
            정답확인
          </button>
        </div>
      </footer>

      {/* ① 누가 맞히나요? */}
      <Modal open={step === 'who'} onClose={() => setStep(null)} label="누가 맞히나요?" className="modal-wide">
        <div className="modal-head">
          <div>
            <h2 className="modal-title">누가 맞히나요?</h2>
            <p className="modal-body">자기 이름을 눌러 주세요.</p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => setStep(null)}>
            닫고 계속 듣기
          </button>
        </div>
        <div className="who-grid" data-n={players.length}>
          {players.map((p) => (
            <button
              key={p.id}
              type="button"
              className="btn who-btn"
              onClick={() => {
                setWho(p.id)
                setPart('artist')
                setStep('type')
              }}
            >
              <span className="who-name">{p.name}</span>
              {p.chant && <span className="who-chant">“{p.chant}”</span>}
            </button>
          ))}
        </div>
      </Modal>

      {/* 힌트: 가수·제목 중 골라서 한 글자씩 더 보여 주기 */}
      <Modal open={step === 'hint'} onClose={() => setStep(null)} label="힌트" className="modal-wide modal-hint">
        <div className="modal-head">
          <div>
            <h2 className="modal-title">어떤 힌트를 볼까요?</h2>
            <p className="modal-body">누를 때마다 한 글자씩 더 보여 줘요.</p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => setStep(null)}>
            취소
          </button>
        </div>
        <div className="hint-pick">
          {HINT_PARTS.map((h) => {
            const total = letterCount(song[h.key])
            const shown = hints[h.key]
            const done = total === 0 || shown >= total
            return (
              <button
                key={h.key}
                type="button"
                className="btn hint-btn"
                disabled={done}
                onClick={() => {
                  setHints((v) => ({ ...v, [h.key]: Math.min(total, v[h.key] + 1) }))
                  setStep(null)
                }}
              >
                <span className="hint-btn-name">{h.name}</span>
                <span className="hint-btn-meta">
                  {total === 0 ? '정답이 비어 있어요' : done ? '다 보였어요' : shown === 0 ? '첫 글자 보기' : `${shown + 1}글자까지 보기`}
                </span>
              </button>
            )
          })}
        </div>
      </Modal>

      {/* 맞은 걸로 치고 넘어가기: 이름을 고르면 정답으로 치고, 부를지 고르기 */}
      <Modal open={step === 'skip'} onClose={() => setStep(null)} label="맞은 걸로 치고 넘어가기" className="modal-wide">
        <div className="modal-head">
          <div>
            <h2 className="modal-title">누가 맞혔나요?</h2>
            <p className="modal-body">이름을 누르면 정답으로 치고, 노래를 부를지(+3점) 안 부를지(+2점) 골라요.</p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => setStep(null)}>
            취소
          </button>
        </div>
        <div className="who-grid" data-n={players.length}>
          {players.map((p) => (
            <button
              key={p.id}
              type="button"
              className="btn who-btn"
              onClick={() => {
                setWho(p.id)
                setStep('correct')
              }}
            >
              <span className="who-name">{p.name}</span>
              {p.chant && <span className="who-chant">“{p.chant}”</span>}
            </button>
          ))}
        </div>
      </Modal>

      {/* ② 가수, 제목 쓰기 */}
      <Modal open={step === 'type'} onClose={() => setStep(null)} label="정답 쓰기" className="modal-answer">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (part === 'artist') {
              if (artist.trim()) goPart('title')
            } else if (title.trim()) submit()
          }}
        >
          <h2 className="modal-title">
            <span className="accent">{winner?.name}</span>의 정답
          </h2>
          <ol className="answer-steps" aria-label="순서">
            <li className={part === 'artist' ? 'is-on' : 'is-done'}>1 가수</li>
            <li className={part === 'title' ? 'is-on' : ''}>2 노래 제목</li>
          </ol>
          {part === 'artist' ? (
            <label className="field-label answer-one">
              <span className="answer-q">가수는 누구일까요?</span>
              <input
                placeholder="가수"
                ref={artistRef}
                className="field field-lg"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="next"
                data-autofocus
              />
            </label>
          ) : (
            <>
              <p className="answer-prev">
                가수 <b>{artist}</b>
                <button type="button" className="btn-link" onClick={() => goPart('artist')}>
                  고치기
                </button>
              </p>
              <label className="field-label answer-one">
                <span className="answer-q">노래 제목은?</span>
                <input
                  placeholder="노래 제목"
                  ref={titleRef}
                  className="field field-lg"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  enterKeyHint="done"
                />
              </label>
            </>
          )}
          <div className="modal-actions">
            {part === 'artist' ? (
              <button type="button" className="btn btn-secondary" onClick={() => setStep('who')}>
                <ChevronLeft size={20} aria-hidden="true" />
                이름 다시 고르기
              </button>
            ) : (
              <button type="button" className="btn btn-secondary" onClick={() => goPart('artist')}>
                <ChevronLeft size={20} aria-hidden="true" />
                가수로 돌아가기
              </button>
            )}
            {part === 'artist' ? (
              <button type="submit" className="btn btn-primary btn-lg" disabled={!artist.trim()}>
                다음
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            ) : (
              <button type="submit" className="btn btn-primary btn-lg" disabled={!title.trim()}>
                제출
              </button>
            )}
          </div>
        </form>
      </Modal>

      {/* 아쉬워요 */}
      <Modal open={step === 'wrong'} onClose={() => setStep(null)} label="아쉬워요" className="modal-sm">
        <h2 className="modal-title wrong-title">아쉬워요!</h2>
        {result && (
          <ul className="verdict">
            <li className={result.artist ? 'is-ok' : 'is-no'}>
              {result.artist ? <Check size={22} aria-hidden="true" /> : <X size={22} aria-hidden="true" />}
              가수 {result.artist ? '맞았어요' : '틀렸어요'}
            </li>
            <li className={result.title ? 'is-ok' : 'is-no'}>
              {result.title ? <Check size={22} aria-hidden="true" /> : <X size={22} aria-hidden="true" />}
              제목 {result.title ? '맞았어요' : '틀렸어요'}
            </li>
          </ul>
        )}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost btn-accept" onClick={() => setStep('correct')}>
            선생님: 정답으로 인정
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setStep(null)} data-autofocus>
            계속 듣기
          </button>
        </div>
      </Modal>

      {/* 정답! */}
      {step === 'correct' && (
        <Stamp
          name={winner?.name}
          answer={`${song.artist} - ${song.title}`}
          action={
            <div className="stamp-actions">
              <p className="stamp-ask">노래도 불러 볼까요?</p>
              <button type="button" className="btn btn-primary btn-xl" onClick={() => onCorrect(who)} autoFocus>
                <Mic size={24} aria-hidden="true" />
                부르기 <span className="btn-points">+3점</span>
              </button>
              <button type="button" className="btn btn-secondary btn-lg" onClick={() => onNoSing(who)}>
                안 부르고 {index + 1 >= total ? '결과 보기' : '다음 문제'} <span className="btn-points">+2점</span>
              </button>
            </div>
          }
        />
      )}

      {/* 정답 공개 */}
      <Modal open={step === 'reveal'} onClose={() => setStep(null)} label="정답 공개" className="modal-sm">
        <h2 className="modal-title">정답은…</h2>
        <p className="reveal-answer">
          <span className="reveal-artist">{song.artist || '(가수 미입력)'}</span>
          <span className="reveal-title">{song.title || '(제목 미입력)'}</span>
        </p>
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setStep(null)}>
            취소
          </button>
          <button type="button" className="btn btn-primary" onClick={onReveal} data-autofocus>
            {index + 1 >= total ? '결과 보기' : '다음 문제'}
          </button>
        </div>
      </Modal>

      <Scoreboard open={step === 'scores'} onClose={() => setStep(null)} players={players} roundScores={roundScores} totals={totals} showTotals={showTotals} />
    </main>
  )
}
