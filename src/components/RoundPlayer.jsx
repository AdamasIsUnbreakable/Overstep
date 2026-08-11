import './RoundPlayer.css'

export default function RoundPlayer({ loading, ready, distanceMode, onReplay, onToggleDistance }) {
  return (
    <div className="round-player">
      <button
        type="button"
        className="replay-button"
        onClick={onReplay}
        disabled={loading || !ready}
        title="Replay (Space)"
      >
        {loading ? '…' : '🔊'} Replay
      </button>

      <label className="distance-toggle">
        <input
          type="checkbox"
          checked={distanceMode}
          onChange={(e) => onToggleDistance(e.target.checked)}
        />
        Distant enemy (harder)
      </label>
    </div>
  )
}
