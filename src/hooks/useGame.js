import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ROSTER } from '../data/roster'
import { playClip, prefetch } from '../audio/engine'
import {
  loadStats,
  recordAttempt as persistAttempt,
  loadSettings,
  saveSettings,
  clearStats as clearPersistedStats,
} from '../store/stats'
import { worstHeroes } from '../store/derive'

const BASE = import.meta.env.BASE_URL

function assetUrl(relPath) {
  return `${BASE}${relPath}`
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

/** Which heroes a round's target hero may be drawn from, given the mode. */
function poolForMode(mode, role, attempts) {
  if (mode === 'practice-role' && role) {
    return ROSTER.filter((h) => h.role === role)
  }
  if (mode === 'practice-worst') {
    const ids = new Set(worstHeroes(attempts, 10))
    const filtered = ROSTER.filter((h) => ids.has(h.id))
    return filtered.length > 0 ? filtered : ROSTER
  }
  // 'grid' and 'practice-mc' both draw the target from the full roster —
  // practice-mc narrows the *choices* shown, not the pool of correct answers.
  return ROSTER
}

/**
 * Central game-state hook: owns the current round, the attempt log, and
 * settings. UI components read from this and call its actions; it's the
 * only thing that touches the audio engine and the stats store.
 */
export function useGame() {
  const [attempts, setAttempts] = useState(() => loadStats().attempts)
  const [settings, setSettings] = useState(() => loadSettings())
  const [mode, setMode] = useState('grid') // 'grid' | 'practice-mc' | 'practice-role' | 'practice-worst'
  const [practiceRole, setPracticeRole] = useState('tank')
  const [round, setRound] = useState(null)
  const [loading, setLoading] = useState(false)
  const [audioError, setAudioError] = useState(null)

  const attemptsRef = useRef(attempts)
  attemptsRef.current = attempts
  const settingsRef = useRef(settings)
  settingsRef.current = settings
  const roundRef = useRef(round)
  roundRef.current = round
  const nextHeroRef = useRef(null)

  const heroById = useMemo(() => new Map(ROSTER.map((h) => [h.id, h])), [])

  const buildMcOptions = useCallback((correctHero) => {
    const others = ROSTER.filter((h) => h.id !== correctHero.id)
    const shuffled = [...others].sort(() => Math.random() - 0.5).slice(0, 3)
    return [...shuffled, correctHero].sort(() => Math.random() - 0.5)
  }, [])

  const beginRound = useCallback(
    async (modeArg, roleArg, heroOverride) => {
      const source =
        modeArg === 'practice-mc' ? ROSTER : poolForMode(modeArg, roleArg, attemptsRef.current)
      const hero = heroOverride ?? pickRandom(source)
      const mcOptions = modeArg === 'practice-mc' ? buildMcOptions(hero) : null
      const attemptMode = modeArg === 'grid' ? 'grid' : 'practice'
      const distanceSetting = settingsRef.current.distanceSetting
      const isDistant = distanceSetting === 'mixed' ? Math.random() < 0.5 : distanceSetting === 'on'

      setLoading(true)
      setAudioError(null)
      setRound({
        hero,
        excerpt: null,
        guess: null,
        correct: null,
        revealed: false,
        startedAt: null,
        mcOptions,
        attemptMode,
        // The grid of *answer choices* for this round. 'grid' shows the full
        // roster (it's the real scored mode); practice-role/worst narrow the
        // choices to match the pool the hero was actually drawn from, or
        // "practice by role" would be no easier than the full grid.
        pool: source,
        distanceSetting,
        isDistant,
      })

      try {
        const result = await playClip(hero.id, assetUrl(hero.sound), {
          distanceMode: isDistant,
          volume: settingsRef.current.soundVolume,
        })
        setRound((r) =>
          r && r.hero.id === hero.id
            ? { ...r, excerpt: result.excerpt, startedAt: Date.now() }
            : r,
        )
      } catch (err) {
        setAudioError(err.message || 'Failed to play audio.')
      } finally {
        setLoading(false)
      }

      // Prefetch a likely-next clip so advancing to the next round is instant.
      const nextSource =
        modeArg === 'practice-mc' ? ROSTER : poolForMode(modeArg, roleArg, attemptsRef.current)
      const next = pickRandom(nextSource)
      nextHeroRef.current = next
      prefetch(next.id, assetUrl(next.sound))
    },
    [buildMcOptions],
  )

  // Start the very first round once, on mount.
  useEffect(() => {
    beginRound('grid', null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const replay = useCallback(async () => {
    if (!round || !round.excerpt) return
    try {
      await playClip(round.hero.id, assetUrl(round.hero.sound), {
        excerpt: round.excerpt,
        distanceMode: !!round.isDistant,
        volume: settingsRef.current.soundVolume,
      })
    } catch (err) {
      setAudioError(err.message || 'Failed to replay audio.')
    }
  }, [round])

  /** Plays a specific hero's clip on demand — used for the A/B mistake replay. */
  const playHeroClip = useCallback(
    async (heroId, excerptOverride) => {
      const hero = heroById.get(heroId)
      if (!hero) return
      try {
        await playClip(hero.id, assetUrl(hero.sound), {
          excerpt: excerptOverride,
          distanceMode: !!(round && round.isDistant),
          volume: settingsRef.current.soundVolume,
        })
      } catch (err) {
        setAudioError(err.message || 'Failed to play audio.')
      }
    },
    [heroById, round],
  )

  const submitGuess = useCallback((guessId) => {
    // Reads the current round from a ref rather than a setState updater —
    // persistAttempt() is a side effect (localStorage write), and React
    // StrictMode double-invokes updater functions in dev to catch exactly
    // this kind of impurity, which would otherwise record every guess twice.
    const r = roundRef.current
    if (!r || r.revealed) return
    const correct = guessId === r.hero.id
    const ms = r.startedAt ? Date.now() - r.startedAt : null

    const attempt = {
      t: Date.now(),
      hero: r.hero.id,
      guess: guessId,
      correct,
      mode: r.attemptMode,
      ms,
      distanceSetting: r.distanceSetting,
    }
    persistAttempt(attempt)
    setAttempts((prev) => [...prev, attempt])
    setRound({ ...r, guess: guessId, correct, revealed: true })
  }, [])

  const nextRound = useCallback(() => {
    beginRound(mode, practiceRole, nextHeroRef.current)
  }, [beginRound, mode, practiceRole])

  const switchMode = useCallback(
    (newMode, roleArg) => {
      setMode(newMode)
      const effectiveRole = roleArg ?? practiceRole
      if (roleArg) setPracticeRole(roleArg)
      beginRound(newMode, effectiveRole)
    },
    [beginRound, practiceRole],
  )

  const updateSettings = useCallback((patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch }
      saveSettings(next)
      return next
    })
  }, [])

  const importAttempts = useCallback((newAttempts) => {
    setAttempts(newAttempts)
  }, [])

  const resetStats = useCallback(() => {
    clearPersistedStats()
    setAttempts([])
  }, [])

  return {
    roster: ROSTER,
    heroById,
    attempts,
    settings,
    updateSettings,
    mode,
    practiceRole,
    switchMode,
    round,
    loading,
    audioError,
    nextRound,
    replay,
    playHeroClip,
    submitGuess,
    importAttempts,
    resetStats,
  }
}
