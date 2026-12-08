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
} from 'lucide-react'
import { TopBar, ConfirmDialog, YouTubeLink } from '../components/ui.jsx'
import { useYouTubePlayer } from '../lib/useYouTube.js'
import { parseYouTube } from '../lib/youtube.js'
import { checkEmbed, useEmbedStatus, getEmbedStatus } from '../lib/embed.js'
import { formatTime, parseTime } from '../lib/time.js'
import { emptySong, exportFile, sanitize, uid, playableSongs } from '../lib/storage.js'

export default function Admin({ data, setData, saved, onHome, onResetDefaults, notify }) {
  const [selId, setSelId] = useState(data.categories[0]?.id ?? null)
  const [openSong, setOpenSong] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [preview, setPreview] = useState(null)
  const fileRef = useRef(null)

  const cats = data.categories
  const sel = cats.find((c) => c.id === selId) || cats[0] || null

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
          <span className={`save-state ${saved ? '' : 'is-bad'}`} role="status">
            {saved ? <Save size={18} aria-hidden="true" /> : <CircleAlert size={18} aria-hidden="true" />}
            {saved ? '이 기기에 자동 저장됨' : '저장하지 못했어요'}
          </span>
        }
      >
        <span className="topbar-title">관리자</span>
      </TopBar>

      <div className="admin-tools">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => exportFile(data)}>
          <Download size={18} aria-hidden="true" />
          백업 파일 내보내기
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => fileRef.current?.click()}>
          <Upload size={18} aria-hidden="true" />
          백업 파일 가져오기
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onImport} />
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() =>
            setConfirm({
              title: '사이트 기본 목록으로 되돌릴까요?',
              body: '이 기기에서 고친 분류와 노래가 모두 사라지고 사이트 기본 목록(songs.json)으로 바뀌어요. 먼저 백업 파일을 내보내 두면 안전해요.',
              confirmLabel: '되돌리기',
              danger: true,
              onConfirm: async () => {
                const next = await onResetDefaults()
                if (next) setSelId(next.categories[0]?.id ?? null)
              },
            })
          }
        >
          <RotateCcw size={18} aria-hidden="true" />
          사이트 기본 목록으로 되돌리기
        </button>
        <p className="admin-tip">내보낸 songs.json을 저장소의 public/songs.json에 넣으면 어느 기기에서든 같은 목록이 나와요.</p>
      </div>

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
          <button type="button" className="btn btn-secondary btn-sm cat-add" onClick={addCategory}>
            <Plus size={18} aria-hidden="true" />
            분류 추가
          </button>
        </nav>

        <section className="cat-detail">
          {!sel ? (
            <p className="empty">분류가 없어요. [분류 추가]를 눌러 주세요.</p>
          ) : (
            <>
              <div className="cat-settings">
                <label className="field-label grow">
                  분류 이름
                  <input className="field" value={sel.name} maxLength={30} onChange={(e) => updateCat(sel.id, { name: e.target.value })} />
                </label>
                <div className="field-label">
                  이번 판 문제 수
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
                  게임에 쓸 수 있는 노래 {playableSongs(sel).length}곡 · 이번 판은 {Math.min(sel.questionCount, playableSongs(sel).length)}문제
                  {sel.questionCount > playableSongs(sel).length && ' (노래 수만큼만 나와요)'}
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

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.title}
        body={confirm?.body}
        confirmLabel={confirm?.confirmLabel}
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
          </fieldset>

          <fieldset className="form-group">
            <legend>
              <Mic size={18} aria-hidden="true" /> 부를 노래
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
  unknown: '재생되는지 확인하지 못했어요. 인터넷 연결을 확인하고 다시 확인해 주세요.',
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
                summary.unknown && `${summary.unknown}개는 확인하지 못했어요`,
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
          {preview.label} · {formatTime(preview.t || 0)}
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
