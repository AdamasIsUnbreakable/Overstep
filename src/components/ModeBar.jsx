import './ModeBar.css'

const ROLES = ['tank', 'damage', 'support']
const ROLE_LABELS = { tank: 'Tank', damage: 'Damage', support: 'Support' }

/** Mode picker: the scored full-grid mode, plus three practice variants. */
export default function ModeBar({ mode, practiceRole, onSwitchMode }) {
  return (
    <>
      <div className="mode-bar">
        <button
          type="button"
          className={`mode-button${mode === 'grid' ? ' mode-button--active' : ''}`}
          onClick={() => onSwitchMode('grid')}
        >
          Full grid (scored)
        </button>
        <button
          type="button"
          className={`mode-button${mode === 'practice-mc' ? ' mode-button--active' : ''}`}
          onClick={() => onSwitchMode('practice-mc')}
        >
          Practice: multiple choice
        </button>
        <button
          type="button"
          className={`mode-button${mode === 'practice-worst' ? ' mode-button--active' : ''}`}
          onClick={() => onSwitchMode('practice-worst')}
        >
          Practice: my worst
        </button>
      </div>
      <div className="mode-role-bar">
        <span className="mode-role-label">Practice by role:</span>
        {ROLES.map((role) => (
          <button
            key={role}
            type="button"
            className={`mode-role-button mode-role-button--${role}${
              mode === 'practice-role' && practiceRole === role ? ' mode-role-button--active' : ''
            }`}
            onClick={() => onSwitchMode('practice-role', role)}
          >
            {ROLE_LABELS[role]}
          </button>
        ))}
      </div>
      {mode !== 'grid' && <p className="mode-practice-note">Practice rounds aren't scored.</p>}
    </>
  )
}
