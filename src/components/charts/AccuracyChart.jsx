import './chartSetup'
import { Line } from 'react-chartjs-2'
import { accuracyOverTime, ROLLING_WINDOW } from '../../store/derive'

/**
 * The "am I getting better" chart. Raw per-attempt correctness is a 0/1
 * square wave and unreadable, so this plots a moving average over a
 * ROLLING_WINDOW-attempt sliding window, plus the flatter cumulative
 * all-time line for long-run trend.
 */
export default function AccuracyChart({ attempts }) {
  const points = accuracyOverTime(attempts)

  if (!points) {
    const scoredSoFar = attempts.filter((a) => a.mode === 'grid').length
    return (
      <div className="chart-placeholder">
        Play {ROLLING_WINDOW - scoredSoFar} more scored round
        {ROLLING_WINDOW - scoredSoFar === 1 ? '' : 's'} to see your accuracy trend.
      </div>
    )
  }

  const data = {
    labels: points.map((p) => p.index),
    datasets: [
      {
        label: `Rolling accuracy (last ${ROLLING_WINDOW})`,
        data: points.map((p) => Math.round(p.movingAvg * 100)),
        borderColor: '#e8720c',
        backgroundColor: 'rgba(232, 114, 12, 0.15)',
        fill: true,
        tension: 0.25,
        pointRadius: 0,
      },
      {
        label: 'All-time accuracy',
        data: points.map((p) => Math.round(p.cumulativeAvg * 100)),
        borderColor: '#6b6b76',
        borderDash: [4, 4],
        pointRadius: 0,
        tension: 0.1,
      },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: { min: 0, max: 100, ticks: { callback: (v) => `${v}%` } },
      x: { title: { display: true, text: 'Attempt #' } },
    },
    plugins: { legend: { position: 'bottom' } },
  }

  return (
    <div style={{ height: 260 }}>
      <Line data={data} options={options} />
    </div>
  )
}
