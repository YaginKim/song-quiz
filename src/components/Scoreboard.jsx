import { Modal } from './ui.jsx'
import { rankPlayers } from '../lib/rank.js'

export default function Scoreboard({ open, onClose, players, roundScores, totals, showTotals }) {
  const ranked = rankPlayers(players, roundScores)
  return (
    <Modal open={open} onClose={onClose} label="점수판" className="modal-wide">
      <h2 className="modal-title">점수판</h2>
      <ol className="board">
        {ranked.map(({ player, score, rank }) => (
          <li key={player.id} className="board-row">
            <span className="board-rank">{rank}</span>
            <span className="board-name">{player.name}</span>
            <span className="board-score">{score}<small>점</small></span>
            {showTotals && <span className="board-total">누적 {totals[player.id] || 0}</span>}
          </li>
        ))}
      </ol>
      <div className="modal-actions">
        <button type="button" className="btn btn-primary" onClick={onClose} data-autofocus>
          닫기
        </button>
      </div>
    </Modal>
  )
}
