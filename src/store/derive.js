// Pure selectors: attempt array -> derived stats. No storage access here,
// which keeps these independently testable without mocking localStorage.
//
// An attempt looks like:
//   { t: 1765400000000, hero: "ana", guess: "moira", correct: false, mode: "grid", ms: 3210 }
//
// `mode` is what keeps practice rounds from inflating the headline numbers:
// only "grid" (the scored, full-roster mode) counts toward the trend charts
// by default.

export const ROLLING_WINDOW = 25

export function scoredAttempts(attempts) {
  return attempts.filter((a) => a.mode === 'grid')
}

export function summary(attempts) {
  const scored = scoredAttempts(attempts)
  const wins = scored.filter((a) => a.correct).length
  const total = scored.length
  return {
    total,
    wins,
    losses: total - wins,
    accuracy: total === 0 ? null : wins / total,
  }
}

/** Accuracy filtered to scored attempts recorded under one distance setting ('off' | 'on' | 'mixed'). */
export function summaryByDistanceSetting(attempts, distanceSetting) {
  const scored = scoredAttempts(attempts).filter((a) => a.distanceSetting === distanceSetting)
  const wins = scored.filter((a) => a.correct).length
  const total = scored.length
  return {
    total,
    wins,
    losses: total - wins,
    accuracy: total === 0 ? null : wins / total,
  }
}

/** Current streak (from the most recent scored attempt backwards) and the best streak ever seen. */
export function streaks(attempts) {
  const scored = scoredAttempts(attempts)
  let best = 0
  let running = 0
  for (const a of scored) {
    if (a.correct) {
      running += 1
      best = Math.max(best, running)
    } else {
      running = 0
    }
  }

  let current = 0
  for (let i = scored.length - 1; i >= 0; i -= 1) {
    if (scored[i].correct) current += 1
    else break
  }

  return { current, best }
}

/**
 * Chronological moving-average accuracy over a sliding window, plus a
 * cumulative all-time accuracy line, both indexed by attempt number. Raw
 * per-attempt correctness is a 0/1 square wave, so this is what actually
 * shows a trend. Returns null if there aren't enough attempts yet — the UI
 * should show a "N more to go" placeholder instead of a misleading line.
 */
export function accuracyOverTime(attempts, windowSize = ROLLING_WINDOW) {
  const scored = scoredAttempts(attempts)
  if (scored.length < windowSize) return null

  const points = []
  let cumulativeCorrect = 0

  for (let i = 0; i < scored.length; i += 1) {
    cumulativeCorrect += scored[i].correct ? 1 : 0
    const windowStart = Math.max(0, i - windowSize + 1)
    const windowSlice = scored.slice(windowStart, i + 1)
    const windowCorrect = windowSlice.filter((a) => a.correct).length

    points.push({
      index: i + 1,
      movingAvg: windowCorrect / windowSlice.length,
      cumulativeAvg: cumulativeCorrect / (i + 1),
    })
  }

  return points
}

/** Per-hero accuracy, sorted worst-first (the heroes most worth drilling). */
export function perHeroAccuracy(attempts) {
  const scored = scoredAttempts(attempts)
  const byHero = new Map()

  for (const a of scored) {
    const entry = byHero.get(a.hero) ?? { hero: a.hero, attempts: 0, correct: 0 }
    entry.attempts += 1
    entry.correct += a.correct ? 1 : 0
    byHero.set(a.hero, entry)
  }

  return Array.from(byHero.values())
    .map((e) => ({ ...e, accuracy: e.correct / e.attempts }))
    .sort((a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts)
}

/** Top wrong-guess pairs: "you called X -> Y" counts, most frequent first. */
export function confusionPairs(attempts, limit = 10) {
  const scored = scoredAttempts(attempts)
  const counts = new Map()

  for (const a of scored) {
    if (a.correct || !a.guess) continue
    const key = `${a.hero}→${a.guess}`
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  return Array.from(counts.entries())
    .map(([key, count]) => {
      const [hero, guess] = key.split('→')
      return { hero, guess, count }
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
}

export function medianTimeMs(attempts) {
  const scored = scoredAttempts(attempts).filter((a) => typeof a.ms === 'number')
  if (scored.length === 0) return null
  const sorted = scored.map((a) => a.ms).sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid]
}

/** Heroes weighted toward ones you've missed most often — for the "worst 10" practice mode. */
export function worstHeroes(attempts, count = 10) {
  return perHeroAccuracy(attempts)
    .filter((e) => e.attempts >= 2)
    .slice(0, count)
    .map((e) => e.hero)
}
