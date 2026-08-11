const BASE = import.meta.env.BASE_URL

/**
 * One hero tile: icon + name. `state` drives the reveal coloring after a
 * guess — 'correct' (green), 'wrong-guess' (red, this is what you picked),
 * 'missed-answer' (amber outline, this was the actual hero you didn't pick).
 */
export default function HeroButton({ hero, onClick, disabled, state, size = 'md' }) {
  return (
    <button
      type="button"
      className={`hero-button hero-button--${size}${state ? ` hero-button--${state}` : ''}`}
      onClick={() => onClick(hero.id)}
      disabled={disabled}
      title={hero.name}
    >
      <img src={`${BASE}${hero.icon}`} alt="" />
      <span>{hero.name}</span>
    </button>
  )
}
