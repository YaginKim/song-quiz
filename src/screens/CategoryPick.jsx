import { CircleCheck, Music } from 'lucide-react'
import { TopBar } from '../components/ui.jsx'
import { playableSongs } from '../lib/storage.js'

export default function CategoryPick({ onHome, categories, playedIds, players, onPick }) {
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
            const q = Math.min(c.questionCount, n)
            const played = playedIds.includes(c.id)
            return (
              <button key={c.id} type="button" className="btn cat-btn" disabled={n === 0} onClick={() => onPick(c)}>
                <span className="cat-name">{c.name}</span>
                {n === 0 ? (
                  <span className="cat-meta">노래가 아직 없어요</span>
                ) : (
                  <span className="cat-meta">
                    <Music size={18} aria-hidden="true" /> {q}문제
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
      </section>
    </main>
  )
}
