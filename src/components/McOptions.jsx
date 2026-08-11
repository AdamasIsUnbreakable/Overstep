import HeroButton from './HeroButton'
import './HeroGrid.css'

/** Multiple-choice practice mode: 4 large buttons instead of the full grid. */
export default function McOptions({ options, onGuess, disabled, revealed, guessId, correctId }) {
  function stateFor(hero) {
    if (!revealed) return null
    if (hero.id === correctId) return 'correct'
    if (hero.id === guessId) return 'wrong-guess'
    return null
  }

  return (
    <div className="mc-options">
      {options.map((hero) => (
        <HeroButton
          key={hero.id}
          hero={hero}
          onClick={onGuess}
          disabled={disabled}
          state={stateFor(hero)}
          size="lg"
        />
      ))}
    </div>
  )
}
