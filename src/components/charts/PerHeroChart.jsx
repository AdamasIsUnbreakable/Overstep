import './chartSetup'
import { Bar } from 'react-chartjs-2'
import { perHeroAccuracy } from '../../store/derive'
import { ROSTER } from '../../data/roster'

const ROLE_COLORS = { tank: '#4682dc', damage: '#d23c3c', support: '#3cbe5a' }
const heroById = new Map(ROSTER.map((h) => [h.id, h]))

/** Per-hero accuracy, worst-first — shows what's worth drilling. */
export default function PerHeroChart({ attempts }) {
  const rows = perHeroAccuracy(attempts)

  if (rows.length === 0) {
    return <div className="chart-placeholder">Play a few rounds to see per-hero accuracy.</div>
  }

  const data = {
    labels: rows.map((r) => heroById.get(r.hero)?.name ?? r.hero),
    datasets: [
      {
        label: 'Accuracy',
        data: rows.map((r) => Math.round(r.accuracy * 100)),
        backgroundColor: rows.map((r) => ROLE_COLORS[heroById.get(r.hero)?.role] ?? '#888'),
      },
    ],
  }

  const options = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    scales: { x: { min: 0, max: 100, ticks: { callback: (v) => `${v}%` } } },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          afterLabel: (ctx) => {
            const row = rows[ctx.dataIndex]
            return `${row.correct}/${row.attempts} correct`
          },
        },
      },
    },
  }

  return (
    <div style={{ height: Math.max(200, rows.length * 22) }}>
      <Bar data={data} options={options} />
    </div>
  )
}
