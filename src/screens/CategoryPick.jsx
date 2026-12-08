import { CircleCheck, Music } from 'lucide-react'
import { TopBar } from '../components/ui.jsx'
import { playableSongs } from '../lib/storage.js'

export default function CategoryPick({ onHome, categories, playedIds, players, onPick }) {
  const noneReady = categories.length > 0 && categories.every((c) => playableSongs(c).length === 0)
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
                  <span className="cat-meta">{c.songs.length === 0 ? '노래가 아직 없어요' : '맞출 노래 링크가 없어요'}</span>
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
        {noneReady && (
          <div className="cat-hint" role="note">
            <p>
              문제로 낼 노래가 아직 없어요. 처음 화면의 <b>[관리자로 입장하기]</b>에서 노래와 <b>맞출 노래 링크</b>를 넣어 주세요.
            </p>
            <p className="muted">
              노래 목록은 넣은 기기에만 저장돼요. 다른 기기에서 넣었다면 그 기기에서 [백업 파일 내보내기], 이 기기에서 [백업 파일
              가져오기]를 해 주세요.
            </p>
          </div>
        )}
      </section>
    </main>
  )
}
