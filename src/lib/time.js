// 초 <-> "분:초"
export function formatTime(sec) {
  if (sec === null || sec === undefined || sec === '' || Number.isNaN(Number(sec))) return ''
  const s = Math.max(0, Math.floor(Number(sec)))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// "1:23" → 83, "83" → 83, "" → null, 잘못된 값 → undefined
export function parseTime(text) {
  const v = String(text ?? '').trim()
  if (!v) return null
  if (/^\d+$/.test(v)) return Number(v)
  const m = v.match(/^(\d+)\s*[:：.]\s*(\d{1,2})$/)
  if (m && Number(m[2]) < 60) return Number(m[1]) * 60 + Number(m[2])
  return undefined
}

// 0.1초까지: 65.5 → "1:05.5"
export function formatTimeDec(sec) {
  const base = formatTime(sec)
  if (!base) return base
  const d = Math.round((Number(sec) % 1) * 10)
  return d ? `${base}.${d}` : base
}
