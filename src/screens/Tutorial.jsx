import { useState } from 'react'
import { Megaphone, Ear, Mic, ListMusic, Users, Trophy, ChevronLeft, ChevronRight, Play, SkipForward } from 'lucide-react'
import { TopBar } from '../components/ui.jsx'

const STEPS = [
  { icon: Megaphone, title: '나만의 구호 정하기', body: '각자 자신이 외칠 구호를 정해요.', note: '10글자 이내!' },
  { icon: Ear, title: '듣고, 손 들고, 외치기', body: '노래를 3~5초 정도 듣고 손을 들면서 자신이 정한 구호를 외쳐요.' },
  { icon: ListMusic, title: '제목과 가수 말하기', body: '노래 제목과 가수를 말해요.' },
  { icon: Mic, title: '한 소절 부르기', body: '노래의 도입 / 후렴 / 2절 후렴 중에서 버튼을 누르고 한 소절 불러요.' },
  { icon: Users, title: '친구와 함께 부르기', body: '혼자 부르기 힘들다면 최대 2명을 골라 함께 불러요.' },
  { icon: Trophy, title: '점수', body: '제목과 가수를 모두 맞히면 2점, 함께 부른 친구는 1점씩!', score: true },
]

export default function Tutorial({ onHome, onDone }) {
  const [i, setI] = useState(0)
  const step = STEPS[i]
  const Icon = step.icon
  const last = i === STEPS.length - 1

  return (
    <main className="screen">
      <TopBar
        onHome={onHome}
        right={
          !last && (
            <button type="button" className="btn btn-ghost" onClick={onDone}>
              <SkipForward size={20} aria-hidden="true" />
              건너뛰기
            </button>
          )
        }
      >
        <span className="topbar-title">게임 방법</span>
      </TopBar>
      <section className="tutorial">
        <div className="tut-card" key={i}>
          <div className="tut-num" aria-hidden="true">
            {i + 1}
          </div>
          <div className="tut-text">
            <div className="tut-icon">
              <Icon size={40} strokeWidth={2} aria-hidden="true" />
            </div>
            <h2 className="tut-title">{step.title}</h2>
            <p className="tut-body">{step.body}</p>
            {step.note && <p className="tut-note">{step.note}</p>}
            {step.score && (
              <div className="tut-score">
                <span className="pill pill-mint">맞힌 사람 +2</span>
                <span className="pill pill-yellow">함께 부른 친구 +1</span>
              </div>
            )}
          </div>
        </div>
        <nav className="tut-nav" aria-label="단계 이동">
          <button type="button" className="btn btn-secondary" onClick={() => setI(i - 1)} disabled={i === 0}>
            <ChevronLeft size={22} aria-hidden="true" />
            이전
          </button>
          <div className="dots" role="tablist" aria-label={`${STEPS.length}단계 중 ${i + 1}단계`}>
            {STEPS.map((s, n) => (
              <button
                key={s.title}
                type="button"
                role="tab"
                aria-selected={n === i}
                aria-label={`${n + 1}단계: ${s.title}`}
                className={`dot ${n === i ? 'is-on' : ''}`}
                onClick={() => setI(n)}
              />
            ))}
          </div>
          {last ? (
            <button type="button" className="btn btn-primary btn-lg" onClick={onDone}>
              <Play size={22} fill="currentColor" aria-hidden="true" />
              노맞 시작하기
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => setI(i + 1)}>
              다음
              <ChevronRight size={22} aria-hidden="true" />
            </button>
          )}
        </nav>
      </section>
    </main>
  )
}
