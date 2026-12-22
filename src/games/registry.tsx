import { lazy, type ComponentType } from 'react'

/** Every game implements the same contract. */
export interface GameProps {
  /** Call when the round is complete — the host shows the win celebration + bonus. */
  onWin: () => void
  /** Award stars for an in-game action (counts toward this game's total + the grand total). */
  award: (n: number) => void
  /** Increments when the player picks "Keep playing". Endless games watch this
   *  (via useContinue) to clear their done flag and extend the goal. */
  continueToken?: number
}

/** Each game's code is downloaded only when it is opened. */
export const GAME_COMPONENTS: Record<string, ComponentType<GameProps>> = {
  memory: lazy(() => import('./memory/MemoryGame').then((m) => ({ default: m.MemoryGame }))),
  sort: lazy(() => import('./sort/SortGame').then((m) => ({ default: m.SortGame }))),
  puzzle: lazy(() => import('./puzzle/PuzzleGame').then((m) => ({ default: m.PuzzleGame }))),
  paint: lazy(() => import('./paint/PaintGame').then((m) => ({ default: m.PaintGame }))),
  count: lazy(() => import('./count/CountGame').then((m) => ({ default: m.CountGame }))),
  spot: lazy(() => import('./spot/SpotGame').then((m) => ({ default: m.SpotGame }))),
  bubble: lazy(() => import('./bubble/BubbleGame').then((m) => ({ default: m.BubbleGame }))),
  balloons: lazy(() => import('./balloons/BalloonsGame').then((m) => ({ default: m.BalloonsGame }))),
  catch: lazy(() => import('./catch/CatchGame').then((m) => ({ default: m.CatchGame }))),
  monster: lazy(() => import('./monster/MonsterGame').then((m) => ({ default: m.MonsterGame }))),
  race: lazy(() => import('./race/RaceGame').then((m) => ({ default: m.RaceGame }))),
  space: lazy(() => import('./space/SpaceGame').then((m) => ({ default: m.SpaceGame }))),
  popup: lazy(() => import('./popup/PopupGame').then((m) => ({ default: m.PopupGame }))),
  wash: lazy(() => import('./wash/WashGame').then((m) => ({ default: m.WashGame }))),
}
