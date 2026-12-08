import { useSyncExternalStore } from 'react'
import { loadYouTubeApi } from './youtube.js'

// 영상이 "사이트 안에서" 재생되는지 미리 확인한다.
// 노래방 채널 영상은 영상 주인이 다른 사이트 재생을 막아 둔 경우가 많아서(오류 101/150),
// 수업 전에 관리자 화면에서 걸러 내기 위해 쓴다.
//
// 방법: 화면 밖의 작은 플레이어로 소리 없이 재생을 시도해서
//   재생이 시작되면 'ok', 막힘 오류면 'blocked', 없는 영상이면 'missing',
//   제한 시간 안에 답이 없으면 'unknown'.

const CACHE_KEY = 'songQuiz.embed.v1'
const KEEP_MS = 7 * 24 * 60 * 60 * 1000 // 일주일이 지나면 다시 확인
const TIMEOUT_MS = 9000

const statuses = new Map() // id → 'checking' | 'ok' | 'blocked' | 'missing' | 'unknown'
const listeners = new Set()

function readCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}')
    const now = Date.now()
    for (const [id, v] of Object.entries(raw)) {
      if (v && now - v.at < KEEP_MS && ['ok', 'blocked', 'missing'].includes(v.status)) statuses.set(id, v.status)
    }
  } catch {
    /* 캐시가 깨졌으면 무시 */
  }
}
readCache()

function writeCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}')
    for (const [id, status] of statuses) {
      if (['ok', 'blocked', 'missing'].includes(status)) raw[id] = { status, at: raw[id]?.status === status ? raw[id].at : Date.now() }
      else if (status === 'unknown') delete raw[id]
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(raw))
  } catch {
    /* 저장 공간이 없으면 이번만 기억 */
  }
}

function set(id, status) {
  statuses.set(id, status)
  writeCache()
  listeners.forEach((fn) => fn())
}

export function getEmbedStatus(id) {
  return id ? statuses.get(id) ?? null : null
}

export function useEmbedStatus(id) {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    () => getEmbedStatus(id),
  )
}

// 실제로 재생 중에 막힘 오류가 난 경우(문제·부르기 화면)도 기록해 둔다
export function reportEmbedError(id, code) {
  if (!id) return
  if (code === 101 || code === 150) set(id, 'blocked')
  else if (code === 100) set(id, 'missing')
}

let probe = null // { player, ready: Promise, host }
let chain = Promise.resolve()

function getProbe() {
  if (probe) return probe
  const host = document.createElement('div')
  host.setAttribute('aria-hidden', 'true')
  host.style.cssText =
    'position:fixed;left:0;bottom:0;width:200px;height:113px;opacity:0;pointer-events:none;z-index:-1;overflow:hidden'
  const mount = document.createElement('div')
  host.appendChild(mount)
  document.body.appendChild(host)
  const handlers = { onState: null, onError: null }
  const ready = loadYouTubeApi().then(
    (YT) =>
      new Promise((resolve) => {
        const player = new YT.Player(mount, {
          width: '200',
          height: '113',
          playerVars: { playsinline: 1, controls: 0, rel: 0, mute: 1, origin: window.location.origin },
          events: {
            onReady: () => resolve(player),
            onStateChange: (e) => handlers.onState?.(e.data),
            onError: (e) => handlers.onError?.(e.data),
          },
        })
      }),
  )
  probe = { ready, handlers }
  return probe
}

function runCheck(id) {
  return new Promise((resolve) => {
    const p = getProbe()
    let done = false
    const finish = (status, player) => {
      if (done) return
      done = true
      clearTimeout(timer)
      p.handlers.onState = null
      p.handlers.onError = null
      try {
        player?.stopVideo()
      } catch {
        /* 무시 */
      }
      set(id, status)
      resolve(status)
    }
    const timer = setTimeout(() => finish('unknown'), TIMEOUT_MS)
    p.ready
      .then((player) => {
        p.handlers.onState = (s) => {
          if (s === 1) finish('ok', player) // 재생 시작
        }
        p.handlers.onError = (code) => {
          if (code === 101 || code === 150) finish('blocked', player)
          else if (code === 100) finish('missing', player)
          else finish('unknown', player)
        }
        player.mute()
        player.loadVideoById({ videoId: id, startSeconds: 0 })
      })
      .catch(() => finish('unknown'))
  })
}

// 한 번에 하나씩 차례로 확인한다. force면 기억해 둔 결과도 다시 확인.
export function checkEmbed(id, { force = false } = {}) {
  if (!id) return Promise.resolve(null)
  const cur = statuses.get(id)
  if (!force && cur && cur !== 'unknown') return Promise.resolve(cur)
  set(id, 'checking')
  const job = chain.then(() => runCheck(id))
  chain = job.catch(() => {})
  return job
}
