import { House, LayoutGrid, Crown } from 'lucide-react'
import { TopBar } from '../components/ui.jsx'
import { rankPlayers } from '../lib/rank.js'

export default function Results({ onHome, players, rounds, totals, onAnother }) {
  const round = rounds[rounds.length - 1]
  const ranked = rankPlayers(players, round.scores)
  const top = ranked.filter((r) => r.rank === 1 && r.score > 0).map((r) => r.player.name)
  const multi = rounds.length > 1
  const rankedTotal = multi ? rankPlayers(players, totals) : null

  return (
    <main className="screen results">
      <TopBar onHome={onHome}>
        <span className="topbar-title">{round.name} 결과</span>
      </TopBar>
      <section className={`results-body ${multi ? 'is-multi' : ''}`}>
        <div className="result-block">
          {top.length > 0 && (
            <p className="winner-line">
              <Crown size={40} aria-hidden="true" />
              1등 <span>{top.join(', ')}</span>
            </p>
          )}
          <h2 className="panel-title">이번 분류 순위</h2>
          <ol className="board board-big">
            {ranked.map(({ player, score, rank }) => (
              <li key={player.id} className={`board-row ${score > 0 ? `rank-${rank}` : ''}`}>
                <span className="board-rank">{rank === 1 && score > 0 ? <Crown size={22} aria-label="1등" /> : rank}</span>
                <span className="board-name">{player.name}</span>
                <span className="board-score">
                  {score}
                  <small>점</small>
                </span>
              </li>
            ))}
          </ol>
        </div>
        {multi && (
          <div className="result-block">
            <h2 className="panel-title">누적 점수 <span className="muted">{rounds.map((r) => r.name).join(' · ')}</span></h2>
            <ol className="board">
              {rankedTotal.map(({ player, score, rank }) => (
                <li key={player.id} className={`board-row ${score > 0 ? `rank-${rank}` : ''}`}>
                  <span className="board-rank">{rank}</span>
                  <span className="board-name">{player.name}</span>
                  <span className="board-score">
                    {score}
                    <small>점</small>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>
      <footer className="bottom-bar">
        <button type="button" className="btn btn-secondary btn-lg" onClick={onHome}>
          <House size={22} aria-hidden="true" />
          처음으로
        </button>
        <button type="button" className="btn btn-primary btn-lg" onClick={onAnother}>
          <LayoutGrid size={22} aria-hidden="true" />
          다른 분류 하기
        </button>
      </footer>
    </main>
  )
}
