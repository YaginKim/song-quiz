import { useEffect, useRef, useState } from 'react'
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Download,
  Upload,
  RotateCcw,
  ChevronDown,
  Headphones,
  Mic,
  CircleCheck,
  CircleAlert,
  Minus,
  X,
  Save,
  ScanSearch,
  LoaderCircle,
  Ban,
  CloudUpload,
  CloudCheck,
  KeyRound,
  CircleHelp,
  Shuffle,
  Lock,
  Shapes,
} from 'lucide-react'
import { TopBar, ConfirmDialog, Modal, YouTubeLink } from '../components/ui.jsx'
import { getToken, setToken, fetchSite, TOKEN_PAGE } from '../lib/sync.js'
import { useYouTubePlayer } from '../lib/useYouTube.js'
import { parseYouTube } from '../lib/youtube.js'
import { checkEmbed, useEmbedStatus, getEmbedStatus } from '../lib/embed.js'
import { formatTime, formatTimeDec, parseTime } from '../lib/time.js'
import { emptySong, exportFile, sanitize, uid, playableSongs, allSongsCategory, ALL_ID, quizReady, quizTimes } from '../lib/storage.js'

export default function Admin({ data, setData, saved, dirty, pending, siteNewer, onHome, onPublish, onLoadSite, notify }) {
  const [selId, setSelId] = useState(data.categories[0]?.id ?? null)
  const [openSong, setOpenSong] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [preview, setPreview] = useState(null)
  const [keyAsk, setKeyAsk] = useState(null) // null | { reason }
  const [adHelp, setAdHelp] = useState(false)
  const [pub, setPub] = useState(null) // null | 'busy' | 'waiting' | 'live'
  const fileRef = useRef(null)
  const waitRef = useRef(null)

  useEffect(() => () => clearInterval(waitRef.current), [])

  // 올린 뒤: 사이트에 새 목록이 나올 때까지 확인 (GitHub Pages 배포는 1분쯤 걸림)
  const waitLive = (stamp) => {
    clearInterval(waitRef.current)
    setPub('waiting')
    const until = Date.now() + 6 * 60 * 1000
    waitRef.current = setInterval(async () => {
      try {
        const site = await fetchSite()
        if (site.updatedAt >= stamp) {
          clearInterval(waitRef.current)
          setPub('live')
          return
        }
      } catch {
        /* 다음에 다시 */
      }
      if (Date.now() > until) {
        clearInterval(waitRef.current)
        setPub(null)
      }
    }, 10000)
  }

  // 새로고침해도 반영을 기다리던 중이면 이어서 확인
  useEffect(() => {
    if (pending) waitLive(pending)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending])

  const doPublish = async (token = getToken(), { force = false } = {}) => {
    if (!token) {
      setKeyAsk({ reason: null })
      return
    }
    setPub('busy')
    try {
      const next = await onPublish(token, { force })
      notify('사이트에 올렸어요. 1~2분 뒤 모든 기기에 나와요.')
      waitLive(next.updatedAt)
    } catch (e) {
      setPub(null)
      if (e.kind === 'token') {
        setToken('')
        setKeyAsk({ reason: '열쇠가 맞지 않거나 기간이 끝났어요. 새 열쇠를 넣어 주세요.' })
      } else if (e.kind === 'permission') {
        setKeyAsk({
          reason: '이 열쇠로는 song-quiz를 고칠 수 없어요. 열쇠를 만들 때 song-quiz 저장소와 Contents: Read and write를 골랐는지 확인해 주세요.',
        })
      } else if (e.kind === 'conflict') {
        setConfirm({
          title: '다른 기기에서 올린 목록이 있어요',
          body: '이 기기에서 고치는 사이 다른 기기가 더 새 목록을 사이트에 올렸어요. 이 기기 목록으로 덮어쓰면 그 목록은 사라져요.',
          confirmLabel: '이 기기 목록으로 덮어쓰기',
          danger: true,
          onConfirm: () => doPublish(token, { force: true }),
        })
      } else notify('올리지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.')
    }
  }

  const cats = data.categories
  const allSel = selId === ALL_ID
  const quizSel = data.quizzes.find((q) => `quiz:${q.id}` === selId) || null
  const sel = allSel || quizSel ? null : cats.find((c) => c.id === selId) || cats[0] || null
  const updateQuiz = (id, patch) => setData((d) => ({ ...d, quizzes: d.quizzes.map((q) => (q.id === id ? { ...q, ...patch } : q)) }))
  const addQuiz = () => {
    const id = uid('q')
    setData((d) => ({ ...d, quizzes: [...d.quizzes, { id, name: `새 퀴즈 ${d.quizzes.length + 1}`, url: '', first: null, every: null, reveal: null, count: null }] }))
    setSelId(`quiz:${id}`)
  }
  const all = allSongsCategory(data)

  const updateCats = (fn) => setData((d) => ({ ...d, categories: fn(d.categories) }))
  const updateCat = (id, patch) => updateCats((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)))
  const updateSong = (catId, songId, fn) =>
    updateCats((cs) => cs.map((c) => (c.id === catId ? { ...c, songs: c.songs.map((s) => (s.id === songId ? fn(s) : s)) } : c)))

  const addCategory = () => {
    const id = uid('c')
    updateCats((cs) => [...cs, { id, name: `새 분류 ${cs.length + 1}`, questionCount: 10, songs: [] }])
    setSelId(id)
  }
  const move = (i, dir) =>
    updateCats((cs) => {
      const a = [...cs]
      const j = i + dir
      if (j < 0 || j >= a.length) return cs
      ;[a[i], a[j]] = [a[j], a[i]]
      return a
    })
  const addSong = () => {
    const s = emptySong()
    updateCat(sel.id, { songs: [...sel.songs, s] })
    setOpenSong(s.id)
  }

  const onImport = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const next = sanitize(JSON.parse(await file.text()))
      const count = next.categories.reduce((n, c) => n + c.songs.length, 0)
      setConfirm({
        title: '백업 파일로 바꿀까요?',
        body: `분류 ${next.categories.length}개, 노래 ${count}곡이 들어 있어요. 지금 목록은 이 파일로 바뀌어요.`,
        confirmLabel: '바꾸기',
        onConfirm: () => {
          setData(() => next)
          setSelId(next.categories[0]?.id ?? null)
          notify('백업 파일을 가져왔어요')
        },
      })
    } catch {
      notify('이 파일은 읽을 수 없어요. 내보내기로 만든 songs.json인지 확인해 주세요.')
    }
  }

  return (
    <main className="screen admin">
      <TopBar
        onHome={onHome}
        right={
          <span className={`save-state ${!saved || dirty ? 'is-bad' : ''}`} role="status">
            {!saved ? <CircleAlert size={18} aria-hidden="true" /> : dirty ? <Save size={18} aria-hidden="true" /> : <CloudCheck size={18} aria-hidden="true" />}
            {!saved ? '저장하지 못했어요' : dirty ? '이 기기에만 저장됨 · 아직 안 올림' : pub === 'waiting' ? '올림 · 사이트에 반영 중' : '모든 기기와 같은 목록'}
          </span>
        }
      >
        <span className="topbar-title">관리자</span>
      </TopBar>

      <div className="admin-tools">
        <button
          type="button"
          className={`btn btn-sm ${dirty ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => doPublish()}
          disabled={pub === 'busy'}
        >
          {pub === 'busy' ? <LoaderCircle size={18} className="spin" aria-hidden="true" /> : <CloudUpload size={18} aria-hidden="true" />}
          {pub === 'busy' ? '올리는 중…' : '사이트에 올리기'}
        </button>
        <p className={`admin-tip ${pub === 'live' ? 'text-ok' : ''}`} role="status">
          {pub === 'waiting'
            ? '올렸어요. 사이트에 반영되는 중이에요(1~2분)…'
            : pub === 'live'
              ? '반영됐어요. 이제 어느 기기에서 열어도 이 목록이 나와요.'
              : dirty
                ? '고친 내용은 [사이트에 올리기]를 눌러야 다른 기기에도 나와요.'
                : '노래를 고친 뒤 [사이트에 올리기]를 누르면 모든 기기에 같은 목록이 나와요.'}
        </p>
        <div className="admin-tools-more">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => exportFile(data)}>
            <Download size={18} aria-hidden="true" />
            백업 내보내기
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()}>
            <Upload size={18} aria-hidden="true" />
            백업 가져오기
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onImport} />
          {dirty && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() =>
                setConfirm({
                  title: '사이트 목록으로 되돌릴까요?',
                  body: '이 기기에서 고치고 아직 올리지 않은 내용이 사라지고, 사이트에 올라가 있는 목록으로 바뀌어요.',
                  confirmLabel: '되돌리기',
                  danger: true,
                  onConfirm: async () => {
                    const next = await onLoadSite()
                    if (next) setSelId(next.categories[0]?.id ?? null)
                  },
                })
              }
            >
              <RotateCcw size={18} aria-hidden="true" />
              고친 것 버리기
            </button>
          )}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAdHelp(true)}>
            <CircleHelp size={18} aria-hidden="true" />
            광고 없이 틀기
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setKeyAsk({ reason: null, change: true })}>
            <KeyRound size={18} aria-hidden="true" />
            올리기 열쇠
          </button>
        </div>
      </div>
      {siteNewer && (
        <div className="admin-banner" role="alert">
          <CircleAlert size={20} aria-hidden="true" />
          <p>다른 기기에서 더 새 목록을 사이트에 올렸어요. 이 기기에서 고친 내용과 달라요.</p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={async () => {
              const next = await onLoadSite()
              if (next) setSelId(next.categories[0]?.id ?? null)
            }}
          >
            사이트 목록 불러오기
          </button>
        </div>
      )}

      <div className="admin-body">
        <nav className="cat-list" aria-label="분류 목록">
          <h2 className="panel-title">분류</h2>
          <ul>
            {cats.map((c, i) => (
              <li key={c.id} className={`cat-item ${sel?.id === c.id ? 'is-on' : ''}`}>
                <button type="button" className="cat-pick" onClick={() => { setSelId(c.id); setOpenSong(null) }} aria-current={sel?.id === c.id}>
                  <span className="cat-item-name">{c.name || '(이름 없음)'}</span>
                  <span className="cat-item-count">{c.songs.length}곡</span>
                </button>
                <div className="cat-order">
                  <button type="button" className="btn-mini" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`${c.name} 위로`}>
                    <ArrowUp size={18} aria-hidden="true" />
                  </button>
                  <button type="button" className="btn-mini" onClick={() => move(i, 1)} disabled={i === cats.length - 1} aria-label={`${c.name} 아래로`}>
                    <ArrowDown size={18} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {/* 자동으로 만들어지는 [전체 노래]: 이름·순서·삭제 없음 */}
          <div className={`cat-item cat-item-all ${allSel ? 'is-on' : ''}`}>
            <button type="button" className="cat-pick" onClick={() => { setSelId(ALL_ID); setOpenSong(null) }} aria-current={allSel}>
              <span className="cat-item-name">
                <Shuffle size={16} aria-hidden="true" /> 전체 노래
              </span>
              <span className="cat-item-count">{all.songs.length}곡</span>
            </button>
          </div>
          <button type="button" className="btn btn-secondary btn-sm cat-add" onClick={addCategory}>
            <Plus size={18} aria-hidden="true" />
            분류 추가
          </button>

          <h2 className="panel-title quiz-list-title">다른 퀴즈</h2>
          <ul>
            {data.quizzes.map((q) => {
              const on = quizSel?.id === q.id
              return (
                <li key={q.id} className={`cat-item ${on ? 'is-on' : ''}`}>
                  <button type="button" className="cat-pick" onClick={() => { setSelId(`quiz:${q.id}`); setOpenSong(null) }} aria-current={on}>
                    <span className="cat-item-name">{q.name || '(이름 없음)'}</span>
                    <span className="cat-item-count">{quizReady(q) ? `${q.count}문제` : '유튜브로'}</span>
                  </button>
                </li>
              )
            })}
          </ul>
          <button type="button" className="btn btn-secondary btn-sm cat-add" onClick={addQuiz}>
            <Plus size={18} aria-hidden="true" />
            퀴즈 추가
          </button>
        </nav>

        <section className="cat-detail">
          {quizSel ? (
            <QuizDetail
              key={quizSel.id}
              quiz={quizSel}
              onChange={(patch) => updateQuiz(quizSel.id, patch)}
              onPreview={setPreview}
              onDelete={() =>
                setConfirm({
                  title: `"${quizSel.name}" 퀴즈를 지울까요?`,
                  confirmLabel: '지우기',
                  danger: true,
                  onConfirm: () => {
                    setData((d) => ({ ...d, quizzes: d.quizzes.filter((q) => q.id !== quizSel.id) }))
                    setSelId(cats[0]?.id ?? null)
                  },
                })
              }
            />
          ) : allSel ? (
            <div className="all-detail">
              <div className="cat-settings">
                <div className="field-label grow">
                  분류 이름
                  <p className="all-name">
                    <Lock size={18} aria-hidden="true" /> 전체 노래
                  </p>
                </div>
                <div className="field-label">
                  기본 문제 수
                  <Stepper value={data.allQuestionCount} onChange={(v) => setData((d) => ({ ...d, allQuestionCount: v }))} />
                </div>
              </div>
              <p className="muted">
                모든 분류의 노래를 합쳐서 내는 분류예요. 다른 분류에 노래를 넣으면 여기도 자동으로 늘어나요. 같은 영상·같은 시작 시각의
                노래가 여러 분류에 있으면 한 번만 나와요.
              </p>
              <p className="muted small">
                지금 노래 {all.songs.length}곡 · 이름을 바꾸거나 지울 수 없고, 기본 문제 수만 정할 수 있어요. 게임 전에 몇 곡 할지 다시 고를 수
                있어요.
              </p>
            </div>
          ) : !sel ? (
            <p className="empty">분류가 없어요. [분류 추가]를 눌러 주세요.</p>
          ) : (
            <>
              <div className="cat-settings">
                <label className="field-label grow">
                  분류 이름
                  <input className="field" value={sel.name} maxLength={30} onChange={(e) => updateCat(sel.id, { name: e.target.value })} />
                </label>
                <div className="field-label">
                  기본 문제 수
                  <Stepper value={sel.questionCount} onChange={(v) => updateCat(sel.id, { questionCount: v })} />
                </div>
                <button
                  type="button"
                  className="btn btn-danger-ghost btn-sm"
                  onClick={() =>
                    setConfirm({
                      title: `"${sel.name}" 분류를 지울까요?`,
                      body: `노래 ${sel.songs.length}곡도 함께 지워져요.`,
                      confirmLabel: '지우기',
                      danger: true,
                      onConfirm: () => {
                        const i = cats.findIndex((c) => c.id === sel.id)
                        updateCats((cs) => cs.filter((c) => c.id !== sel.id))
                        setSelId(cats[i + 1]?.id ?? cats[i - 1]?.id ?? null)
                      },
                    })
                  }
                >
                  <Trash2 size={18} aria-hidden="true" />
                  분류 지우기
                </button>
              </div>
              <div className="cat-meta-row">
                <p className="muted small">
                  게임에 쓸 수 있는 노래 {playableSongs(sel).length}곡 · 게임 전에 몇 곡 할지 고를 때 기본 문제 수가 먼저 선택돼 있어요.
                </p>
                <CheckAll songs={sel.songs} key={sel.id} />
              </div>

              <ul className="song-list">
                {sel.songs.length === 0 && <li className="empty">노래가 아직 없어요. 아래 [노래 추가]를 눌러 주세요.</li>}
                {sel.songs.map((s) => (
                  <SongItem
                    key={s.id}
                    song={s}
                    open={openSong === s.id}
                    onToggle={() => setOpenSong(openSong === s.id ? null : s.id)}
                    onChange={(fn) => updateSong(sel.id, s.id, fn)}
                    onPreview={setPreview}
                    onDelete={() =>
                      setConfirm({
                        title: '이 노래를 지울까요?',
                        body: `${s.artist || '(가수 없음)'} - ${s.title || '(제목 없음)'}`,
                        confirmLabel: '지우기',
                        danger: true,
                        onConfirm: () => updateCat(sel.id, { songs: sel.songs.filter((x) => x.id !== s.id) }),
                      })
                    }
                  />
                ))}
              </ul>
              <button type="button" className="btn btn-primary song-add" onClick={addSong}>
                <Plus size={20} aria-hidden="true" />
                노래 추가
              </button>
            </>
          )}
        </section>
      </div>

      {preview && <PreviewPlayer preview={preview} onClose={() => setPreview(null)} />}

      <AdHelp open={adHelp} onClose={() => setAdHelp(false)} />

      <KeyDialog
        ask={keyAsk}
        onClose={() => setKeyAsk(null)}
        onSave={(token) => {
          setToken(token)
          const change = keyAsk?.change
          setKeyAsk(null)
          if (change && !dirty) notify('열쇠를 저장했어요')
          else doPublish(token)
        }}
      />

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.title}
        body={confirm?.body}
        confirmLabel={confirm?.confirmLabel}
        cancelLabel={confirm?.cancelLabel}
        danger={confirm?.danger}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          confirm?.onConfirm()
          setConfirm(null)
        }}
      />
    </main>
  )
}

// 유튜브 프리미엄 계정으로 광고 없이 틀기 (기기마다 한 번)
function AdHelp({ open, onClose }) {
  return (
    <Modal open={open} onClose={onClose} label="광고 없이 틀기" className="key-dialog">
      <div className="modal-head">
        <h2 className="modal-title">광고 없이 틀기</h2>
        <button type="button" className="btn-mini" onClick={onClose} aria-label="닫기">
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <p className="modal-body">
        사이트 안의 유튜브는 <b>그 브라우저에 로그인된 유튜브 계정</b>으로 재생돼요. 프리미엄 계정으로 로그인해 두면 광고가 안 나와요.
        게임할 기기마다 한 번씩 해 주세요.
      </p>
      <ol className="key-steps">
        <li>
          이 사이트를 여는 브라우저(아이패드는 Safari)에서{' '}
          <a href="https://www.youtube.com/" target="_blank" rel="noopener noreferrer">
            youtube.com
          </a>
          에 들어가 <b>프리미엄 계정으로 로그인</b>해요. (유튜브 앱 말고 브라우저에서)
        </li>
        <li>
          <b>아이패드·아이폰:</b> 설정 → 앱 → Safari → <b>‘크로스 사이트 추적 방지’ 끄기</b>
          <br />
          <span className="muted">(예전 버전은 설정 → Safari)</span>
        </li>
        <li>
          <b>크롬(PC·안드로이드):</b> 설정 → 개인 정보 보호 및 보안 → 서드 파티 쿠키 → <b>youtube.com을 허용</b>에 추가
        </li>
        <li>이 사이트를 새로 고친 뒤 [듣기]를 눌러 확인해요.</li>
      </ol>
      <p className="muted small">
        Safari가 다른 사이트 안에서는 유튜브 로그인을 막아 두기 때문에 2번이 꼭 필요해요(끄면 그 기기의 Safari 전체에 적용돼요). 유튜브 앱으로 열리는 부를 노래는 앱에 로그인된
        계정을 써요. 가수가 영상 안에 직접 넣은 홍보는 프리미엄이어도 나와요.
      </p>
    </Modal>
  )
}

// 처음 한 번만: GitHub에 저장할 수 있는 열쇠(토큰) 넣기
function KeyDialog({ ask, onClose, onSave }) {
  const [value, setValue] = useState('')
  const has = !!getToken()
  const ok = /^(github_pat_|ghp_)\w{20,}$/.test(value.trim())
  return (
    <Modal open={!!ask} onClose={onClose} label="올리기 열쇠" className="key-dialog">
      <div className="modal-head">
        <h2 className="modal-title">올리기 열쇠 넣기</h2>
        <button type="button" className="btn-mini" onClick={onClose} aria-label="닫기">
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      {ask?.reason && <p className="key-reason">{ask.reason}</p>}
      <p className="modal-body">
        사이트에 올리려면 GitHub 열쇠가 필요해요. <b>노래를 고치는 기기에서 한 번만</b> 넣으면 되고, 게임만 하는 기기에는 필요 없어요.
      </p>
      <ol className="key-steps">
        <li>
          YaginKim 계정으로 로그인한 채로{' '}
          <a href={TOKEN_PAGE} target="_blank" rel="noopener noreferrer">
            열쇠 만들기 페이지
          </a>
          를 열어요.
        </li>
        <li>Expiration은 가장 길게 골라요.</li>
        <li>
          Repository access에서 <b>Only select repositories → song-quiz</b>를 골라요.
        </li>
        <li>
          Permissions → Repository permissions → <b>Contents: Read and write</b>로 바꿔요.
        </li>
        <li>
          [Generate token]을 누르고 나온 <b>github_pat_…</b> 글자를 복사해 아래에 붙여 넣어요.
        </li>
      </ol>
      <form
        className="key-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (ok) {
            onSave(value.trim())
            setValue('')
          }
        }}
      >
        <input
          className="field"
          type="password"
          autoComplete="off"
          spellCheck={false}
          placeholder={has ? '이미 넣어 둔 열쇠가 있어요 (바꾸려면 새로 붙여 넣기)' : 'github_pat_…'}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-label="GitHub 열쇠"
          data-autofocus
        />
        <button type="submit" className="btn btn-primary" disabled={!ok}>
          저장하고 올리기
        </button>
      </form>
      <p className="muted small">열쇠는 이 기기에만 저장되고 다른 곳으로 보내지 않아요(GitHub에 저장할 때만 써요).</p>
    </Modal>
  )
}

function Stepper({ value, onChange }) {
  return (
    <div className="stepper">
      <button type="button" className="btn-mini" onClick={() => onChange(Math.max(1, value - 1))} aria-label="한 문제 줄이기">
        <Minus size={18} aria-hidden="true" />
      </button>
      <input
        className="field stepper-input"
        inputMode="numeric"
        value={value}
        aria-label="문제 수"
        onChange={(e) => {
          const n = parseInt(e.target.value.replace(/\D/g, ''), 10)
          onChange(Number.isNaN(n) ? 1 : Math.min(99, Math.max(1, n)))
        }}
      />
      <button type="button" className="btn-mini" onClick={() => onChange(Math.min(99, value + 1))} aria-label="한 문제 늘리기">
        <Plus size={18} aria-hidden="true" />
      </button>
    </div>
  )
}

function SongItem({ song, open, onToggle, onChange, onPreview, onDelete }) {
  const quiz = parseYouTube(song.quiz.url)
  const singOwn = parseYouTube(song.sing.url)
  const sing = singOwn || quiz
  const label = song.artist || song.title ? `${song.artist || '(가수)'} - ${song.title || '(제목)'}` : '새 노래 (아직 비어 있어요)'
  const set = (patch) => onChange((s) => ({ ...s, ...patch }))
  const setQuiz = (patch) => onChange((s) => ({ ...s, quiz: { ...s.quiz, ...patch } }))
  const setSing = (patch) => onChange((s) => ({ ...s, sing: { ...s.sing, ...patch } }))

  return (
    <li className={`song-item ${open ? 'is-open' : ''}`}>
      <button type="button" className="song-summary" onClick={onToggle} aria-expanded={open}>
        <span className="song-label">{label}</span>
        <LinkChip kind="quiz" id={quiz?.id} />
        <LinkChip kind="sing" id={sing?.id} same={!singOwn && !!sing} />
        <ChevronDown size={22} className="song-caret" aria-hidden="true" />
      </button>

      {open && (
        <div className="song-form">
          <div className="form-cols">
            <div className="form-col">
              <label className="field-label">
                가수
                <input className="field" value={song.artist} onChange={(e) => set({ artist: e.target.value })} />
              </label>
              <AliasInput
                label="다른 가수 이름"
                placeholder="예: BTS"
                values={song.artistAliases}
                onChange={(v) => set({ artistAliases: v })}
              />
            </div>
            <div className="form-col">
              <label className="field-label">
                노래 제목
                <input className="field" value={song.title} onChange={(e) => set({ title: e.target.value })} />
              </label>
              <AliasInput
                label="다른 노래 제목"
                placeholder="예: Dynamite"
                values={song.titleAliases}
                onChange={(v) => set({ titleAliases: v })}
              />
            </div>
          </div>
          <p className="muted small">띄어쓰기·대소문자·문장부호는 달라도 정답으로 쳐요. 영어 이름, 줄임말처럼 다르게 쓸 수 있는 답만 추가해 주세요.</p>

          <fieldset className="form-group">
            <legend>
              <Headphones size={18} aria-hidden="true" /> 맞출 노래
            </legend>
            <div className="form-row">
              <UrlField
                kind="quiz"
                value={song.quiz.url}
                onChange={(url) => {
                  const p = parseYouTube(url)
                  setQuiz(p?.t != null ? { url, start: p.t } : { url })
                }}
              />
              <TimeField label="시작 시각" value={song.quiz.start} allowEmpty={false} onCommit={(v) => setQuiz({ start: v ?? 0 })} onPreview={quiz && (() => onPreview({ id: quiz.id, t: song.quiz.start, label: '맞출 노래 · 시작' }))} />
            </div>
            {singOwn && quiz && singOwn.id !== quiz.id && <OrigTimes song={song} quiz={quiz} setQuiz={setQuiz} onPreview={onPreview} />}
          </fieldset>

          <fieldset className="form-group">
            <legend>
              <Mic size={18} aria-hidden="true" /> 부를 노래 (노래방 MR)
            </legend>
            <div className="form-row">
              <UrlField
                kind="sing"
                value={song.sing.url}
                placeholder="비우면 맞출 노래 링크를 써요"
                onChange={(url) => {
                  const p = parseYouTube(url)
                  setSing(p?.t != null && song.sing.intro == null ? { url, intro: p.t } : { url })
                }}
              />
            </div>
            <div className="form-row">
              {[
                ['intro', '도입'],
                ['chorus', '후렴'],
                ['chorus2', '2절 후렴'],
              ].map(([key, name]) => (
                <TimeField
                  key={key}
                  label={name}
                  value={song.sing[key]}
                  onCommit={(v) => setSing({ [key]: v })}
                  onPreview={sing && song.sing[key] != null && (() => onPreview({ id: sing.id, t: song.sing[key], label: `부를 노래 · ${name}` }))}
                />
              ))}
            </div>
          </fieldset>

          <div className="form-foot">
            <YouTubeLink id={quiz?.id} t={song.quiz.start} label="맞출 노래 유튜브에서 보기" />
            <button type="button" className="btn btn-danger-ghost btn-sm" onClick={onDelete}>
              <Trash2 size={18} aria-hidden="true" />
              노래 지우기
            </button>
          </div>
        </div>
      )}
    </li>
  )
}

// 다른 퀴즈(유튜브 퀴즈 영상) 설정: 기본 간격 + 어긋난 문제만 직접 맞춰 고정
function QuizDetail({ quiz, onChange, onPreview, onDelete }) {
  const video = parseYouTube(quiz.url)
  const ready = quizReady(quiz)
  const [n, setN] = useState(1)
  const fixes = quiz.fixes || {}
  const fixedNums = Object.keys(fixes)
    .map(Number)
    .sort((a, b) => a - b)
  const times = quizTimes(quiz, n)
  const end = ready ? quizTimes(quiz, quiz.count).end : null
  const setFix = (k, t) => onChange({ fixes: { ...fixes, [k]: Math.max(0, Math.round(t * 10) / 10) } })
  const clearFix = (k) => {
    const next = { ...fixes }
    delete next[k]
    onChange({ fixes: next })
  }
  const nudge = (d) => {
    const t = times.start + d
    setFix(n, t)
    onPreview({ id: video.id, t, label: `${n}번 문제` })
  }
  return (
    <div className="quiz-detail">
      <div className="cat-settings">
        <label className="field-label grow">
          퀴즈 이름
          <input className="field" value={quiz.name} maxLength={30} onChange={(e) => onChange({ name: e.target.value })} />
        </label>
        <button type="button" className="btn btn-danger-ghost btn-sm" onClick={onDelete}>
          <Trash2 size={18} aria-hidden="true" />
          퀴즈 지우기
        </button>
      </div>
      <label className="field-label">
        유튜브 링크
        <input
          className={`field ${quiz.url && !video ? 'is-bad' : ''}`}
          value={quiz.url}
          inputMode="url"
          autoComplete="off"
          onChange={(e) => onChange({ url: e.target.value.trim() })}
        />
        {quiz.url && !video && <span className="field-error">유튜브 링크가 아니에요.</span>}
      </label>

      <fieldset className="form-group">
        <legend>
          <Shapes size={18} aria-hidden="true" /> 문제 시각
        </legend>
        <p className="muted small form-sub">
          첫 문제가 나오는 시각, 한 문제가 나오고 다음 문제가 나올 때까지의 길이(5.5처럼 소수도 돼요), 문제가 나오고 정답이 보일 때까지의 시간, 전체
          문제 수를 넣어 주세요. 다 넣으면 게임에서 문제를 무작위로 골라 내고, 비어 있으면 유튜브로 열려요.
        </p>
        <div className="form-row">
          <TimeField
            label="첫 문제 시각"
            value={quiz.first}
            onCommit={(v) => onChange({ first: v })}
            onPreview={video && quiz.first != null && (() => onPreview({ id: video.id, t: quiz.first, label: '첫 문제' }))}
          />
          <SecField label="문제 하나 길이" decimal value={quiz.every} onChange={(v) => onChange({ every: v })} />
          <SecField label="정답이 나오는 때" hint="문제 시작 후" decimal value={quiz.reveal} onChange={(v) => onChange({ reveal: v })} />
          <SecField label="전체 문제 수" unit="문제" value={quiz.count} onChange={(v) => onChange({ count: v })} />
        </div>
        {quiz.every > 0 && quiz.reveal >= quiz.every && <p className="field-error">정답이 나오는 때는 문제 하나 길이보다 짧아야 해요.</p>}
        {ready ? (
          <p className="text-ok small">
            준비됐어요. 마지막 문제는 {formatTimeDec(end)}쯤 끝나요. 영상 길이와 맞는지 확인해 주세요.
          </p>
        ) : (
          <p className="muted small">아직 비어 있는 칸이 있어서 게임에서는 유튜브로 열려요.</p>
        )}
        {video && quiz.first != null && quiz.every > 0 && (
          <div className="quiz-check">
            <div className="quiz-preview">
              <label className="field-label">
                확인할 문제
                <input
                  className="field stepper-input"
                  inputMode="numeric"
                  value={n}
                  onChange={(e) => {
                    const v = parseInt(e.target.value.replace(/\D/g, ''), 10)
                    setN(Number.isNaN(v) ? 1 : Math.max(1, Math.min(quiz.count || 999, v)))
                  }}
                />
              </label>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => onPreview({ id: video.id, t: times.start, label: `${n}번 문제` })}>
                <Headphones size={18} aria-hidden="true" />
                {n}번 문제 미리 보기 ({formatTimeDec(times.start)})
              </button>
              {quiz.reveal > 0 && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => onPreview({ id: video.id, t: times.answer, label: `${n}번 정답` })}>
                  정답 부분 ({formatTimeDec(times.answer)})
                </button>
              )}
            </div>
            <div className="quiz-fix">
              <span className="small">
                {n}번 문제 시작이 어긋나면 맞춰 주세요{fixes[n] != null ? ' · 고정됨' : ''}
              </span>
              <div className="quiz-fix-btns">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => nudge(-0.5)}>
                  0.5초 앞으로
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => nudge(0.5)}>
                  0.5초 뒤로
                </button>
                {fixes[n] != null && n !== 1 && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => clearFix(n)}>
                    고정 풀기
                  </button>
                )}
              </div>
              <p className="muted small">
                고정한 문제끼리는 그 사이 문제들의 시각을 고르게 나눠서 맞춰요. 간격이 들쭉날쭉한 영상은 25번, 50번, 75번, 100번처럼 몇 문제만 맞춰
                두면 돼요.
                {fixedNums.length > 0 && ` 고정한 문제: ${fixedNums.map((k) => `${k}번`).join(', ')}`}
              </p>
            </div>
          </div>
        )}
      </fieldset>
    </div>
  )
}

function SecField({ label, value, onChange, unit = '초', hint, decimal = false }) {
  const [text, setText] = useState(value == null ? '' : String(value))
  // 바깥에서 값이 바뀌면(다른 퀴즈 고름 등) 칸도 따라간다
  useEffect(() => {
    setText((t) => (parseFloat(t) === value || (t === '' && value == null) ? t : value == null ? '' : String(value)))
  }, [value])
  return (
    <label className="field-label sec-field">
      <span>
        {label}
        {hint && <span className="muted small"> · {hint}</span>}
      </span>
      <span className="sec-input">
        <input
          className="field"
          inputMode={decimal ? 'decimal' : 'numeric'}
          value={text}
          placeholder="-"
          onChange={(e) => {
            const raw = decimal ? e.target.value.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1') : e.target.value.replace(/\D/g, '')
            setText(raw)
            const v = decimal ? Math.round(parseFloat(raw) * 10) / 10 : parseInt(raw, 10)
            onChange(Number.isNaN(v) ? null : v)
          }}
        />
        <span className="muted">{unit}</span>
      </span>
    </label>
  )
}

// 음원으로 부를 때 구간: 기본은 노래방 MR과 같은 시각, 다를 때만 따로
function OrigTimes({ song, quiz, setQuiz, onPreview }) {
  const has = ['intro', 'chorus', 'chorus2'].some((k) => song.quiz[k] != null)
  const [own, setOwn] = useState(has)
  return (
    <div className="orig-times">
      <label className="check-line">
        <input
          type="checkbox"
          checked={own}
          onChange={(e) => {
            setOwn(e.target.checked)
            if (!e.target.checked) setQuiz({ intro: null, chorus: null, chorus2: null })
          }}
        />
        음원은 도입·후렴 시각이 노래방 MR과 달라요
      </label>
      {!own ? (
        <p className="muted small form-sub">부르기 화면에서 [음원]을 골라도 아래 부를 노래(노래방 MR)의 도입·후렴 시각을 그대로 써요.</p>
      ) : (
        <div className="form-row">
          {[
            ['intro', '도입'],
            ['chorus', '후렴'],
            ['chorus2', '2절 후렴'],
          ].map(([key, name]) => (
            <TimeField
              key={key}
              label={`음원 ${name}`}
              value={song.quiz[key] ?? song.sing[key]}
              onCommit={(v) => setQuiz({ [key]: v })}
              onPreview={(song.quiz[key] ?? song.sing[key]) != null && (() => onPreview({ id: quiz.id, t: song.quiz[key] ?? song.sing[key], label: `음원 · ${name}` }))}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function AliasInput({ label, values, onChange, placeholder }) {
  const [text, setText] = useState('')
  const add = () => {
    const parts = text
      .split(/[,，]/)
      .map((t) => t.trim())
      .filter(Boolean)
    if (!parts.length) return
    onChange([...values, ...parts.filter((p, i) => !values.includes(p) && parts.indexOf(p) === i)])
    setText('')
  }
  return (
    <div className="field-label alias">
      <label>
        <span>
          {label} <span className="muted">(선택, 여러 개)</span>
        </span>
        <span className="alias-row">
          <input
            className="field"
            value={text}
            placeholder={placeholder}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                add()
              }
            }}
            onBlur={add}
          />
          <button type="button" className="btn btn-secondary btn-sm" onMouseDown={(e) => e.preventDefault()} onClick={add} disabled={!text.trim()}>
            <Plus size={18} aria-hidden="true" />
            추가
          </button>
        </span>
      </label>
      {values.length > 0 && (
        <ul className="alias-chips">
          {values.map((v) => (
            <li key={v} className="alias-chip">
              <span>{v}</span>
              <button type="button" className="btn-mini" onClick={() => onChange(values.filter((x) => x !== v))} aria-label={`${v} 지우기`}>
                <X size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function UrlField({ kind, value, onChange, placeholder = 'https://youtu.be/...' }) {
  const parsed = parseYouTube(value)
  const bad = value.trim() && !parsed
  const id = parsed?.id
  // 링크가 바뀌면 잠시 뒤 사이트 안에서 재생되는지 확인
  useEffect(() => {
    if (!id) return
    const t = setTimeout(() => checkEmbed(id), 600)
    return () => clearTimeout(t)
  }, [id])
  return (
    <label className="field-label grow">
      유튜브 링크
      <input
        className={`field ${bad ? 'is-bad' : ''}`}
        value={value}
        inputMode="url"
        placeholder={placeholder}
        aria-invalid={!!bad}
        onChange={(e) => onChange(e.target.value)}
      />
      {bad && <span className="field-error">유튜브 링크가 아니에요. youtu.be/… 또는 youtube.com/watch?v=… 형식으로 넣어 주세요.</span>}
      {id && <EmbedNote kind={kind} id={id} />}
    </label>
  )
}

const EMBED_TEXT = {
  checking: '사이트 안에서 재생되는지 확인하는 중…',
  ok: '사이트 안에서 재생돼요.',
  missing: '영상을 찾을 수 없어요. 링크를 확인해 주세요.',
  unknown: '자동으로 확인하지 못했어요. [미리 듣기]로 한 번 틀어 보면 바로 확인돼요.',
}

function EmbedNote({ kind, id }) {
  const status = useEmbedStatus(id)
  if (!status) return null
  const text =
    status === 'blocked'
      ? kind === 'quiz'
        ? '사이트 안 재생이 막힌 영상이에요. 맞출 노래는 화면을 가리고 소리만 들어야 해서 같은 노래의 다른 영상(공식 뮤직비디오, 가수 이름 뒤에 ‘- Topic’이 붙은 음원 등)으로 바꿔 주세요.'
        : '사이트 안 재생이 막힌 영상이에요. 부르기 화면에서 [도입]·[후렴]·[2절 후렴]을 누르면 패드에서는 유튜브 앱으로 열려요.'
      : EMBED_TEXT[status]
  const tone = status === 'ok' ? 'is-ok' : status === 'checking' ? '' : status === 'blocked' && kind === 'sing' ? 'is-warn' : 'is-bad'
  return (
    <span className={`embed-note ${tone}`} role="status">
      {status === 'checking' ? (
        <LoaderCircle size={16} className="spin" aria-hidden="true" />
      ) : status === 'ok' ? (
        <CircleCheck size={16} aria-hidden="true" />
      ) : status === 'blocked' ? (
        <Ban size={16} aria-hidden="true" />
      ) : (
        <CircleAlert size={16} aria-hidden="true" />
      )}
      <span>{text}</span>
      {status !== 'checking' && (
        <button
          type="button"
          className="embed-recheck"
          onClick={(e) => {
            e.preventDefault()
            checkEmbed(id, { force: true })
          }}
        >
          다시 확인
        </button>
      )}
    </span>
  )
}

// 요약 줄: 링크가 있는지 + 사이트 안 재생 확인 결과
function LinkChip({ kind, id, same }) {
  const status = useEmbedStatus(id)
  const name = kind === 'quiz' ? '맞출 노래' : same ? '부를 노래(같은 링크)' : '부를 노래'
  if (!id)
    return (
      <span className="chip chip-no">
        <CircleAlert size={16} aria-hidden="true" />
        {name} 링크 없음
      </span>
    )
  if (status === 'blocked')
    return (
      <span className={`chip ${kind === 'quiz' ? 'chip-no' : 'chip-warn'}`}>
        <Ban size={16} aria-hidden="true" />
        {kind === 'quiz' ? `${name} 재생 막힘` : `${name} 앱으로 열림`}
      </span>
    )
  if (status === 'missing')
    return (
      <span className="chip chip-no">
        <CircleAlert size={16} aria-hidden="true" />
        {name} 영상 없음
      </span>
    )
  return (
    <span className={`chip ${status === 'ok' ? 'chip-ok' : 'chip-soft'}`}>
      {status === 'checking' ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <CircleCheck size={16} aria-hidden="true" />}
      {name}
    </span>
  )
}

// 분류의 모든 영상을 차례로 확인
function CheckAll({ songs }) {
  const [run, setRun] = useState(null) // { done, total } | null
  const [summary, setSummary] = useState(null)
  const ids = [
    ...new Set(
      songs.flatMap((s) => {
        const q = parseYouTube(s.quiz.url)?.id
        const g = parseYouTube(s.sing.url)?.id
        return [q, g].filter(Boolean)
      }),
    ),
  ]
  const start = async () => {
    setSummary(null)
    setRun({ done: 0, total: ids.length })
    for (let i = 0; i < ids.length; i++) {
      await checkEmbed(ids[i], { force: true })
      setRun({ done: i + 1, total: ids.length })
    }
    const quizBlocked = songs.filter((s) => getEmbedStatus(parseYouTube(s.quiz.url)?.id) === 'blocked').length
    const singBlocked = songs.filter((s) => {
      const id = (parseYouTube(s.sing.url) || parseYouTube(s.quiz.url))?.id
      return getEmbedStatus(id) === 'blocked'
    }).length
    const unknown = ids.filter((id) => getEmbedStatus(id) === 'unknown').length
    setRun(null)
    setSummary({ quizBlocked, singBlocked, unknown })
  }
  return (
    <div className="check-all">
      <button type="button" className="btn btn-secondary btn-sm" onClick={start} disabled={!!run || ids.length === 0}>
        {run ? <LoaderCircle size={18} className="spin" aria-hidden="true" /> : <ScanSearch size={18} aria-hidden="true" />}
        {run ? `확인 중 ${run.done}/${run.total}` : '사이트 안 재생 전체 확인'}
      </button>
      {summary && (
        <p className={`small ${summary.quizBlocked ? 'text-bad' : 'text-ok'}`} role="status">
          {summary.quizBlocked === 0 && summary.singBlocked === 0 && summary.unknown === 0
            ? '모두 사이트 안에서 재생돼요.'
            : [
                summary.quizBlocked && `맞출 노래 ${summary.quizBlocked}곡은 꼭 다른 영상으로 바꿔 주세요`,
                summary.singBlocked && `부를 노래 ${summary.singBlocked}곡은 유튜브 앱으로 열려요`,
                summary.unknown && `${summary.unknown}개는 자동 확인이 안 됐어요([미리 듣기]로 틀어 보면 확인돼요)`,
              ]
                .filter(Boolean)
                .join(' · ')}
        </p>
      )}
    </div>
  )
}

function TimeField({ label, value, onCommit, onPreview, allowEmpty = true }) {
  const [text, setText] = useState(formatTime(value))
  const [bad, setBad] = useState(false)
  // 밖에서 값이 바뀌면(링크의 t= 자동 채우기 등) 따라간다
  useEffect(() => {
    setText((cur) => (parseTime(cur) === value ? cur : formatTime(value)))
  }, [value])
  return (
    <div className="field-label time-field">
      <label>
        {label}
        <input
          className={`field field-time ${bad ? 'is-bad' : ''}`}
          value={text}
          placeholder={allowEmpty ? '비어 있음' : '0:00'}
          inputMode="numeric"
          aria-invalid={bad}
          onChange={(e) => {
            const v = e.target.value
            setText(v)
            const t = parseTime(v)
            if (t === undefined) setBad(true)
            else {
              setBad(false)
              if (t !== null || allowEmpty) onCommit(t)
            }
          }}
          onBlur={() => !bad && setText(formatTime(value))}
        />
      </label>
      <button type="button" className="btn btn-ghost btn-sm btn-preview" onClick={onPreview || undefined} disabled={!onPreview} aria-label={`${label} 미리 듣기`}>
        <Headphones size={18} aria-hidden="true" />
        미리 듣기
      </button>
      {bad && <span className="field-error">분:초로 써 주세요 (예: 1:23)</span>}
    </div>
  )
}

function PreviewPlayer({ preview, onClose }) {
  const hostRef = useRef(null)
  const { playerRef, ready, error } = useYouTubePlayer(hostRef, { controls: 1 })
  useEffect(() => {
    if (ready) playerRef.current?.loadVideoById({ videoId: preview.id, startSeconds: preview.t || 0 })
  }, [ready, preview, playerRef])
  return (
    <div className="preview" role="region" aria-label="미리 듣기">
      <div className="preview-head">
        <span>
          {preview.label} · {formatTimeDec(preview.t || 0)}
        </span>
        <button type="button" className="btn-mini" onClick={onClose} aria-label="미리 듣기 닫기">
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <div className="preview-video">
        <div className="yt-host" ref={hostRef} />
        {error && <p className="preview-error">이 영상은 사이트 안에서 재생할 수 없어요.</p>}
      </div>
    </div>
  )
}
