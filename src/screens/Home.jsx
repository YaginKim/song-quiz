import { useState } from 'react'
import { Play, LockKeyhole, Delete, Check, Shapes } from 'lucide-react'
import HomeBackground from '../components/HomeBackground.jsx'
import { Modal } from '../components/ui.jsx'
import { isAdmin, setAdmin } from '../lib/storage.js'

const PASSWORD = '2123'

export default function Home({ onStart, onExtras, onAdmin }) {
  const [gateOpen, setGateOpen] = useState(false)

  const openAdmin = () => {
    if (isAdmin()) onAdmin()
    else setGateOpen(true)
  }

  return (
    <main className="screen home">
      <HomeBackground />
      <div className="home-content">
        <h1 className="home-title">
          <span className="home-title-top">이멤버 리멤버</span>
          <span className="home-title-main">
            노래맞추기<span className="home-note">🎵</span>
          </span>
        </h1>
        <div className="home-actions">
          <button type="button" className="btn btn-primary btn-xl" onClick={onStart}>
            <Play size={26} aria-hidden="true" fill="currentColor" />
            게임 시작하기
          </button>
          <button type="button" className="btn btn-secondary btn-lg" onClick={onExtras}>
            <Shapes size={22} aria-hidden="true" />
            다른 퀴즈 맞추기
          </button>
          <button type="button" className="btn btn-secondary btn-lg" onClick={openAdmin}>
            <LockKeyhole size={22} aria-hidden="true" />
            관리자로 입장하기
          </button>
        </div>
      </div>
      <AdminGate
        open={gateOpen}
        onClose={() => setGateOpen(false)}
        onPass={() => {
          setAdmin()
          setGateOpen(false)
          onAdmin()
        }}
      />
    </main>
  )
}

function AdminGate({ open, onClose, onPass }) {
  const [value, setValue] = useState('')
  const [wrong, setWrong] = useState(0)

  const submit = (v = value) => {
    if (v === PASSWORD) {
      setValue('')
      setWrong(0)
      onPass()
    } else {
      setWrong((n) => n + 1)
      setValue('')
    }
  }
  const press = (d) => {
    const next = (value + d).slice(0, 8)
    setValue(next)
    if (next.length === PASSWORD.length && next === PASSWORD) submit(next)
  }
  const close = () => {
    setValue('')
    setWrong(0)
    onClose()
  }

  return (
    <Modal open={open} onClose={close} label="관리자 비밀번호" className="gate">
      <form
        className="gate-form"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <div className="gate-head">
          <h2 className="modal-title">관리자 비밀번호</h2>
          <input
            className={`gate-input ${wrong ? 'is-wrong' : ''}`}
            key={wrong}
            type="password"
            inputMode="numeric"
            autoComplete="off"
            aria-label="비밀번호"
            value={value}
            onChange={(e) => setValue(e.target.value.replace(/\D/g, '').slice(0, 8))}
            data-autofocus
          />
          <p className="gate-msg" role="status">
            {wrong ? '비밀번호가 달라요. 다시 눌러 주세요.' : '숫자 4자리를 눌러 주세요.'}
          </p>
          <button type="button" className="btn btn-ghost gate-cancel" onClick={close}>
            닫기
          </button>
        </div>
        <div className="numpad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button key={d} type="button" className="btn btn-key" onClick={() => press(d)}>
              {d}
            </button>
          ))}
          <button type="button" className="btn btn-key" onClick={() => setValue((v) => v.slice(0, -1))} aria-label="한 글자 지우기">
            <Delete size={24} aria-hidden="true" />
          </button>
          <button type="button" className="btn btn-key" onClick={() => press('0')}>
            0
          </button>
          <button type="submit" className="btn btn-key btn-key-ok" aria-label="확인">
            <Check size={26} aria-hidden="true" />
          </button>
        </div>
      </form>
    </Modal>
  )
}
