import { useCallback, useEffect, useRef, useState } from 'react'
import { RotateCw } from 'lucide-react'
import Home from './screens/Home.jsx'
import Tutorial from './screens/Tutorial.jsx'
import { PlayerCount, PlayerNames } from './screens/Setup.jsx'
import CategoryPick from './screens/CategoryPick.jsx'
import Quiz from './screens/Quiz.jsx'
import Sing from './screens/Sing.jsx'
import Results from './screens/Results.jsx'
import Admin from './screens/Admin.jsx'
import { ConfirmDialog, Toast } from './components/ui.jsx'
import { FALLBACK, fetchDefaults, loadLocal, saveLocal, playableSongs, shuffle } from './lib/storage.js'

// 게임이 진행 중인 화면: 처음으로 갈 때 확인을 묻는다
const IN_GAME = ['count', 'names', 'category', 'quiz', 'sing', 'results']

// 패드에서 유튜브 앱에 다녀오는 사이 Safari가 페이지를 새로 고쳐도 이어서 하도록
// 진행 상태를 이 탭(sessionStorage)에 저장해 둔다
const GAME_KEY = 'songQuiz.game.v1'
function loadGame() {
  try {
    const g = JSON.parse(sessionStorage.getItem(GAME_KEY) || 'null')
    return g && IN_GAME.includes(g.screen) ? g : null
  } catch {
    return null
  }
}

export default function App() {
  const [resume] = useState(loadGame)
  const [data, setDataRaw] = useState(null)
  const [saved, setSaved] = useState(true)
  const [screen, setScreen] = useState(resume?.screen ?? 'home')
  const [players, setPlayers] = useState(resume?.players ?? [])
  const [count, setCount] = useState(resume?.count ?? null)
  const [rounds, setRounds] = useState(resume?.rounds ?? []) // [{ categoryId, name, scores: { [playerId]: n } }]
  const [game, setGame] = useState(resume?.game ?? null) // { category: { id, name }, queue, index }
  const [winnerId, setWinnerId] = useState(resume?.winnerId ?? null)
  const [askHome, setAskHome] = useState(false)
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)

  // 처음 열면: 이 기기에 저장된 목록 → 없으면 사이트 기본 목록
  useEffect(() => {
    const local = loadLocal()
    if (local) setDataRaw(local)
    else fetchDefaults().then(setDataRaw, () => setDataRaw(FALLBACK))
  }, [])

  const setData = useCallback((fn) => {
    setDataRaw((d) => {
      const next = fn(d)
      setSaved(saveLocal(next))
      return next
    })
  }, [])

  useEffect(() => {
    try {
      if (IN_GAME.includes(screen)) sessionStorage.setItem(GAME_KEY, JSON.stringify({ screen, players, count, rounds, game, winnerId }))
      else sessionStorage.removeItem(GAME_KEY)
    } catch {
      /* 저장 못 해도 게임은 계속 */
    }
  }, [screen, players, count, rounds, game, winnerId])

  const notify = useCallback((text) => {
    clearTimeout(toastTimer.current)
    setToast({ text, key: Date.now() })
    toastTimer.current = setTimeout(() => setToast(null), 2600)
  }, [])

  const goHome = () => {
    setScreen('home')
    setGame(null)
    setRounds([])
    setAskHome(false)
  }
  const requestHome = () => (IN_GAME.includes(screen) ? setAskHome(true) : goHome())

  const totals = rounds.reduce((acc, r) => {
    for (const [id, n] of Object.entries(r.scores)) acc[id] = (acc[id] || 0) + n
    return acc
  }, {})

  const startCategory = (cat) => {
    const songs = shuffle(playableSongs(cat)).slice(0, Math.min(cat.questionCount, playableSongs(cat).length))
    setGame({ category: { id: cat.id, name: cat.name }, queue: songs, index: 0 })
    setRounds((r) => [...r, { categoryId: cat.id, name: cat.name, scores: {} }])
    setScreen('quiz')
  }

  const nextQuestion = () => {
    if (game.index + 1 >= game.queue.length) setScreen('results')
    else {
      setGame((g) => ({ ...g, index: g.index + 1 }))
      setScreen('quiz')
    }
  }

  const award = (friendIds, winner = winnerId) => {
    const add = { [winner]: 2 }
    for (const f of friendIds) add[f] = (add[f] || 0) + 1
    setRounds((rs) => {
      const last = rs[rs.length - 1]
      const scores = { ...last.scores }
      for (const [id, n] of Object.entries(add)) scores[id] = (scores[id] || 0) + n
      return [...rs.slice(0, -1), { ...last, scores }]
    })
    const name = (id) => players.find((p) => p.id === id)?.name
    notify([`+2 ${name(winner)}`, ...friendIds.map((f) => `+1 ${name(f)}`)].join(', '))
    nextQuestion()
  }

  if (!data) return <div className="boot" aria-busy="true" />

  const round = rounds[rounds.length - 1]
  const song = game?.queue[game.index]

  let view = null
  if (screen === 'home') view = <Home onStart={() => setScreen('tutorial')} onAdmin={() => setScreen('admin')} />
  else if (screen === 'tutorial') view = <Tutorial onHome={requestHome} onDone={() => setScreen('count')} />
  else if (screen === 'count')
    view = (
      <PlayerCount
        onHome={requestHome}
        initial={count}
        onPick={(n) => {
          setCount(n)
          setScreen('names')
        }}
      />
    )
  else if (screen === 'names')
    view = (
      <PlayerNames
        onHome={requestHome}
        count={count}
        initialPlayers={players}
        onBack={() => setScreen('count')}
        onDone={(ps) => {
          setPlayers(ps)
          setRounds([])
          setScreen('category')
        }}
      />
    )
  else if (screen === 'category')
    view = (
      <CategoryPick
        onHome={requestHome}
        categories={data.categories}
        players={players}
        playedIds={rounds.map((r) => r.categoryId)}
        onPick={startCategory}
      />
    )
  else if (screen === 'quiz' && song)
    view = (
      <Quiz
        onHome={requestHome}
        category={game.category}
        song={song}
        index={game.index}
        total={game.queue.length}
        players={players}
        roundScores={round.scores}
        totals={totals}
        showTotals={rounds.length > 1}
        onCorrect={(id) => {
          setWinnerId(id)
          setScreen('sing')
        }}
        onReveal={nextQuestion}
        onSkipCorrect={(id) => award([], id)}
      />
    )
  else if (screen === 'sing' && song)
    view = (
      <Sing
        onHome={requestHome}
        category={game.category}
        song={song}
        winner={players.find((p) => p.id === winnerId)}
        players={players}
        isLast={game.index + 1 >= game.queue.length}
        onDone={award}
      />
    )
  else if (screen === 'results' && round)
    view = <Results onHome={requestHome} players={players} rounds={rounds} totals={totals} onAnother={() => setScreen('category')} />
  else if (screen === 'admin')
    view = (
      <Admin
        data={data}
        setData={setData}
        saved={saved}
        notify={notify}
        onHome={goHome}
        onResetDefaults={async () => {
          try {
            const next = await fetchDefaults()
            setData(() => next)
            notify('사이트 기본 목록으로 되돌렸어요')
            return next
          } catch {
            notify('기본 목록을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.')
            return null
          }
        }}
      />
    )

  return (
    <>
      {view}
      <ConfirmDialog
        open={askHome}
        title="게임을 그만두고 처음으로 갈까요?"
        body="지금까지의 점수는 사라져요."
        confirmLabel="처음으로 가기"
        cancelLabel="계속하기"
        danger
        onConfirm={goHome}
        onCancel={() => setAskHome(false)}
      />
      {/* 결과 화면에서는 1등 문구를 가리지 않게 아래쪽에 */}
      <Toast message={toast} placement={screen === 'results' ? 'bottom' : 'top'} />
      <div className="rotate-notice" role="alert">
        <RotateCw size={48} aria-hidden="true" />
        <p>가로로 돌려 주세요</p>
        <span>이 게임은 가로 화면에 맞춰져 있어요.</span>
      </div>
    </>
  )
}
