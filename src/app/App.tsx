import { lazy, Suspense, useEffect } from 'react'
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Home } from './Home'
import { Loading } from '../components/Loading'
import { useStore } from '../state/store'

const GameHost = lazy(() => import('./GameHost').then((m) => ({ default: m.GameHost })))
const ArcadeHost = lazy(() => import('./ArcadeHost').then((m) => ({ default: m.ArcadeHost })))

export function App() {
  const mode = useStore((s) => s.mode)

  // Reflect light/dark choice on the document so all CSS tokens switch.
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', mode)
  }, [mode])

  // HashRouter so the app works when hosted anywhere (or opened locally)
  // without needing server-side route rewrites.
  return (
    <HashRouter>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/play/:gameId" element={<GameHost />} />
          <Route path="/arcade/:gameId" element={<ArcadeHost />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </HashRouter>
  )
}
