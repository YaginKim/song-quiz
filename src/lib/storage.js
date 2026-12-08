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
    quiz: { url: '', start: 0 },
    sing: { url: '', intro: null, chorus: null, chorus2: null },
  }
}

export function sanitize(data) {
  if (!data || !Array.isArray(data.categories)) throw new Error('형식이 맞지 않아요')
  return {
    version: 1,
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
        quiz: { url: String(s.quiz?.url || ''), start: num(s.quiz?.start) ?? 0 },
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

export async function fetchDefaults() {
  const res = await fetch(`${import.meta.env.BASE_URL}songs.json`, { cache: 'no-store' })
  if (!res.ok) throw new Error('기본 목록을 불러오지 못했어요')
  return sanitize(await res.json())
}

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
