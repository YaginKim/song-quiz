import { useState } from 'react'
import { Shapes, Play, ExternalLink, CircleCheck } from 'lucide-react'
import { TopBar, Modal } from '../components/ui.jsx'
import { quizReady, quizCountOptions } from '../lib/storage.js'
import { parseYouTube, appUrl, opensInApp } from '../lib/youtube.js'

// 다른 퀴즈 고르기: 사이트 안에서 문제를 내거나(시각이 다 들어 있으면) 유튜브로 열기
export default function Extras({ onHome, quizzes, doneIds, onStart }) {
  const [picking, setPicking] = useState(null)
  const [count, setCount] = useState(0)
  const options = picking ? quizCountOptions(picking.count) : []

  const open = (q) => {
    const opts = quizCountOptions(q.count)
    setPicking(q)
    setCount(opts[0])
  }

  return (
    <main className="screen">
      <TopBar onHome={onHome}>
        <span className="topbar-title">다른 퀴즈 맞추기</span>
      </TopBar>
      <section className="cats">
        {quizzes.length === 0 && <p className="empty">퀴즈가 아직 없어요. 관리자 화면에서 넣어 주세요.</p>}
        <div className="cat-grid" data-count={Math.min(quizzes.length, 6)}>
          {quizzes.map((q) => {
            const ready = quizReady(q)
            const video = parseYouTube(q.url)
            const done = doneIds.includes(q.id)
            if (ready)
              return (
                <button key={q.id} type="button" className="btn cat-btn" onClick={() => open(q)}>
                  <Shapes size={30} aria-hidden="true" className="cat-icon" />
                  <span className="cat-name">{q.name}</span>
                  <span className="cat-meta">문제 {q.count}개</span>
                  {done && (
                    <span className="cat-played">
                      <CircleCheck size={18} aria-hidden="true" /> 했어요
                    </span>
                  )}
                </button>
              )
            // 아직 구간 시각이 없으면 유튜브(패드·폰은 앱)로 연다
            return (
              <a
                key={q.id}
                className={`btn cat-btn ${video ? 'is-link' : ''}`}
                href={video ? appUrl(video.id, 0) : undefined}
                aria-disabled={!video}
                {...(video && !opensInApp() ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                <Shapes size={30} aria-hidden="true" className="cat-icon" />
                <span className="cat-name">{q.name}</span>
                <span className="cat-meta">
                  {video ? (
                    <>
                      <ExternalLink size={18} aria-hidden="true" /> {opensInApp() ? '유튜브 앱으로 보기' : '유튜브로 보기'}
                    </>
                  ) : (
                    '링크가 아직 없어요'
                  )}
                </span>
              </a>
            )
          })}
        </div>
        <p className="extras-note muted">
          유튜브 퀴즈 영상에서 문제를 무작위로 골라 내요. 관리자 화면에서 문제 시각을 넣기 전에는 유튜브로 열려요.
        </p>
      </section>

      <Modal open={!!picking} onClose={() => setPicking(null)} label="몇 문제 할까요?" className="modal-wide modal-count">
        <div className="modal-head">
          <div>
            <h2 className="modal-title">
              <span className="accent">{picking?.name}</span> 몇 문제 할까요?
            </h2>
            <p className="modal-body">문제 {picking?.count}개 중에서 무작위로 나와요.</p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => setPicking(null)}>
            취소
          </button>
        </div>
        <div className="count-grid" role="radiogroup" aria-label="문제 수">
          {options.map((k) => {
            const isAll = k === picking?.count
            return (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={count === k}
                className={`btn count-btn ${count === k ? 'is-on' : ''} ${isAll ? 'is-all' : ''}`}
                onClick={() => setCount(k)}
              >
                {isAll ? `전체 ${k}문제` : `${k}문제`}
              </button>
            )
          })}
        </div>
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-primary btn-lg"
            data-autofocus
            onClick={() => {
              const q = picking
              setPicking(null)
              onStart(q, count)
            }}
          >
            <Play size={22} fill="currentColor" aria-hidden="true" />
            {count === picking?.count ? `전체 ${count}문제 시작` : `${count}문제 시작`}
          </button>
        </div>
      </Modal>
    </main>
  )
}
