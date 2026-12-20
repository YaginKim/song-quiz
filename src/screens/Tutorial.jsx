import { useState } from 'react'
import { Megaphone, Ear, Mic, ListMusic, Users, Trophy, LayoutGrid, ChevronLeft, ChevronRight, Play, SkipForward, Lightbulb } from 'lucide-react'
import { TopBar } from '../components/ui.jsx'

const STEPS = [
  { icon: Megaphone, title: '나만의 구호 정하기', body: '각자 자신이 외칠 구호를 정해요.', note: '10글자 이내!' },
  {
    icon: LayoutGrid,
    title: '분류와 곡 수 고르기',
    body: '분류를 고르고 몇 곡 할지 정해요. 10곡부터 5곡씩 고를 수 있고, [전체]를 고르면 그 분류의 노래를 모두 해요.',
    note: '[전체 노래]는 모든 분류를, [골라서 합치기]는 원하는 분류만 섞어서 내요!',
  },
  {
    icon: Ear,
    title: '듣고, 손 들고, 외치기',
    body: '노래를 3~5초 정도 듣고 손을 들면서 자신이 정한 구호를 외쳐요.',
  },
  { icon: ListMusic, title: '가수와 제목 맞히기', body: '가수와 노래 제목을 말하고, 화면에 가수를 먼저 쓰고 [다음], 노래 제목을 쓰고 [제출]해요.' },
  {
    icon: Mic,
    title: '부를지 고르고 한 소절 부르기',
    body: '맞히면 노래를 부를지 골라요. 부른다면 노래방 MR과 음원 중에서 고르고, 도입 / 후렴 / 2절 후렴 버튼을 눌러 한 소절 불러요.',
  },
  { icon: Users, title: '친구와 함께 부르기', body: '혼자 부르기 힘들다면 최대 2명을 골라 함께 불러요.' },
  { icon: Trophy, title: '점수', body: '맞히고 노래까지 부르면 3점, 맞히기만 하면 2점, 함께 불러 준 친구는 1점씩!', score: true },
  {
    icon: Lightbulb,
    title: '힌트',
    body: '모두 30초 넘게 들어도 모르겠거나, 모두 틀렸을 때는 초록색 [힌트]를 볼 수 있어요.',
    note: '가수나 제목을 골라 누를 때마다 한 글자씩 더 보여 줘요. 힌트를 봐도 점수는 그대로!',
  },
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
                <span className="pill pill-mint">맞히고 부르기 +3</span>
                <span className="pill pill-mint">맞히기만 +2</span>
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
