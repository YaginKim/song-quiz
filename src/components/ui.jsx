import { useEffect, useRef } from 'react'
import { House, ExternalLink } from 'lucide-react'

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

export function YouTubeLink({ href, className = '', label = '유튜브에서 보기' }) {
  if (!href) return null
  return (
    <a className={`yt-link ${className}`} href={href} target="_blank" rel="noopener noreferrer">
      <ExternalLink size={18} aria-hidden="true" />
      <span>{label}</span>
    </a>
  )
}

export function Modal({ open, onClose, label, children, className = '', dismissable = true }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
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
  }, [open, onClose, dismissable])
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
