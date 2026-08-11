import { summary, streaks, medianTimeMs, summaryByDistanceSetting, perHeroAccuracy } from '../store/derive'
import { ROSTER } from '../data/roster'
import ImportExport from './ImportExport'
import './StatsPanel.css'

const heroById = new Map(ROSTER.map((h) => [h.id, h]))
const BASE = import.meta.env.BASE_URL

function pct(accuracy) {
  return accuracy === null ? '—' : `${Math.round(accuracy * 100)}%`
}

export default function StatsPanel({ attempts, onImport, onReset }) {
  const s = summary(attempts)
  const st = streaks(attempts)
  const median = medianTimeMs(attempts)
  const nearby = summaryByDistanceSetting(attempts, 'off')
  const distant = summaryByDistanceSetting(attempts, 'on')
  const mixed = summaryByDistanceSetting(attempts, 'mixed')
  const worstRows = perHeroAccuracy(attempts).slice(0, 5)

  return (
    <section className="stats-panel">
      <div className="stats-summary">
        <Stat value={s.total} label="Scored rounds" color="var(--accent)" />
        <Stat value={pct(s.accuracy)} label="Accuracy" color="var(--accent-2)" />
        <Stat value={pct(nearby.accuracy)} label={`Nearby (${nearby.total})`} color="#ffffff" />
        <Stat value={pct(distant.accuracy)} label={`Distant (${distant.total})`} color="var(--accent)" />
        <Stat value={pct(mixed.accuracy)} label={`Mixed (${mixed.total})`} color="var(--support)" />
        <Stat value={st.current} label="Current streak" />
        <Stat value={st.best} label="Best streak" />
        <Stat value={median === null ? '—' : `${(median / 1000).toFixed(1)}s`} label="Median time" />
      </div>

      {worstRows.length > 0 && (
        <div className="worst-heroes">
          <h3>Heroes to drill (lowest accuracy)</h3>
          <div className="worst-rows">
            {worstRows.map((row) => {
              const hero = heroById.get(row.hero)
              const percent = Math.round(row.accuracy * 100)
              return (
                <div className="worst-row" key={row.hero}>
                  <div className="worst-row-name">
                    <img src={`${BASE}${hero?.icon ?? ''}`} alt="" />
                    <span>{hero ? hero.name : row.hero}</span>
                  </div>
                  <div className="worst-row-bar">
                    <div
                      className="worst-row-bar-fill"
                      style={{
                        width: `${percent}%`,
                        background: percent < 50 ? 'var(--wrong)' : 'var(--accent-2)',
                      }}
                    />
                  </div>
                  <div className="worst-row-pct">{percent}%</div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <ImportExport onImport={onImport} onReset={onReset} />
    </section>
  )
}

function Stat({ label, value, color }) {
  return (
    <div className="stat">
      <div className="stat-value" style={color ? { color } : undefined}>
        {value}
      </div>
      <div className="stat-label">{label}</div>
    </div>
  )
}
