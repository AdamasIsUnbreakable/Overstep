// Emits scripts/gallery-dl.conf: a gallery-dl JSON config that restricts the
// Fandom category download to exactly the 51 canonical hero icon titles.
//
// Driven from a config file rather than --filter on the command line so the
// diacritic titles (Lúcio, Torbjörn) go through JSON's native UTF-8 handling
// instead of PowerShell -> subprocess argv encoding, which is not reliable
// for non-ASCII characters on Windows.
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildHeroList } from './hero-name-map.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const heroes = buildHeroList()

if (heroes.length !== 51) {
  throw new Error(`Expected 51 heroes, got ${heroes.length}`)
}

const allowedTitles = heroes.map((h) => `File:${h.iconTitle}`)

// file-filter is evaluated per-file with file metadata as locals.
// canonicaltitle is the exact "File:X.png" title MediaWiki reports — an
// unambiguous match, unlike filename (no extension) or url (contains a
// rotating cache-buster query string).
const allowedSetLiteral =
  '{' + allowedTitles.map((t) => JSON.stringify(t)).join(', ') + '}'

const config = {
  extractor: {
    fandom: {
      'file-filter': `canonicaltitle in ${allowedSetLiteral}`,
      directory: [],
      filename: '{filename}.{extension}',
    },
  },
}

const out = path.join(__dirname, 'gallery-dl.conf')
await writeFile(out, JSON.stringify(config, null, 2), 'utf8')
console.log(`Wrote gallery-dl config with ${allowedTitles.length} allowed titles to ${out}`)
