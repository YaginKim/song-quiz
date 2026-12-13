import { sanitize } from './storage.js'

// 어느 기기에서든 같은 노래 목록을 쓰기 위한 동기화.
// - 노래 목록의 "진짜 원본"은 사이트의 songs.json(저장소 public/songs.json)이다.
// - 관리자가 [사이트에 올리기]를 누르면 GitHub에 songs.json을 저장하고,
//   GitHub Pages가 1분쯤 뒤 다시 배포하면 모든 기기가 그 목록을 받는다.
// - 이 기기에서 고쳤지만 아직 올리지 않은 내용은 기기에 따로 보관하고(dirty) 덮어쓰지 않는다.

const OWNER = 'YaginKim'
const REPO = 'song-quiz'
const PATH = 'public/songs.json'
const BRANCH = 'main'
const API = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${PATH}`

const META_KEY = 'songQuiz.sync.v1' // { base: 이 기기 목록의 바탕이 된 사이트 목록 시각, dirty: 안 올린 수정이 있는지 }
const TOKEN_KEY = 'songQuiz.ghToken'

export const TOKEN_PAGE =
  'https://github.com/settings/personal-access-tokens/new?name=' +
  encodeURIComponent('노래맞추기 올리기') +
  `&target_name=${OWNER}&contents=write`

export function loadMeta() {
  try {
    const m = JSON.parse(localStorage.getItem(META_KEY) || 'null')
    return m && typeof m === 'object' ? { base: Number(m.base) || 0, dirty: !!m.dirty } : null
  } catch {
    return null
  }
}
export function saveMeta(meta) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(meta))
  } catch {
    /* 무시 */
  }
}

export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}
export const setToken = (t) => {
  try {
    if (t) localStorage.setItem(TOKEN_KEY, t.trim())
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* 무시 */
  }
}

// 사이트 목록 받기: 캐시를 피하려고 매번 다른 주소로 요청
export async function fetchSite() {
  const res = await fetch(`${import.meta.env.BASE_URL}songs.json?t=${Date.now()}`, { cache: 'no-store' })
  if (!res.ok) throw new Error('site')
  return sanitize(await res.json())
}

// 분류·노래 내용이 같은지 (올린 시각은 빼고 비교)
export const sameList = (a, b) =>
  JSON.stringify([a?.categories, a?.allQuestionCount, a?.quizzes]) === JSON.stringify([b?.categories, b?.allQuestionCount, b?.quizzes])

const toBase64 = (text) => {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}
const fromBase64 = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)))

export class PublishError extends Error {
  constructor(kind, remote) {
    super(kind)
    this.kind = kind // 'token' | 'permission' | 'conflict' | 'network'
    this.remote = remote
  }
}

async function gh(url, token, init = {}) {
  let res
  try {
    res = await fetch(url, {
      ...init,
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      },
    })
  } catch {
    throw new PublishError('network')
  }
  if (res.status === 401) throw new PublishError('token')
  if (res.status === 403 || res.status === 404) throw new PublishError('permission')
  return res
}

// GitHub에 songs.json 저장. base보다 새로운 목록이 이미 올라가 있으면(다른 기기에서 올림) force 없이는 멈춘다.
export async function publish(data, token, { base = 0, force = false } = {}) {
  const head = await gh(`${API}?ref=${BRANCH}&t=${Date.now()}`, token)
  if (!head.ok) throw new PublishError('network')
  const cur = await head.json()
  let remote = null
  try {
    remote = sanitize(JSON.parse(fromBase64(cur.content || '')))
  } catch {
    remote = null
  }
  if (!force && remote && remote.updatedAt > base && !sameList(remote, data)) throw new PublishError('conflict', remote)

  const next = { ...data, updatedAt: Date.now() }
  const res = await gh(API, token, {
    method: 'PUT',
    body: JSON.stringify({
      message: '노래 목록 바꿈 (관리자 화면에서 올림)',
      content: toBase64(JSON.stringify(next, null, 2) + '\n'),
      sha: cur.sha,
      branch: BRANCH,
    }),
  })
  if (res.status === 409 || res.status === 422) throw new PublishError('conflict', remote)
  if (!res.ok) throw new PublishError('network')
  return next
}
