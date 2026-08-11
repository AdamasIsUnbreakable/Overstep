// localStorage persistence for the attempt log.
//
// Chosen over cookies deliberately: cookies cap at ~4KB and ride along on
// every HTTP request for data the server never sees. localStorage gives
// ~5MB, client-only, and is what a static GitHub Pages site can actually use
// for "remember my stats between visits."
//
// The log is append-only (every attempt, not just running win/loss counts)
// because that's what makes the charts and confusion-pair analysis possible
// after the fact — you cannot recover per-hero or time-series data from a
// single counter.

const STATS_KEY = 'footsteps.stats.v1'
const SETTINGS_KEY = 'footsteps.settings.v1'
const MAX_ATTEMPTS = 20000

const DEFAULT_SETTINGS = {
  distanceSetting: 'off', // 'off' | 'on' | 'mixed'
  soundVolume: 1,
}

function safeParse(json, fallback) {
  if (!json) return fallback
  try {
    const parsed = JSON.parse(json)
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

/**
 * @returns {{version: number, attempts: Array<{t:number, hero:string, guess:string, correct:boolean, mode:string, ms:number}>}}
 */
export function loadStats() {
  const raw = safeParse(localStorage.getItem(STATS_KEY), null)
  if (!raw || !Array.isArray(raw.attempts)) {
    return { version: 1, attempts: [] }
  }
  return raw
}

function saveStats(stats) {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats))
    return true
  } catch {
    // Quota exceeded or private-mode storage rejection — degrade silently,
    // the session still works, it just won't persist across reloads.
    return false
  }
}

/**
 * Appends one attempt to the log, pruning to the most recent MAX_ATTEMPTS so
 * a long-running session can never hit a quota error mid-round.
 */
export function recordAttempt(attempt) {
  const stats = loadStats()
  stats.attempts.push(attempt)
  if (stats.attempts.length > MAX_ATTEMPTS) {
    stats.attempts = stats.attempts.slice(stats.attempts.length - MAX_ATTEMPTS)
  }
  saveStats(stats)
  return stats
}

export function clearStats() {
  try {
    localStorage.removeItem(STATS_KEY)
  } catch {
    // ignore
  }
}

export function loadSettings() {
  const raw = safeParse(localStorage.getItem(SETTINGS_KEY), null)
  return { ...DEFAULT_SETTINGS, ...(raw ?? {}) }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    // ignore
  }
}

export function exportStatsJson() {
  const stats = loadStats()
  return JSON.stringify(stats, null, 2)
}

/**
 * Imports a previously exported JSON blob. Replaces the current log wholesale
 * rather than merging — merging risks duplicate/out-of-order entries if the
 * user imports the same export twice.
 */
export function importStatsJson(json) {
  const parsed = JSON.parse(json)
  if (!parsed || !Array.isArray(parsed.attempts)) {
    throw new Error('Invalid stats file: missing "attempts" array.')
  }
  const stats = { version: 1, attempts: parsed.attempts }
  saveStats(stats)
  return stats
}
