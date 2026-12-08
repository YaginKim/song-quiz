# 이멤버 리멤버 노래맞추기🎵

교실 TV·패드로 함께 하는 노래 맞추기 게임. 주소: https://yaginkim.github.io/song-quiz/

## 노래 목록 관리

1. 홈 → [관리자로 입장하기] (비밀번호 2123)
2. 분류와 노래를 고치면 **이 기기에 자동 저장**됩니다.
3. 다른 기기에서도 같은 목록을 쓰려면 [백업 파일 내보내기]로 받은 `songs.json`을
   이 저장소의 `public/songs.json`에 덮어쓰고 커밋하세요. 몇 분 뒤 사이트에 반영됩니다.
   - 이미 이 기기에 저장된 목록이 있는 기기는 [사이트 기본 목록으로 되돌리기]를 누르면 새 목록을 받습니다.

## 개발

```bash
npm install
npm run dev
```

`main`에 올리면 GitHub Actions가 빌드해서 GitHub Pages로 배포합니다.
