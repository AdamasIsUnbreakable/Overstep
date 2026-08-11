# 👣 Footsteps

Listen to an Overwatch hero's footsteps, guess who it is from the full roster, and track whether
you're actually getting better over time.

Play it: _(add your GitHub Pages URL here once deployed)_

## Features

- **Full-roster quiz** — all 51 heroes (including the datamined/unreleased ones), each round plays a
  randomized 1.5–3s excerpt sliced from a 10s footstep loop, so you can't just memorize a fixed clip.
- **Practice modes** — multiple choice, restricted to one role, or "my worst" (your lowest-accuracy
  heroes). Practice rounds are logged separately and never affect your scored stats.
- **A/B mistake replay** — on a wrong guess, replay your guess's footsteps against the correct hero's,
  back to back, to actually fix the confusion.
- **Stats that persist** — every attempt is saved to `localStorage` (not cookies — see below), with
  charts for accuracy over time, per-hero accuracy, and your most common mix-ups.
- **Export/Import** — `localStorage` is per-browser and per-device and one cleared cache away from gone;
  export a JSON backup any time and re-import it later or on another machine.
- **Keyboard shortcuts** — `Space` replay, `Enter` next round, `/` focus search, `Esc` clear filter.

## Why localStorage instead of cookies

Cookies cap out around 4KB and get sent on every HTTP request for data the server never even sees.
`localStorage` gives ~5MB, stays entirely client-side, and is what a static site should actually use for
"remember my stats between visits."

## A real limitation, stated plainly

There is exactly **one 10-second recording per hero** in the source dataset. Train on it long enough and
you'll start memorizing that specific recording's cadence, not the hero's footsteps in general. Randomized
excerpting (a different random 1.5–3s slice every round) meaningfully mitigates this, but it isn't the same
as having multiple recordings per hero across different surfaces — and in-game footsteps also vary by floor
material, which this dataset doesn't capture. Expect the skill to transfer partially, not perfectly.

## Development

```bash
npm install
npm run dev
```

### Regenerating the vendored assets

The audio clips and hero icons are committed to the repo (`public/steps/`, `public/icons/`) rather than
fetched at runtime, so the site works offline and doesn't depend on third-party hosts staying up. To
regenerate them from scratch:

```bash
node scripts/fetch-audio.mjs          # downloads 51 .ogg clips from Polikosaurio/herostep
pip install gallery-dl                # if not already installed
node scripts/gen-gallery-dl-config.mjs
gallery-dl -D public/icons --config scripts/gallery-dl.conf "https://overwatch.fandom.com/wiki/Category:Overwatch_2_hero_icons"
node scripts/normalize-icons.mjs      # renames icons to <id>.png, regenerates src/data/roster.js
```

`normalize-icons.mjs` fails loudly (non-zero exit) if any hero ends up missing its sound or icon file,
rather than silently shipping a roster with holes.

### Build & deploy

```bash
npm run build
npm run preview   # sanity-check the production build locally
```

Pushing to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which builds and
publishes to GitHub Pages automatically. **One-time manual step:** in the repo's Settings → Pages, set
**Source** to **GitHub Actions** — the workflow won't do anything until that's set. If your default branch
isn't `main`, update the `on.push.branches` entry in the workflow file.

## Attribution & license

- Footstep audio from [Polikosaurio/herostep](https://github.com/Polikosaurio/herostep) (no license
  specified upstream — used here for this non-commercial fan project).
- Hero icons from the [Overwatch Fandom wiki](https://overwatch.fandom.com/), fetched with
  [gallery-dl](https://github.com/mikf/gallery-dl).
- Overwatch, all hero names, and all underlying character assets are the property of Blizzard
  Entertainment. This is an unofficial, non-commercial fan project and is not affiliated with or endorsed
  by Blizzard.
