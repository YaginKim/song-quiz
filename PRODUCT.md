# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite + React (pinned by the brief: the home screen's animated ShaderGradient background needs React). Deployed to GitHub Pages from the public repo YaginKim/song-quiz via GitHub Actions, base `/song-quiz/`. No Cloudflare, no Firebase, no login.

## Users

A teacher runs the game on a classroom TV or a tablet in landscape; a room of students (1–20 players) watches together, shouts their catchphrase, and comes up to the screen to tap their name. The teacher also maintains the song list in an admin screen (password 2123).

## Product Purpose

"이멤버 리멤버 노래맞추기🎵" is a song-guessing party game: hear 5 seconds of a YouTube clip, buzz in by shouting your catchphrase, name the artist and title, then sing one line with up to two friends. Success: a whole class round runs from the first clip to the ranking screen with no fiddling and no answer leaking on screen.

## Positioning

Built for one teacher and one shared screen, not for phones-in-hands quiz apps: audio-only clips with the video hidden, a stamp-style "정답!" moment, and a sing-along step that turns a correct answer into a performance worth points.

## Operating Context

- Landscape tablet (1180×820, 1024×768) or TV; phones in landscape (≈844×390) must fit without scrolling. Portrait phones get a "가로로 돌려 주세요" notice.
- Touch first: every control ≥48px.
- iPad Safari may block autoplay; the hidden player stays tappable so one tap starts playback.

## Capabilities and Constraints

- Categories (default: 탑골공원 / 노래방 순위 / K-POP) added, renamed, deleted and reordered by the admin; each has a per-round question count (default 10).
- A song is a pair: the clip to guess (URL + start second) and the song to sing (URL, falls back to the quiz URL, + intro / chorus / 2nd chorus seconds).
- Storage: the site's `public/songs.json` is the single source of truth so every device sees the same list. Admin edits autosave to localStorage as an unpublished draft; [사이트에 올리기] commits songs.json through the GitHub contents API with a fine-grained token kept only on that device, and Pages redeploys. Backup export/import stays as a safety net.
- Scoring: after a correct answer the guesser chooses to sing (+3) or skip singing (+2); each sing-along friend +1. "맞은 걸로 치고 넘어가기" picks the guesser, then asks the same sing (+3) / no sing (+2) question. Before a round the players pick how many songs (10, 15, 20 … or all); a virtual [전체 노래] category merges every category (deduped by video + start time) and only its default count is set in admin. Next to it, [골라서 합치기] lets players tick two or more categories and merges just those the same way.

## Brand Commitments

- Title "이멤버 리멤버 노래맞추기🎵" (the 🎵 is the only emoji; all icons are lucide-react).
- Palette pinned: ground #0F1B2D, surface #182841, surface-2 #213456, text #FFF4E0, muted #C9D3E3, primary #FF7A3D (text #1A0E05), correct mint #35D6B4, score yellow #FFD23F, warning #FF5C6C, coral #E8475F. No purple.
- Type pinned: Black Han Sans for headings, Pretendard for body, tabular numerals for scores.
- Mood: karaoke room and Korean music-chart TV show.

## Evidence on Hand

No songs yet: the user chose to ship `public/songs.json` with the three empty categories and fill songs through the admin screen. Never fabricate song entries in the shipped default list.

## Product Principles

1. The answer never leaks: the guessing clip is always covered.
2. The teacher never gets stuck: home is one tap away from every screen, and every typo has a "정답으로 인정" escape.
3. Readable from the back of the classroom: big type, high contrast, one obvious next action.
4. Data stays with the teacher: no accounts, export a file to move it.

## Accessibility & Inclusion

Respect prefers-reduced-motion (static gradient, no stamp bounce). Visible keyboard focus. Text contrast ≥4.5:1 on navy.
