import { useMemo, useRef, useState, useImperativeHandle, forwardRef } from 'react'
import HeroButton from './HeroButton'
import './HeroGrid.css'

const ROLES = ['tank', 'damage', 'support']
const ROLE_LABELS = { tank: 'Tank', damage: 'Damage', support: 'Support' }

/**
 * Full-roster grid with search + role filter chips, grouped into Tank /
 * Damage / Support sections. The filter only narrows which buttons are
 * *shown* — it never changes which hero was drawn for the round, so it
 * can't be used to cheat down the odds.
 *
 * Exposes focusSearch() via ref for the "/" keyboard shortcut.
 */
const HeroGrid = forwardRef(function HeroGrid(
  { heroes, onGuess, disabled, revealed, guessId, correctId },
  ref,
) {
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState(null)
  const inputRef = useRef(null)

  useImperativeHandle(ref, () => ({
    focusSearch: () => inputRef.current?.focus(),
    clearFilter: () => {
      setQuery('')
      setRoleFilter(null)
    },
  }))

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return heroes.filter((h) => {
      if (roleFilter && h.role !== roleFilter) return false
      if (q && !h.name.toLowerCase().includes(q)) return false
      return true
    })
  }, [heroes, query, roleFilter])

  const groups = useMemo(
    () =>
      ROLES.map((role) => ({
        role,
        rows: filtered.filter((h) => h.role === role),
      })).filter((g) => g.rows.length > 0),
    [filtered],
  )

  function stateFor(hero) {
    if (!revealed) return null
    if (hero.id === correctId) return 'correct'
    if (hero.id === guessId) return 'wrong-guess'
    return null
  }

  return (
    <div className="hero-grid-wrap">
      <div className="hero-grid-controls">
        <input
          ref={inputRef}
          type="text"
          className="hero-search"
          placeholder="Search heroes… ( / )"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search heroes"
        />
        <div className="role-chips">
          {ROLES.map((role) => (
            <button
              key={role}
              type="button"
              className={`role-chip role-chip--${role}${roleFilter === role ? ' role-chip--active' : ''}`}
              onClick={() => setRoleFilter((r) => (r === role ? null : role))}
            >
              <span className={`role-chip-dot role-chip-dot--${role}`} />
              {ROLE_LABELS[role]}
            </button>
          ))}
          {(query || roleFilter) && (
            <button
              type="button"
              className="role-chip role-chip--clear"
              onClick={() => {
                setQuery('')
                setRoleFilter(null)
              }}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {groups.length === 0 ? (
        <p className="hero-grid-empty">No heroes match "{query}".</p>
      ) : (
        groups.map((group) => (
          <div className="hero-grid-group" key={group.role}>
            <h4 className={`hero-grid-group-label hero-grid-group-label--${group.role}`}>
              {ROLE_LABELS[group.role]}
            </h4>
            <div className="hero-grid">
              {group.rows.map((hero) => (
                <HeroButton
                  key={hero.id}
                  hero={hero}
                  onClick={onGuess}
                  disabled={disabled}
                  state={stateFor(hero)}
                />
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  )
})

export default HeroGrid
