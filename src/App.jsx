import { useEffect, useMemo, useRef, useState } from 'react'
import { useGame } from './hooks/useGame'
import { supportsOggVorbis, getAudioContext } from './audio/engine'
import HeroGrid from './components/HeroGrid'
import McOptions from './components/McOptions'
import RoundPlayer from './components/RoundPlayer'
import ResultBanner from './components/ResultBanner'
import ModeBar from './components/ModeBar'
import StatsPanel from './components/StatsPanel'
import './App.css'

export default function App() {
  const game = useGame()
  const gridRef = useRef(null)
  const [oggSupported, setOggSupported] = useState(true)
  const [started, setStarted] = useState(false)

  useEffect(() => {
    setOggSupported(supportsOggVorbis())
  }, [])

  const { round, mode } = game

  const guessedHero = useMemo(
    () => (round?.guess ? game.heroById.get(round.guess) : null),
    [round, game.heroById],
  )

  function handleFirstGesture() {
    if (!started) {
      // AudioContext must be created/resumed inside a user gesture, or
      // Chrome/Safari leave it permanently suspended.
      getAudioContext()
      setStarted(true)
    }
  }

  function handleReplay() {
    handleFirstGesture()
    game.replay()
  }

  function handleGuess(heroId) {
    handleFirstGesture()
    if (!round || round.revealed) return
    game.submitGuess(heroId)
  }

  function handleNext() {
    game.nextRound()
  }

  // Keyboard shortcuts: Space replay, Enter next round, "/" focus search, Esc clear filter.
  useEffect(() => {
    function onKeyDown(e) {
      const tag = document.activeElement?.tagName
      const inTextInput = tag === 'INPUT' || tag === 'TEXTAREA'

      if (e.key === '/' && !inTextInput) {
        e.preventDefault()
        gridRef.current?.focusSearch()
        return
      }
      if (e.key === 'Escape' && inTextInput) {
        gridRef.current?.clearFilter()
        document.activeElement?.blur()
        return
      }
      if (e.key === ' ' && !inTextInput) {
        e.preventDefault()
        handleReplay()
        return
      }
      if (e.key === 'Enter' && round?.revealed && !inTextInput) {
        e.preventDefault()
        handleNext()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round])

  return (
    <div className="container app-shell">
      <header className="app-header">
        <h1>👣 Footsteps</h1>
        <p className="app-subtitle">Listen. Guess the hero. Track if you're actually improving.</p>
      </header>

      {!oggSupported && (
        <div className="banner banner--warn">
          Your browser doesn't support Ogg Vorbis audio (this needs Safari 17.4+ or a recent
          Chrome/Firefox/Edge). Footstep clips won't play here.
        </div>
      )}
      {game.audioError && <div className="banner banner--error">{game.audioError}</div>}

      <ModeBar mode={mode} practiceRole={game.practiceRole} onSwitchMode={game.switchMode} />

      <RoundPlayer
        loading={game.loading}
        ready={!!round?.excerpt}
        distanceMode={game.settings.distanceMode}
        onReplay={handleReplay}
        onToggleDistance={(v) => game.updateSettings({ distanceMode: v })}
      />

      {round && (
        <ResultBanner
          round={round}
          guessedHero={guessedHero}
          onReplayHero={(heroId, excerpt) => {
            handleFirstGesture()
            game.playHeroClip(heroId, excerpt)
          }}
          onNext={handleNext}
        />
      )}

      {round && mode === 'practice-mc' ? (
        <McOptions
          options={round.mcOptions}
          onGuess={handleGuess}
          disabled={round.revealed}
          revealed={round.revealed}
          guessId={round.guess}
          correctId={round.hero.id}
        />
      ) : (
        <HeroGrid
          ref={gridRef}
          heroes={round?.pool ?? game.roster}
          onGuess={handleGuess}
          disabled={!round || round.revealed}
          revealed={!!round?.revealed}
          guessId={round?.guess}
          correctId={round?.hero.id}
        />
      )}

      <StatsPanel attempts={game.attempts} onImport={game.importAttempts} onReset={game.resetStats} />

      <footer className="app-footer">
        <p>
          Footstep audio from{' '}
          <a href="https://github.com/Polikosaurio/herostep" target="_blank" rel="noreferrer">
            Polikosaurio/herostep
          </a>
          . Hero icons from the{' '}
          <a href="https://overwatch.fandom.com/" target="_blank" rel="noreferrer">
            Overwatch Fandom wiki
          </a>
          . Unofficial fan project — Overwatch and all hero assets are property of Blizzard
          Entertainment.
        </p>
      </footer>
    </div>
  )
}
