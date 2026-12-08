// 띄어쓰기·대소문자·문장부호 무시하고 비교
export function normalize(s) {
  return String(s || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]/gu, '')
}

export function aliasList(aliases) {
  return String(aliases || '')
    .split(/[,，]/)
    .map((a) => a.trim())
    .filter(Boolean)
}

function matches(input, main, aliases) {
  const n = normalize(input)
  if (!n) return false
  return [main, ...aliases].some((c) => normalize(c) && normalize(c) === n)
}

export function checkAnswer(song, artist, title) {
  const aliases = aliasList(song.aliases)
  return {
    artist: matches(artist, song.artist, aliases),
    title: matches(title, song.title, aliases),
  }
}
