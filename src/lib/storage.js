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

const DEFAULT_QUIZZES = [
  { id: 'q-idol', name: '아이돌 로고 퀴즈', url: 'https://youtu.be/3cV4PPBRIqM' },
  { id: 'q-brand', name: '브랜드 로고 퀴즈', url: 'https://youtu.be/xtLn3tGih20' },
]

// 시각이 다 들어 있어야 사이트 안에서 문제를 낼 수 있다
export const quizReady = (q) =>
  !!parseYouTube(q.url) && q.first != null && q.every > 0 && q.reveal > 0 && q.reveal < q.every && q.count > 0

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
    quizzes: (Array.isArray(data.quizzes) ? data.quizzes : DEFAULT_QUIZZES).map((q, i) => ({
      id: String(q.id || uid('q')),
      name: String(q.name || `퀴즈 ${i + 1}`).slice(0, 30),
      url: String(q.url || ''),
      first: num(q.first), // 첫 문제가 시작하는 시각(초)
      every: num(q.every), // 문제 하나의 길이(초): 다음 문제까지
      reveal: num(q.reveal), // 문제 시작 후 정답이 나오는 때(초)
      count: num(q.count), // 영상 속 문제 수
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
export function allSongsCategory(data) {
  const seen = new Set()
  const songs = []
  for (const c of data.categories)
    for (const s of playableSongs(c)) {
      const key = `${parseYouTube(s.quiz.url).id}@${s.quiz.start || 0}`
      if (seen.has(key)) continue
      seen.add(key)
      songs.push(s)
    }
  return { id: ALL_ID, name: '전체 노래', questionCount: data.allQuestionCount || 10, songs }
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
