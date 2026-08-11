import './ResultBanner.css'

const BASE = import.meta.env.BASE_URL

/**
 * Shown after a guess. On a wrong answer, offers an A/B replay — your guess's
 * footsteps against the correct hero's, back to back. Hearing the pair
 * adjacently is the highest-value affordance for actually fixing a confusion.
 */
export default function ResultBanner({ round, guessedHero, onReplayHero, onNext }) {
  if (!round || !round.revealed) return null

  const { correct, hero } = round

  return (
    <div className={`result-banner ${correct ? 'result-banner--correct' : 'result-banner--wrong'}`}>
      <div className="result-banner-headline">
        {correct ? (
          <span>✅ Correct — {hero.name}</span>
        ) : (
          <span>
            ❌ That was <strong>{hero.name}</strong>, not {guessedHero ? guessedHero.name : 'your guess'}
          </span>
        )}
      </div>

      {!correct && guessedHero && (
        <div className="ab-replay">
          <span className="ab-replay-label">Compare:</span>
          <button
            type="button"
            className="ab-replay-button"
            onClick={() => onReplayHero(guessedHero.id, round.excerpt)}
          >
            <img src={`${BASE}${guessedHero.icon}`} alt="" /> Your guess
          </button>
          <button
            type="button"
            className="ab-replay-button"
            onClick={() => onReplayHero(hero.id, round.excerpt)}
          >
            <img src={`${BASE}${hero.icon}`} alt="" /> Correct hero
          </button>
        </div>
      )}

      <button type="button" className="next-round-button" onClick={onNext} autoFocus>
        Next round (Enter)
      </button>
    </div>
  )
}
