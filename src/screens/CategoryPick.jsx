import { useState } from 'react'
import { CircleCheck, Music, Shuffle, Play } from 'lucide-react'
import { TopBar, Modal } from '../components/ui.jsx'
import { playableSongs, allSongsCategory, countOptions, nearestOption, ALL_ID } from '../lib/storage.js'

export default function CategoryPick({ onHome, data, playedIds, players, onPick }) {
  const categories = data.categories
  const [picking, setPicking] = useState(null) // 문제 수를 고르는 중인 분류
  const [count, setCount] = useState(0)
  const noneReady = categories.every((c) => playableSongs(c).length === 0)
  const all = allSongsCategory(data)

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

        {/* 모든 분류를 합친 [전체 노래]: 항상 맨 끝에 */}
        <button type="button" className="btn cat-all" disabled={all.songs.length === 0} onClick={() => open(all)}>
          <Shuffle size={24} aria-hidden="true" />
          <span className="cat-all-name">전체 노래</span>
          <span className="cat-all-meta">
            {all.songs.length === 0 ? '노래가 아직 없어요' : `모든 분류 섞어서 · 노래 ${all.songs.length}곡`}
          </span>
          {playedIds.includes(ALL_ID) && (
            <span className="cat-all-played">
              <CircleCheck size={18} aria-hidden="true" /> 했어요
            </span>
          )}
        </button>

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
