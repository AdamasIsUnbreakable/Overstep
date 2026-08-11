import { summary, streaks, medianTimeMs } from '../store/derive'
import AccuracyChart from './charts/AccuracyChart'
import PerHeroChart from './charts/PerHeroChart'
import ConfusionList from './charts/ConfusionList'
import ImportExport from './ImportExport'
import './StatsPanel.css'

export default function StatsPanel({ attempts, onImport, onReset }) {
  const s = summary(attempts)
  const st = streaks(attempts)
  const median = medianTimeMs(attempts)

  return (
    <section className="stats-panel">
      <div className="stats-summary">
        <Stat label="Scored rounds" value={s.total} />
        <Stat label="Accuracy" value={s.accuracy === null ? '—' : `${Math.round(s.accuracy * 100)}%`} />
        <Stat label="Current streak" value={st.current} />
        <Stat label="Best streak" value={st.best} />
        <Stat label="Median time" value={median === null ? '—' : `${(median / 1000).toFixed(1)}s`} />
      </div>

      <div className="stats-charts">
        <div className="stats-card">
          <h3>Accuracy over time</h3>
          <AccuracyChart attempts={attempts} />
        </div>
        <div className="stats-card">
          <h3>Per-hero accuracy</h3>
          <PerHeroChart attempts={attempts} />
        </div>
        <div className="stats-card">
          <h3>Top mix-ups</h3>
          <ConfusionList attempts={attempts} />
        </div>
      </div>

      <ImportExport onImport={onImport} onReset={onReset} />
    </section>
  )
}

function Stat({ label, value }) {
  return (
    <div className="stat">
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  )
}
