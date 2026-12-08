import { useEffect, useRef, useState } from 'react'
import { loadYouTubeApi } from './youtube.js'
import { reportEmbedOk } from './embed.js'

// 유튜브 플레이어 하나를 hostRef 안에 만들고 정리까지 맡는다
export function useYouTubePlayer(hostRef, { controls = 0 } = {}) {
  const playerRef = useRef(null)
  const [ready, setReady] = useState(false)
  const [state, setState] = useState(-1)
  const [error, setError] = useState(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let cancelled = false
    let player = null
    const mount = document.createElement('div')
    host.appendChild(mount)
    loadYouTubeApi()
      .then((YT) => {
        if (cancelled) return
        player = new YT.Player(mount, {
          width: '100%',
          height: '100%',
          playerVars: {
            playsinline: 1,
            controls,
            rel: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              if (cancelled) return
              playerRef.current = player
              setReady(true)
            },
            onStateChange: (e) => {
              if (cancelled) return
              setState(e.data)
              // 실제로 재생되면 "사이트 안에서 재생돼요"로 기록
              if (e.data === 1) {
                try {
                  reportEmbedOk(player.getVideoData?.()?.video_id)
                } catch {
                  /* 무시 */
                }
              }
            },
            onError: (e) => !cancelled && setError(e.data),
          },
        })
      })
      .catch(() => !cancelled && setError('api'))
    return () => {
      cancelled = true
      playerRef.current = null
      setReady(false)
      try {
        player?.destroy()
      } catch {
        /* already gone */
      }
      host.innerHTML = ''
    }
  }, [hostRef, controls])

  return { playerRef, ready, state, error, setError }
}

export const YT_STATE = { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 }

export function errorMessage(code) {
  if (code === 'api') return '유튜브를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'
  if (code === 101 || code === 150) return '이 영상은 사이트 안에서 재생할 수 없게 막혀 있어요.'
  if (code === 100) return '영상을 찾을 수 없어요. 링크를 확인해 주세요.'
  return '영상을 재생하지 못했어요.'
}
