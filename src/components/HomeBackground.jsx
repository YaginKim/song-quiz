import { lazy, Suspense, useEffect, useState } from 'react'

const ShaderBg = lazy(() => import('./ShaderBg.jsx'))

function canUseWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduced
}

function usePageVisible() {
  const [visible, setVisible] = useState(() => document.visibilityState !== 'hidden')
  useEffect(() => {
    const on = () => setVisible(document.visibilityState !== 'hidden')
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])
  return visible
}

// 정지된 CSS 그라디언트가 늘 바닥에 깔리고, 가능할 때만 그 위에 셰이더를 올린다
export default function HomeBackground() {
  const reduced = useReducedMotion()
  const visible = usePageVisible()
  const [webgl] = useState(canUseWebGL)
  const live = webgl && !reduced && visible
  return (
    <div className="home-bg" aria-hidden="true">
      <div className="home-bg-static" />
      {live && (
        <Suspense fallback={null}>
          <div className="home-bg-live">
            <ShaderBg />
          </div>
        </Suspense>
      )}
      <div className="home-bg-scrim" />
    </div>
  )
}
