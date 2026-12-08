// 점수 높은 순, 동점은 같은 등수(1, 1, 3…)
export function rankPlayers(players, scores) {
  const list = players
    .map((player, order) => ({ player, order, score: scores[player.id] || 0 }))
    .sort((a, b) => b.score - a.score || a.order - b.order)
  let prev = null
  let rank = 0
  return list.map((item, i) => {
    if (item.score !== prev) {
      rank = i + 1
      prev = item.score
    }
    return { ...item, rank }
  })
}
