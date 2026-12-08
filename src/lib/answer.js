// 띄어쓰기·대소문자·문장부호 무시하고 비교
export function normalize(s) {
  return String(s || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]/gu, '')
}

function matches(input, candidates) {
  const n = normalize(input)
  if (!n) return false
  return candidates.some((c) => normalize(c) && normalize(c) === n)
}

// 가수는 가수 이름·다른 가수 이름 중 하나, 제목은 제목·다른 노래 제목 중 하나와 같으면 정답
export function checkAnswer(song, artist, title) {
  return {
    artist: matches(artist, [song.artist, ...(song.artistAliases || [])]),
    title: matches(title, [song.title, ...(song.titleAliases || [])]),
  }
}
