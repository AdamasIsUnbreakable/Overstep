// Single source of truth for id -> display name -> Fandom icon title.
// Used by both the gallery-dl allowlist and the post-download normalize step,
// so the two can never drift apart.

// Irregular cases where mechanical capitalize(id) doesn't match either the
// display name or the Fandom file title.
const OVERRIDES = {
  dva: { name: 'D.Va', icon: 'D.Va' },
  lucio: { name: 'Lúcio', icon: 'Lúcio' },
  torbjorn: { name: 'Torbjörn', icon: 'Torbjörn' },
  soldier76: { name: 'Soldier: 76', icon: 'Soldier 76' },
  junkerqueen: { name: 'Junker Queen', icon: 'Junker Queen' },
  wreckingball: { name: 'Wrecking Ball', icon: 'Wrecking Ball' },
  jetpackcat: { name: 'Jetpack Cat', icon: 'Jetpack Cat' },
  // These two are lowercase uploads on the wiki (Icon-Cassidy.png /
  // Icon-Kiriko.png are either a byte-identical duplicate or a redirect —
  // verified by hand — but the lowercase form is the real category member).
  cassidy: { name: 'Cassidy', icon: 'cassidy' },
  kiriko: { name: 'Kiriko', icon: 'kiriko' },
}

const ROLES = {
  tank: [
    'dva', 'doomfist', 'domina', 'hazard', 'junkerqueen', 'mauga', 'orisa',
    'ramattra', 'reinhardt', 'roadhog', 'sigma', 'winston', 'wreckingball', 'zarya',
  ],
  damage: [
    'anran', 'ashe', 'bastion', 'cassidy', 'echo', 'emre', 'freja', 'genji',
    'hanzo', 'junkrat', 'mei', 'pharah', 'reaper', 'sierra', 'sojourn',
    'soldier76', 'sombra', 'symmetra', 'torbjorn', 'tracer', 'vendetta',
    'venture', 'widowmaker',
  ],
  support: [
    'ana', 'baptiste', 'brigitte', 'illari', 'jetpackcat', 'juno', 'kiriko',
    'lifeweaver', 'lucio', 'mercy', 'mizuki', 'moira', 'wuyang', 'zenyatta',
  ],
}

function capitalize(id) {
  return id.charAt(0).toUpperCase() + id.slice(1)
}

/** @returns {{id: string, name: string, role: 'tank'|'damage'|'support', iconTitle: string}[]} */
export function buildHeroList() {
  const heroes = []
  for (const [role, ids] of Object.entries(ROLES)) {
    for (const id of ids) {
      const override = OVERRIDES[id]
      const name = override?.name ?? capitalize(id)
      const iconBase = override?.icon ?? capitalize(id)
      heroes.push({ id, name, role, iconTitle: `Icon-${iconBase}.png` })
    }
  }
  heroes.sort((a, b) => a.id.localeCompare(b.id))
  return heroes
}
