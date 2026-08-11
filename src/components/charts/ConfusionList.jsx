import { confusionPairs } from '../../store/derive'
import { ROSTER } from '../../data/roster'
import './ConfusionList.css'

const heroById = new Map(ROSTER.map((h) => [h.id, h]))

/** "You called Ana -> Moira 7 times" — top wrong-guess pairs. */
export default function ConfusionList({ attempts }) {
  const pairs = confusionPairs(attempts)

  if (pairs.length === 0) {
    return <div className="chart-placeholder">No mix-ups recorded yet.</div>
  }

  return (
    <ul className="confusion-list">
      {pairs.map((p) => {
        const hero = heroById.get(p.hero)
        const guess = heroById.get(p.guess)
        return (
          <li key={`${p.hero}-${p.guess}`}>
            <span className="confusion-names">
              {hero?.name ?? p.hero} → {guess?.name ?? p.guess}
            </span>
            <span className="confusion-count">×{p.count}</span>
          </li>
        )
      })}
    </ul>
  )
}
