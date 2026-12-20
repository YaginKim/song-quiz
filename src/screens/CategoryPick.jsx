import { useState } from 'react'
import { CircleCheck, Music, Shuffle, Play, ListChecks, Check, ChevronRight } from 'lucide-react'
import { TopBar, Modal } from '../components/ui.jsx'
import { playableSongs, allSongsCategory, mixCategory, countOptions, nearestOption, ALL_ID } from '../lib/storage.js'

// 지난번에 고른 분류 묶음은 이번 모임 동안 기억해 둔다
const MIX_KEY = 'songQuiz.mix'
const loadMix = () => {
  try {
    const v = JSON.parse(sessionStorage.getItem(MIX_KEY))
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

export default function CategoryPick({ onHome, data, playedIds, players, onPick }) {
  const categories = data.categories
  const [picking, setPicking] = useState(null) // 문제 수를 고르는 중인 분류
  const [count, setCount] = useState(0)
  const noneReady = categories.every((c) => playableSongs(c).length === 0)
  const all = allSongsCategory(data)
  const ready = categories.filter((c) => playableSongs(c).length > 0)
  const [mixOpen, setMixOpen] = useState(false)
  const [mixIds, setMixIds] = useState(() => loadMix().filter((id) => ready.some((c) => c.id === id)))
  const mix = mixIds.length ? mixCategory(data, mixIds) : null
  const rawMix = ready.filter((c) => mixIds.includes(c.id)).reduce((n, c) => n + playableSongs(c).length, 0)
  const toggleMix = (id) =>
    setMixIds((ids) => {
      const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
      try {
        sessionStorage.setItem(MIX_KEY, JSON.stringify(next))
      } catch {
        /* 무시 */
      }
      return next
    })

  const total = picking ? playableSongs(picking).length : 0
  const options = countOptions(total)

  const open = (c) => {
    const n = playableSongs(c).length
    setPicking(c)
    setCount(nearestOption(countOptions(n), c.questionCount))
  }

  return (
    <main className="screen">
      <TopBar onHome={onHome} right={<span className="topbar-meta">참가자 {players.length}명</span>}>
        <span className="topbar-title">분류 고르기</span>
      </TopBar>
      <section className="cats">
        {categories.length === 0 && <p className="empty">분류가 아직 없어요. 관리자 화면에서 만들어 주세요.</p>}
        <div className="cat-grid" data-count={Math.min(categories.length, 6)}>
          {categories.map((c) => {
            const n = playableSongs(c).length
            const played = playedIds.includes(c.id)
            return (
              <button key={c.id} type="button" className="btn cat-btn" disabled={n === 0} onClick={() => open(c)}>
                <span className="cat-name">{c.name}</span>
                {n === 0 ? (
                  <span className="cat-meta">{c.songs.length === 0 ? '노래가 아직 없어요' : '맞출 노래 링크가 없어요'}</span>
                ) : (
                  <span className="cat-meta">
                    <Music size={18} aria-hidden="true" /> 노래 {n}곡
                  </span>
                )}
                {played && (
                  <span className="cat-played">
                    <CircleCheck size={18} aria-hidden="true" /> 했어요
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* 맨 끝: 모든 분류를 합친 [전체 노래] + 원하는 분류만 [골라서 합치기] */}
        <div className="cat-all-row">
          <button type="button" className="btn cat-all" disabled={all.songs.length === 0} onClick={() => open(all)}>
            <Shuffle size={24} aria-hidden="true" />
            <span className="cat-all-text">
              <span className="cat-all-name">전체 노래</span>
              <span className="cat-all-meta">
                {all.songs.length === 0 ? '노래가 아직 없어요' : `모든 분류 섞어서 · 노래 ${all.songs.length}곡`}
              </span>
            </span>
            {playedIds.includes(ALL_ID) && (
              <span className="cat-all-played">
                <CircleCheck size={18} aria-hidden="true" /> 했어요
              </span>
            )}
          </button>
          <button type="button" className="btn cat-all cat-mix" disabled={ready.length < 2} onClick={() => setMixOpen(true)}>
            <ListChecks size={24} aria-hidden="true" />
            <span className="cat-all-text">
              <span className="cat-all-name">골라서 합치기</span>
              <span className="cat-all-meta">{ready.length < 2 ? '노래 있는 분류가 2개 이상 필요해요' : '원하는 분류만 섞어서'}</span>
            </span>
          </button>
        </div>

        {noneReady && (
          <div className="cat-hint" role="note">
            <p>
              문제로 낼 노래가 아직 없어요. 처음 화면의 <b>[관리자로 입장하기]</b>에서 노래와 <b>맞출 노래 링크</b>를 넣어 주세요.
            </p>
            <p className="muted">
              노래를 넣은 뒤 관리자 화면 위쪽의 [사이트에 올리기]를 누르면, 1~2분 뒤부터 어느 기기에서 열어도 같은 노래가 나와요.
            </p>
          </div>
        )}
      </section>

      {/* 어떤 분류를 합칠까요? */}
      <Modal open={mixOpen} onClose={() => setMixOpen(false)} label="어떤 분류를 합칠까요?" className="modal-wide modal-count modal-mix">
        <div className="modal-head">
          <div>
            <h2 className="modal-title">어떤 분류를 합칠까요?</h2>
            <p className="modal-body">고른 분류의 노래를 모두 섞어서 내요. 2개 이상 골라 주세요.</p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => setMixOpen(false)}>
            취소
          </button>
        </div>
        <div className="mix-grid" role="group" aria-label="합칠 분류">
          {ready.map((c) => {
            const on = mixIds.includes(c.id)
            return (
              <button
                key={c.id}
                type="button"
                role="checkbox"
                aria-checked={on}
                className={`btn mix-btn ${on ? 'is-on' : ''}`}
                onClick={() => toggleMix(c.id)}
              >
                <span className="mix-box" aria-hidden="true">
                  {on && <Check size={20} strokeWidth={3} />}
                </span>
                <span className="mix-name">{c.name}</span>
                <span className="mix-meta">{playableSongs(c).length}곡</span>
              </button>
            )
          })}
        </div>
        <div className="modal-actions mix-actions">
          <p className="mix-sum" aria-live="polite">
            {mixIds.length === 0
              ? '아직 고른 분류가 없어요.'
              : `${mixIds.length}개 분류 · 노래 ${mix.songs.length}곡${rawMix > mix.songs.length ? ` (겹치는 ${rawMix - mix.songs.length}곡은 한 번만)` : ''}`}
          </p>
          <button
            type="button"
            className="btn btn-primary btn-lg"
            disabled={mixIds.length < 2}
            onClick={() => {
              setMixOpen(false)
              open(mix)
            }}
          >
            다음 · 몇 곡 할지 고르기
            <ChevronRight size={22} aria-hidden="true" />
          </button>
        </div>
      </Modal>

      {/* 몇 곡 할까요? */}
      <Modal open={!!picking} onClose={() => setPicking(null)} label="몇 곡 할까요?" className="modal-wide modal-count">
        <div className="modal-head">
          <div>
            <h2 className="modal-title">
              <span className="accent">{picking?.name}</span> 몇 곡 할까요?
            </h2>
            <p className="modal-body">노래 {total}곡 중에서 무작위로 나와요.</p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => setPicking(null)}>
            취소
          </button>
        </div>
        <div className="count-grid" role="radiogroup" aria-label="문제 수">
          {options.map((k) => {
            const isAll = k === total
            const on = count === k
            return (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={on}
                className={`btn count-btn ${on ? 'is-on' : ''} ${isAll ? 'is-all' : ''}`}
                onClick={() => setCount(k)}
              >
                {isAll ? `전체 ${total}곡` : `${k}곡`}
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
              const c = picking
              setPicking(null)
              onPick(c, count)
            }}
          >
            <Play size={22} fill="currentColor" aria-hidden="true" />
            {count === total ? `전체 ${total}곡 시작` : `${count}곡 시작`}
          </button>
        </div>
      </Modal>
    </main>
  )
}
