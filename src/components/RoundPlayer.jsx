import './RoundPlayer.css'

const DISTANCE_OPTIONS = [
  { key: 'off', label: 'Nearby' },
  { key: 'on', label: 'Distant' },
  { key: 'mixed', label: 'Mixed' },
]

export default function RoundPlayer({
  loading,
  ready,
  distanceSetting,
  onSetDistance,
  onReplay,
  isMixedRound,
  mixedRoundLabel,
}) {
  return (
    <div className="round-player">
      <div className="wave-bars" aria-hidden="true">
        <span className="wave-bar" style={{ animationDelay: '0s' }} />
        <span className="wave-bar wave-bar--alt" style={{ animationDelay: '.12s' }} />
        <span className="wave-bar" style={{ animationDelay: '.24s' }} />
        <span className="wave-bar wave-bar--alt" style={{ animationDelay: '.36s' }} />
        <span className="wave-bar" style={{ animationDelay: '.48s' }} />
      </div>

      <button
        type="button"
        className="replay-button"
        onClick={onReplay}
        disabled={loading || !ready}
        title="Replay (Space)"
      >
        {loading ? '…' : 'Replay'}
      </button>

      <div className="distance-picker">
        <span className="distance-label">Enemy distance:</span>
        {DISTANCE_OPTIONS.map((opt) => (
          <button
            key={opt.key}
            type="button"
            className={`distance-button${distanceSetting === opt.key ? ' distance-button--active' : ''}`}
            onClick={() => onSetDistance(opt.key)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {isMixedRound && (
        <p className="mixed-round-note">
          This round is {mixedRoundLabel} — you won't know which until it's revealed.
        </p>
      )}
    </div>
  )
}
