import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { getGame } from '../data/games'
import { useStore } from '../state/store'
import { sound } from '../engine/sound'
import { Loading } from '../components/Loading'

// Vite's dev server doesn't resolve folder indexes in public/, production does.
const INDEX = import.meta.env.DEV ? 'index.html' : ''

/** Runs a self-contained game from public/arcade in an iframe, loaded only when opened. */
export function ArcadeHost() {
  const { gameId = '' } = useParams()
  const navigate = useNavigate()
  const game = getGame(gameId)
  const recordPlay = useStore((s) => s.recordPlay)
  const frame = useRef<HTMLIFrameElement>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (game?.arcade) recordPlay(game.id)
  }, [game, recordPlay])

  if (!game?.arcade) return <Navigate to="/" replace />

  return (
    <div className="arcade">
      <header className="arcade-bar">
        <button className="btn ghost" onClick={() => { sound.click(); navigate('/') }}>← Home</button>
        <span className="gametitle">
          <span className="gt-icon" aria-hidden="true">{game.icon}</span> {game.title}
        </span>
      </header>
      <div className="arcade-stage">
        {!loaded && <Loading />}
        <iframe
          ref={frame}
          src={`/arcade/${game.id}/${INDEX}`}
          title={game.title}
          allow="autoplay; fullscreen; gamepad"
          onLoad={() => { setLoaded(true); frame.current?.contentWindow?.focus() }}
        />
      </div>
    </div>
  )
}
