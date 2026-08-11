// Web Audio playback engine for hero footstep clips.
//
// Design notes (see plan for full rationale):
// - Compressed ArrayBuffers are cached in full (all 51 clips ≈ 6 MB — cheap).
// - Decoded AudioBuffers are kept in a bounded LRU (~10 entries). Decoding a
//   ~10s Vorbis clip is single-digit ms, and holding all 51 decoded at once
//   would be ~200 MB of float32 PCM — not worth it.
// - Clip lengths are NOT uniform. Most are 10.00s but ramattra.ogg is 5.90s
//   and mauga.ogg is 9.33s (verified by inspecting the Ogg granule position
//   of every vendored file). Excerpt bounds are always derived from the
//   actual decoded AudioBuffer.duration, never a hardcoded constant.
// - A round's {offset, dur} is generated once and must be reused for Replay
//   — replaying a different slice would leak extra information.

const EXCERPT_MIN_S = 1.5
const EXCERPT_MAX_S = 3.0
const FADE_S = 0.03
const DECODED_CACHE_LIMIT = 10

let audioCtx = null

/** Compressed ArrayBuffers, id -> ArrayBuffer. Small enough to keep all. */
const rawCache = new Map()
/** In-flight raw fetches, id -> Promise<ArrayBuffer>, to dedupe concurrent calls. */
const rawInflight = new Map()
/** Decoded AudioBuffers, id -> AudioBuffer. Map insertion order doubles as LRU order. */
const decodedCache = new Map()

/**
 * Lazily creates (or resumes) the shared AudioContext. Must be called from
 * inside a user gesture handler the first time, or Chrome/Safari leave it
 * permanently suspended.
 */
export function getAudioContext() {
  if (!audioCtx) {
    const Ctor = window.AudioContext || window.webkitAudioContext
    audioCtx = new Ctor()
  }
  if (audioCtx.state === 'suspended') {
    // Fire-and-forget; playback code awaits decode anyway, which gives this
    // time to resolve before the source actually needs to start.
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

/** Feature-detect Ogg Vorbis support (fails on Safari < 17.4). */
export function supportsOggVorbis() {
  const probe = document.createElement('audio')
  return probe.canPlayType('audio/ogg; codecs="vorbis"') !== ''
}

async function fetchRaw(id, url) {
  if (rawCache.has(id)) return rawCache.get(id)
  if (rawInflight.has(id)) return rawInflight.get(id)

  const promise = (async () => {
    const res = await fetch(url)
    if (!res.ok) {
      throw new Error(`Failed to fetch clip "${id}" (${url}): HTTP ${res.status}`)
    }
    const buf = await res.arrayBuffer()
    rawCache.set(id, buf)
    rawInflight.delete(id)
    return buf
  })()

  rawInflight.set(id, promise)
  return promise
}

function touchDecodedLru(id, buffer) {
  if (decodedCache.has(id)) decodedCache.delete(id)
  decodedCache.set(id, buffer)
  while (decodedCache.size > DECODED_CACHE_LIMIT) {
    const oldestId = decodedCache.keys().next().value
    decodedCache.delete(oldestId)
  }
}

/**
 * Warms the compressed-clip cache without decoding. Call this for the next
 * round's hero while the current round is still being answered, so playback
 * is instant when the user advances.
 */
export function prefetch(id, url) {
  fetchRaw(id, url).catch(() => {
    // Swallow — a failed prefetch just means the real playExcerpt() call
    // will fetch (and surface the error) again when actually needed.
  })
}

/**
 * Decodes a clip, using the LRU cache when possible. Returns the decoded
 * AudioBuffer, whose .duration is the ground truth for excerpt bounds.
 */
async function decodeClip(id, url) {
  const cached = decodedCache.get(id)
  if (cached) {
    touchDecodedLru(id, cached)
    return cached
  }

  const raw = await fetchRaw(id, url)
  const ctx = getAudioContext()
  // decodeAudioData detaches/transfers the buffer in some implementations,
  // so decode a copy and keep the original in rawCache reusable.
  const buffer = await ctx.decodeAudioData(raw.slice(0))
  touchDecodedLru(id, buffer)
  return buffer
}

/**
 * Picks a random {offset, dur} excerpt window (in seconds) that fits inside
 * a clip of the given total duration. Clamps dur down for clips shorter than
 * EXCERPT_MAX_S (only ramattra, at 5.90s, is affected).
 */
export function randomExcerpt(clipDurationS) {
  const dur = Math.min(
    clipDurationS,
    EXCERPT_MIN_S + Math.random() * (EXCERPT_MAX_S - EXCERPT_MIN_S),
  )
  const maxOffset = Math.max(0, clipDurationS - dur)
  const offset = Math.random() * maxOffset
  return { offset, dur }
}

/**
 * Plays a clip. If `excerpt` is omitted, a new random window is chosen (and
 * returned) based on the clip's real decoded duration — pass the returned
 * excerpt back in on Replay to reproduce the exact same slice.
 *
 * distanceMode approximates a far-away enemy: a ~1.2kHz lowpass plus a bit
 * of gain reduction. Off by default.
 */
export async function playClip(
  id,
  url,
  { excerpt, distanceMode = false, volume = 1 } = {},
) {
  const buffer = await decodeClip(id, url)

  // Clamp against this clip's *actual* duration even when an excerpt was
  // passed in — clip lengths aren't uniform (ramattra.ogg is 5.90s, most
  // others are 10.00s), and the A/B mistake-replay reuses one hero's excerpt
  // window on a different hero's buffer, which may be shorter.
  let resolvedExcerpt = excerpt ?? randomExcerpt(buffer.duration)
  if (resolvedExcerpt.offset >= buffer.duration) {
    resolvedExcerpt = randomExcerpt(buffer.duration)
  } else if (resolvedExcerpt.offset + resolvedExcerpt.dur > buffer.duration) {
    resolvedExcerpt = {
      offset: resolvedExcerpt.offset,
      dur: buffer.duration - resolvedExcerpt.offset,
    }
  }
  const { offset, dur } = resolvedExcerpt

  const ctx = getAudioContext()
  const source = ctx.createBufferSource()
  source.buffer = buffer

  const gainNode = ctx.createGain()
  const fade = Math.min(FADE_S, dur / 2)
  const now = ctx.currentTime
  gainNode.gain.setValueAtTime(0, now)
  gainNode.gain.linearRampToValueAtTime(volume, now + fade)
  gainNode.gain.setValueAtTime(volume, now + dur - fade)
  gainNode.gain.linearRampToValueAtTime(0, now + dur)

  let lastNode = source
  lastNode.connect(gainNode)
  lastNode = gainNode

  if (distanceMode) {
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 1200
    lastNode.connect(filter)
    lastNode = filter
    gainNode.gain.setValueAtTime(volume * 0.6, now + fade)
    gainNode.gain.setValueAtTime(volume * 0.6, now + dur - fade)
  }

  lastNode.connect(ctx.destination)
  source.start(now, offset, dur)

  return {
    excerpt: resolvedExcerpt,
    stop() {
      try {
        source.stop()
      } catch {
        // Already stopped/ended — fine.
      }
    },
  }
}
