// YouTube 링크 해석과 IFrame API 불러오기
const ID_RE = /^[A-Za-z0-9_-]{11}$/

export function parseYouTube(raw) {
  const text = (raw || '').trim()
  if (!text) return null
  if (ID_RE.test(text)) return { id: text, t: null }
  let url
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`)
  } catch {
    return null
  }
  const host = url.hostname.replace(/^www\.|^m\./, '')
  let id = null
  if (host === 'youtu.be') {
    id = url.pathname.split('/')[1]
  } else if (host === 'youtube.com' || host === 'music.youtube.com' || host === 'youtube-nocookie.com') {
    if (url.pathname === '/watch') id = url.searchParams.get('v')
    else {
      const m = url.pathname.match(/^\/(shorts|embed|live|v)\/([^/?#]+)/)
      if (m) id = m[2]
    }
  }
  if (!id || !ID_RE.test(id)) return null
  return { id, t: parseTimeParam(url.searchParams.get('t') || url.searchParams.get('start')) }
}

// t=83, t=83s, t=1m23s, t=1h2m3s
function parseTimeParam(v) {
  if (!v) return null
  if (/^\d+$/.test(v)) return Number(v)
  const m = v.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/)
  if (!m || !m[0]) return null
  return Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0)
}

export function watchUrl(id, seconds) {
  if (!id) return null
  const t = Math.max(0, Math.floor(seconds || 0))
  return `https://www.youtube.com/watch?v=${id}${t ? `&t=${t}s` : ''}`
}

let apiPromise = null
export function loadYouTubeApi() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT)
  if (apiPromise) return apiPromise
  apiPromise = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prev === 'function') prev()
      resolve(window.YT)
    }
    const s = document.createElement('script')
    s.src = 'https://www.youtube.com/iframe_api'
    s.async = true
    s.onerror = () => {
      apiPromise = null
      reject(new Error('youtube-api'))
    }
    document.head.appendChild(s)
  })
  return apiPromise
}

// 패드·폰에서는 유튜브 앱으로 연다(로그인된 앱이 브라우저보다 편하다). PC는 새 탭.
export function devicePlatform() {
  const ua = navigator.userAgent || ''
  // iPadOS는 데스크톱 Safari처럼 "MacIntel"로 보이므로 터치 지원으로 구분
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (ios) return 'ios'
  if (/Android/i.test(ua)) return 'android'
  return 'desktop'
}

export function appUrl(id, seconds) {
  if (!id) return null
  const t = Math.max(0, Math.floor(seconds || 0))
  const query = `v=${id}${t ? `&t=${t}s` : ''}`
  const p = devicePlatform()
  if (p === 'ios') return `youtube://www.youtube.com/watch?${query}`
  if (p === 'android')
    return `intent://www.youtube.com/watch?${query}#Intent;scheme=https;package=com.google.android.youtube;S.browser_fallback_url=${encodeURIComponent(watchUrl(id, t))};end`
  return watchUrl(id, t)
}

export const opensInApp = () => devicePlatform() !== 'desktop'
