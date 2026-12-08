import { useState } from 'react'
import { ChevronLeft, ChevronRight, Users } from 'lucide-react'
import { TopBar } from '../components/ui.jsx'
import { uid } from '../lib/storage.js'

export function PlayerCount({ onHome, initial, onPick }) {
  return (
    <main className="screen">
      <TopBar onHome={onHome}>
        <span className="topbar-title">몇 명이 하나요?</span>
      </TopBar>
      <section className="count">
        <p className="lead">
          <Users size={24} aria-hidden="true" /> 함께 할 사람 수를 눌러 주세요
        </p>
        <div className="count-grid">
          {Array.from({ length: 20 }, (_, n) => n + 1).map((n) => (
            <button
              key={n}
              type="button"
              className={`btn btn-count ${initial === n ? 'is-on' : ''}`}
              onClick={() => onPick(n)}
            >
              {n}
            </button>
          ))}
        </div>
      </section>
    </main>
  )
}

export function PlayerNames({ onHome, count, initialPlayers, onBack, onDone }) {
  const [rows, setRows] = useState(() =>
    Array.from({ length: count }, (_, i) => initialPlayers[i] || { id: uid('p'), name: '', chant: '' }),
  )
  const update = (i, key, v) => setRows((r) => r.map((row, n) => (n === i ? { ...row, [key]: v } : row)))
  const finish = () => onDone(rows.map((r, i) => ({ ...r, name: r.name.trim() || `참가자 ${i + 1}`, chant: r.chant.trim() })))

  return (
    <main className="screen">
      <TopBar onHome={onHome}>
        <span className="topbar-title">이름과 구호 쓰기</span>
      </TopBar>
      <form
        className="names"
        onSubmit={(e) => {
          e.preventDefault()
          finish()
        }}
      >
        <div className={`names-list ${count > 6 ? 'is-two' : ''}`}>
          {rows.map((r, i) => (
            <div className="name-row" key={r.id}>
              <span className="name-num">{i + 1}</span>
              <input
                className="field"
                value={r.name}
                maxLength={12}
                placeholder={`참가자 ${i + 1}`}
                aria-label={`${i + 1}번 이름`}
                onChange={(e) => update(i, 'name', e.target.value)}
              />
              <input
                className="field field-chant"
                value={r.chant}
                maxLength={10}
                placeholder="구호 (선택)"
                aria-label={`${i + 1}번 구호, 10글자 이내`}
                onChange={(e) => update(i, 'chant', e.target.value)}
              />
            </div>
          ))}
        </div>
        <div className="bottom-bar">
          <button type="button" className="btn btn-secondary" onClick={onBack}>
            <ChevronLeft size={22} aria-hidden="true" />
            인원 다시 고르기
          </button>
          <p className="hint">이름을 비우면 "참가자 1"처럼 자동으로 붙어요.</p>
          <button type="submit" className="btn btn-primary btn-lg">
            분류 고르기
            <ChevronRight size={22} aria-hidden="true" />
          </button>
        </div>
      </form>
    </main>
  )
}
