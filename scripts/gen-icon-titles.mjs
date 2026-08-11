// Emits scripts/icon-titles.txt: one canonical Fandom "File:Icon-X.png" title
// per line, derived from hero-name-map.mjs so the gallery-dl allowlist can
// never drift from the actual roster.
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildHeroList } from './hero-name-map.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const heroes = buildHeroList()

if (heroes.length !== 51) {
  throw new Error(`Expected 51 heroes, got ${heroes.length}`)
}

const lines = heroes.map((h) => `File:${h.iconTitle}`)
const out = path.join(__dirname, 'icon-titles.txt')
await writeFile(out, lines.join('\n') + '\n', 'utf8')
console.log(`Wrote ${lines.length} titles to ${out}`)
