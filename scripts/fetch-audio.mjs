// One-time vendoring: download every footstep clip from Polikosaurio/herostep
// into public/steps/. Upstream filenames are kept verbatim — they become the
// canonical hero `id` used everywhere else in the app (roster.js, stats, etc).
//
// Usage: node scripts/fetch-audio.mjs

import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUT_DIR = path.join(__dirname, '..', 'public', 'steps')
const API_URL =
  'https://api.github.com/repos/Polikosaurio/herostep/contents/assets/steps'
const UA = 'footsteps-trainer-asset-fetch (github.com pages static site)'

async function main() {
  console.log(`Listing ${API_URL} ...`)
  const res = await fetch(API_URL, {
    headers: { 'User-Agent': UA, Accept: 'application/vnd.github+json' },
  })
  if (!res.ok) {
    throw new Error(`GitHub API request failed: ${res.status} ${res.statusText}`)
  }
  const entries = await res.json()
  const oggFiles = entries.filter((e) => e.type === 'file' && e.name.endsWith('.ogg'))

  if (oggFiles.length === 0) {
    throw new Error('No .ogg files found in assets/steps — upstream layout may have changed.')
  }

  console.log(`Found ${oggFiles.length} .ogg files. Downloading to ${OUT_DIR} ...`)
  await mkdir(OUT_DIR, { recursive: true })

  let ok = 0
  const failed = []
  for (const entry of oggFiles) {
    const dest = path.join(OUT_DIR, entry.name)
    try {
      const fileRes = await fetch(entry.download_url, { headers: { 'User-Agent': UA } })
      if (!fileRes.ok) throw new Error(`HTTP ${fileRes.status}`)
      const buf = Buffer.from(await fileRes.arrayBuffer())
      if (buf.length === 0) throw new Error('empty response body')
      await writeFile(dest, buf)
      ok += 1
      process.stdout.write(`  ${entry.name} (${buf.length} bytes)\n`)
    } catch (err) {
      failed.push({ name: entry.name, error: err.message })
    }
  }

  console.log(`\nDownloaded ${ok}/${oggFiles.length} audio files.`)
  if (failed.length > 0) {
    console.error('Failed:')
    for (const f of failed) console.error(`  ${f.name}: ${f.error}`)
    process.exitCode = 1
  }
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
