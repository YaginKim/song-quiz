import { parseYouTube } from './youtube.js'

const KEY = 'songQuiz.data.v1'
const ADMIN_KEY = 'songQuiz.admin'

export const uid = (p = 'x') => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

// 예전 형식(aliases: "a, b")도 읽어서 가수·제목 다른 정답 목록으로 옮긴다
const list = (v) =>
  (Array.isArray(v) ? v : String(v || '').split(/[,，]/))
    .map((x) => String(x).trim())
    .filter((x, i, a) => x && a.indexOf(x) === i)

const num = (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Math.max(0, Math.floor(Number(v))))
// 0.1초 단위까지 쓰는 시각(다른 퀴즈 간격 5.5초 등)
const dec = (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Math.max(0, Math.round(Number(v) * 10) / 10))

export function emptySong() {
  return {
    id: uid('s'),
    artist: '',
    title: '',
    artistAliases: [],
    titleAliases: [],
    quiz: { url: '', start: 0, intro: null, chorus: null, chorus2: null },
    sing: { url: '', intro: null, chorus: null, chorus2: null },
  }
}

export const DEFAULT_QUIZZES = [
  { id: 'q-idol', name: '아이돌 로고 퀴즈', url: 'https://youtu.be/3cV4PPBRIqM', first: 5, every: 5, reveal: 3, count: 100 },
  { id: 'q-brand', name: '브랜드 로고 퀴즈', url: 'https://youtu.be/xtLn3tGih20', first: 5, every: 5.5, reveal: 3, count: 100 },
]

// 시각이 다 들어 있어야 사이트 안에서 문제를 낼 수 있다
export const quizReady = (q) =>
  !!parseYouTube(q.url) && q.first != null && q.every > 0 && q.reveal > 0 && q.reveal < q.every && q.count > 0

// n번 문제(1부터)가 시작하는 시각: 관리자가 고정한 문제 시각(fixes)이 있으면 그 사이를 고르게 나눈다
export function quizStart(q, n) {
  const pts = [[1, q.first ?? 0]]
  for (const [k, t] of Object.entries(q.fixes || {})) {
    const i = Number(k)
    if (i === 1) pts[0] = [1, t]
    else pts.push([i, t])
  }
  pts.sort((a, b) => a[0] - b[0])
  let lo = pts[0]
  let hi = null
  for (const p of pts) {
    if (p[0] <= n) lo = p
    else {
      hi = p
      break
    }
  }
  if (lo[0] === n) return lo[1]
  if (hi) return lo[1] + ((n - lo[0]) * (hi[1] - lo[1])) / (hi[0] - lo[0])
  return lo[1] + (n - lo[0]) * (q.every ?? 0)
}

// n번 문제의 구간: 문제 시작 → 정답 → 다음 문제 시작
export function quizTimes(q, n) {
  const start = quizStart(q, n)
  const end = Math.max(start + 1, quizStart(q, n + 1))
  const answer = Math.min(start + (q.reveal ?? 0), end - 0.5)
  return { start, answer, end }
}

// 기본 퀴즈인데 시각이 하나도 없으면(예전에 저장된 목록) 기본 시각을 채운다
const withDefaultTimes = (q) => {
  const def = DEFAULT_QUIZZES.find((d) => d.id === q?.id)
  if (!def || ['first', 'every', 'reveal', 'count'].some((k) => q[k] != null && q[k] !== '')) return q
  return { ...q, first: def.first, every: def.every, reveal: def.reveal, count: def.count }
}

const fixesOf = (v, count) => {
  const out = {}
  if (v && typeof v === 'object')
    for (const [k, t] of Object.entries(v)) {
      const i = parseInt(k, 10)
      const s = dec(t)
      if (i >= 1 && (!count || i <= count) && s != null) out[i] = s
    }
  return out
}

// 다른 퀴즈 문제 수: 20, 30, 50, 100 중 문제 수보다 적은 것 + 전체
export function quizCountOptions(total) {
  const list = [20, 30, 50, 100].filter((k) => k < total)
  if (total > 0) list.push(total)
  return list
}

export function sanitize(data) {
  if (!data || !Array.isArray(data.categories)) throw new Error('형식이 맞지 않아요')
  return {
    version: 1,
    updatedAt: num(data.updatedAt) ?? 0,
    allQuestionCount: Math.max(1, num(data.allQuestionCount) || 10), // [전체 노래]의 기본 문제 수
    // 다른 퀴즈(유튜브 로고 퀴즈 영상 등): 영상 속 문제 구간을 무작위로 출제
    quizzes: (Array.isArray(data.quizzes) ? data.quizzes : DEFAULT_QUIZZES).map(withDefaultTimes).map((q, i) => ({
      id: String(q.id || uid('q')),
      name: String(q.name || `퀴즈 ${i + 1}`).slice(0, 30),
      url: String(q.url || ''),
      first: dec(q.first), // 첫 문제가 시작하는 시각(초)
      every: dec(q.every), // 문제 하나의 길이(초): 다음 문제까지
      reveal: dec(q.reveal), // 문제 시작 후 정답이 나오는 때(초)
      count: num(q.count), // 영상 속 문제 수
      fixes: fixesOf(q.fixes, num(q.count)), // 관리자가 직접 맞춘 문제 시각 { 문제 번호: 초 }
    })),
    categories: data.categories.map((c, i) => ({
      id: String(c.id || uid('c')),
      name: String(c.name || `분류 ${i + 1}`).slice(0, 30),
      questionCount: Math.max(1, num(c.questionCount) || 10),
      songs: (Array.isArray(c.songs) ? c.songs : []).map((s) => ({
        id: String(s.id || uid('s')),
        artist: String(s.artist || ''),
        title: String(s.title || ''),
        artistAliases: list(s.artistAliases ?? s.aliases),
        titleAliases: list(s.titleAliases ?? s.aliases),
        // 음원으로 부를 때 쓰는 구간(선택)
        quiz: {
          url: String(s.quiz?.url || ''),
          start: num(s.quiz?.start) ?? 0,
          intro: num(s.quiz?.intro),
          chorus: num(s.quiz?.chorus),
          chorus2: num(s.quiz?.chorus2),
        },
        sing: {
          url: String(s.sing?.url || ''),
          intro: num(s.sing?.intro),
          chorus: num(s.sing?.chorus),
          chorus2: num(s.sing?.chorus2),
        },
      })),
    })),
  }
}

export const FALLBACK = sanitize({
  categories: [
    { id: 'c1', name: '탑골공원', questionCount: 10, songs: [] },
    { id: 'c2', name: '노래방 순위', questionCount: 10, songs: [] },
    { id: 'c3', name: 'K-POP', questionCount: 10, songs: [] },
  ],
})

export function loadLocal() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? sanitize(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

export function saveLocal(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

export function exportFile(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'songs.json'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export const isAdmin = () => sessionStorage.getItem(ADMIN_KEY) === '1'
export const setAdmin = () => sessionStorage.setItem(ADMIN_KEY, '1')

// 게임에 쓸 수 있는 노래 = 맞출 노래 링크가 올바른 것
export const playableSongs = (cat) => cat.songs.filter((s) => parseYouTube(s.quiz.url))

export function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// [전체 노래]: 모든 분류의 노래를 합친 분류. 저장하지 않고 그때그때 만든다.
// 같은 영상 + 같은 시작 시각이면 같은 문제로 보고 한 번만 넣는다.
export const ALL_ID = '__all__'
// 여러 분류를 합친 묶음: 같은 노래(같은 영상·같은 시작 시각)는 한 번만
export function mergeCategories(categories, { id, name, questionCount }) {
  const seen = new Set()
  const songs = []
  for (const c of categories)
    for (const s of playableSongs(c)) {
      const key = `${parseYouTube(s.quiz.url).id}@${s.quiz.start || 0}`
      if (seen.has(key)) continue
      seen.add(key)
      songs.push(s)
    }
  return { id, name, questionCount, songs }
}

export function allSongsCategory(data) {
  return mergeCategories(data.categories, { id: ALL_ID, name: '전체 노래', questionCount: data.allQuestionCount || 10 })
}

// 고른 분류만 합치기: 이름은 "A + B", 4개 이상이면 "A 외 3개"
export const MIX_PREFIX = '__mix__:'
export function mixCategory(data, ids) {
  const cats = data.categories.filter((c) => ids.includes(c.id))
  const name = cats.length <= 3 ? cats.map((c) => c.name).join(' + ') : `${cats[0].name} 외 ${cats.length - 1}개`
  return mergeCategories(cats, { id: MIX_PREFIX + cats.map((c) => c.id).join(','), name, questionCount: data.allQuestionCount || 10 })
}

// 문제 수 선택지: 10곡부터 5곡씩, 곡 수보다 적은 것까지 + 마지막에 전체
export function countOptions(total) {
  const list = []
  for (let k = 10; k < total; k += 5) list.push(k)
  if (total > 0) list.push(total)
  return list
}
// 관리자가 정한 수에 가장 가까운 선택지 (같은 거리면 적은 쪽)
export function nearestOption(options, want) {
  let best = options[0]
  for (const k of options) if (Math.abs(k - want) < Math.abs(best - want)) best = k
  return best
}
