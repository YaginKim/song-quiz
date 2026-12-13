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
import Extras from './screens/Extras.jsx'
import VideoQuiz from './screens/VideoQuiz.jsx'
import { ConfirmDialog, Toast } from './components/ui.jsx'
import { FALLBACK, loadLocal, saveLocal, playableSongs, shuffle } from './lib/storage.js'
import { fetchSite, loadMeta, saveMeta, sameList, publish } from './lib/sync.js'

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
  const [dirty, setDirty] = useState(false) // 이 기기에서 고쳤지만 사이트에 아직 안 올림
  const [pending, setPending] = useState(0) // 올렸는데 사이트에 아직 반영 안 된 목록의 시각
  const [siteNewer, setSiteNewer] = useState(null) // 안 올린 수정이 있는데 다른 기기가 더 새 목록을 올린 경우 그 목록
  const [screen, setScreen] = useState(resume?.screen ?? 'home')
  const [players, setPlayers] = useState(resume?.players ?? [])
  const [count, setCount] = useState(resume?.count ?? null)
  const [rounds, setRounds] = useState(resume?.rounds ?? []) // [{ categoryId, name, scores: { [playerId]: n } }]
  const [game, setGame] = useState(resume?.game ?? null) // { category: { id, name }, queue, index }
  const [winnerId, setWinnerId] = useState(resume?.winnerId ?? null)
  const [askHome, setAskHome] = useState(false)
  const [vq, setVq] = useState(null) // 다른 퀴즈 진행: { quiz, queue }
  const [vqDone, setVqDone] = useState([])
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)

  // 노래 목록은 사이트(songs.json)가 원본: 어느 기기에서 열어도 같은 목록.
  // 이 기기에서 고치고 아직 안 올린 내용이 있을 때만 이 기기 목록을 쓴다.
  const adopt = useCallback((site) => {
    setDataRaw(site)
    saveLocal(site)
    saveMeta({ base: site.updatedAt, dirty: false })
    setDirty(false)
    setSiteNewer(null)
  }, [])

  const syncFromSite = useCallback(
    (first = false) => {
      const local = loadLocal()
      let meta = loadMeta()
      return fetchSite().then(
        (site) => {
          if (!local) return adopt(site)
          // 예전 버전에서 넣어 둔 목록: 사이트와 다르면 안 올린 수정으로 본다
          if (!meta) meta = { base: 0, dirty: !sameList(local, site) }
          if (!meta.dirty || sameList(local, site)) {
            // 방금 올렸는데 사이트 반영(1분쯤)이 아직이면 이 기기 목록을 잠시 쓴다
            if (site.updatedAt >= meta.base) return adopt(site)
            if (first) setDataRaw(local)
            setPending(meta.base)
            return
          }
          saveMeta(meta)
          if (first) setDataRaw(local)
          setDirty(true)
          setSiteNewer(site.updatedAt > meta.base ? site : null)
        },
        () => {
          // 인터넷이 안 되면 이 기기에 있는 목록으로
          if (first) setDataRaw(local || FALLBACK)
          if (meta?.dirty) setDirty(true)
        },
      )
    },
    [adopt],
  )

  useEffect(() => {
    syncFromSite(true)
  }, [syncFromSite])

  // 다른 기기에서 올린 목록을 받도록: 앱으로 돌아올 때 처음 화면이면 다시 확인
  const screenRef = useRef(screen)
  screenRef.current = screen
  useEffect(() => {
    const onShow = () => {
      if (document.visibilityState === 'visible' && screenRef.current === 'home') syncFromSite()
    }
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [syncFromSite])

  const setData = useCallback((fn) => {
    setDataRaw((d) => {
      const next = fn(d)
      setSaved(saveLocal(next))
      return next
    })
    saveMeta({ ...(loadMeta() || { base: 0 }), dirty: true })
    setDirty(true)
  }, [])

  // 사이트에 올리기 (GitHub에 songs.json 저장)
  const publishNow = useCallback(
    async (token, { force = false } = {}) => {
      const next = await publish(data, token, { base: loadMeta()?.base || 0, force })
      setDataRaw(next)
      setSaved(saveLocal(next))
      saveMeta({ base: next.updatedAt, dirty: false })
      setDirty(false)
      setSiteNewer(null)
      return next
    },
    [data],
  )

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
    setVq(null)
    setAskHome(false)
  }
  const requestHome = () => (IN_GAME.includes(screen) ? setAskHome(true) : goHome())

  const totals = rounds.reduce((acc, r) => {
    for (const [id, n] of Object.entries(r.scores)) acc[id] = (acc[id] || 0) + n
    return acc
  }, {})

  // n곡을 무작위로 (n이 곡 수와 같으면 전체를 섞어서)
  const startCategory = (cat, n) => {
    const pool = playableSongs(cat)
    const songs = shuffle(pool).slice(0, Math.min(n || cat.questionCount, pool.length))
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

  // 맞히고 노래까지 부르면 3점, 맞히기만 하면 2점, 함께 부른 친구는 1점씩
  const award = (friendIds, winner = winnerId, base = 3) => {
    const add = { [winner]: base }
    for (const f of friendIds) add[f] = (add[f] || 0) + 1
    setRounds((rs) => {
      const last = rs[rs.length - 1]
      const scores = { ...last.scores }
      for (const [id, n] of Object.entries(add)) scores[id] = (scores[id] || 0) + n
      return [...rs.slice(0, -1), { ...last, scores }]
    })
    const name = (id) => players.find((p) => p.id === id)?.name
    notify([`+${base} ${name(winner)}`, ...friendIds.map((f) => `+1 ${name(f)}`)].join(', '))
    nextQuestion()
  }

  if (!data) return <div className="boot" aria-busy="true" />

  const round = rounds[rounds.length - 1]
  const song = game?.queue[game.index]

  let view = null
  if (screen === 'home')
    view = <Home onStart={() => setScreen('tutorial')} onExtras={() => setScreen('extras')} onAdmin={() => setScreen('admin')} />
  else if (screen === 'extras')
    view = (
      <Extras
        onHome={goHome}
        quizzes={data.quizzes}
        doneIds={vqDone}
        onStart={(quiz, n) => {
          const order = shuffle(Array.from({ length: quiz.count }, (_, i) => i)).slice(0, n)
          setVq({ quiz, queue: order })
          setScreen('vquiz')
        }}
      />
    )
  else if (screen === 'vquiz' && vq)
    view = (
      <VideoQuiz
        key={vq.queue.join(',')}
        onHome={() => setAskHome(true)}
        quiz={vq.quiz}
        queue={vq.queue}
        onDone={() => {
          setVqDone((d) => [...new Set([...d, vq.quiz.id])])
          setVq(null)
          setScreen('extras')
          notify(`${vq.quiz.name} 끝!`)
        }}
      />
    )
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
        data={data}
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
        onNoSing={(id) => award([], id, 2)}
        onReveal={nextQuestion}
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
        onDone={(friends) => award(friends, winnerId, 3)}
        onNoSing={() => award([], winnerId, 2)}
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
        dirty={dirty}
        pending={pending}
        siteNewer={siteNewer}
        onPublish={publishNow}
        onLoadSite={async () => {
          try {
            const site = await fetchSite()
            adopt(site)
            notify('사이트 목록을 불러왔어요')
            return site
          } catch {
            notify('사이트 목록을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.')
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
