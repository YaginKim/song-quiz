import { useEffect, useRef } from 'react'
import { House, ExternalLink } from 'lucide-react'
import { appUrl, opensInApp } from '../lib/youtube.js'

export function TopBar({ onHome, children, right }) {
  return (
    <header className="topbar">
      <button type="button" className="btn btn-ghost btn-home" onClick={onHome}>
        <House size={22} aria-hidden="true" />
        <span>처음으로</span>
      </button>
      <div className="topbar-center">{children}</div>
      <div className="topbar-right">{right}</div>
    </header>
  )
}

// id와 시각을 주면 패드·폰은 유튜브 앱, PC는 새 탭으로 연다
export function YouTubeLink({ id, t, className = '', label = '유튜브에서 보기' }) {
  if (!id) return null
  const inApp = opensInApp()
  return (
    <a
      className={`yt-link ${className}`}
      href={appUrl(id, t)}
      {...(inApp ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
    >
      <ExternalLink size={18} aria-hidden="true" />
      <span>{label}</span>
    </a>
  )
}

export function Modal({ open, onClose, label, children, className = '', dismissable = true }) {
  const ref = useRef(null)
  // onClose는 화면이 다시 그려질 때마다 새 함수가 되므로 ref로 들고 있는다.
  // (의존값에 넣으면 글자를 칠 때마다 첫 칸으로 커서가 돌아가는 문제가 생김)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    if (!open) return
    const onClose = () => closeRef.current?.()
    const prev = document.activeElement
    const el = ref.current
    const first = el?.querySelector('[data-autofocus]') || el?.querySelector('button, input, a[href]')
    first?.focus({ preventScroll: true })
    const onKey = (e) => {
      if (e.key === 'Escape' && dismissable) onClose?.()
      if (e.key === 'Tab' && el) {
        const items = [...el.querySelectorAll('button:not(:disabled), input:not(:disabled), a[href]')]
        if (!items.length) return
        const a = items[0]
        const z = items[items.length - 1]
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault()
          z.focus()
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault()
          a.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      prev?.focus?.({ preventScroll: true })
    }
  }, [open, dismissable])
  if (!open) return null
  return (
    <div className="modal-backdrop" onPointerDown={(e) => dismissable && e.target === e.currentTarget && onClose?.()}>
      <div ref={ref} className={`modal ${className}`} role="dialog" aria-modal="true" aria-label={label}>
        {children}
      </div>
    </div>
  )
}

export function ConfirmDialog({ open, title, body, confirmLabel, cancelLabel = '취소', danger, onConfirm, onCancel }) {
  return (
    <Modal open={open} onClose={onCancel} label={title} className="modal-sm">
      <h2 className="modal-title">{title}</h2>
      {body && <p className="modal-body">{body}</p>}
      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel} data-autofocus>
          {cancelLabel}
        </button>
        <button type="button" className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  )
}

export function Toast({ message, placement = 'top' }) {
  return (
    <div className={`toast-wrap is-${placement}`} aria-live="polite">
      {message && (
        <div className="toast" key={message.key}>
          {message.text}
        </div>
      )}
    </div>
  )
}

// 막대마다 다른 박자로 움직여 계단처럼 보이지 않게
const EQ = [[560, -120], [430, -310], [610, -40], [480, -260], [380, -90], [540, -350], [450, -180], [620, -280], [400, -20]]

export function Equalizer({ playing }) {
  return (
    <div className={`eq ${playing ? 'is-playing' : ''}`} aria-hidden="true">
      {EQ.map(([d, delay], i) => (
        <span key={i} style={{ '--d': `${d}ms`, '--delay': `${delay}ms` }} />
      ))}
    </div>
  )
}
