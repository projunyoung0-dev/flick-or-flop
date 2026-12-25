# FLICK OR FLOP — Project Guidelines (JetBrains Junie)

This repository contains **FLICK OR FLOP**, a 60-second booth arcade mini-game built for the
Cloud9 × JetBrains "Sky's The Limit" Hackathon 2026 (Category 3 — Event Mini Game).

## What matters most
- **Zero dependencies, zero network.** The game must run offline from a static file host
  (GitHub Pages) or a USB stick. No CDNs, no analytics, no external requests.
- **Booth-ready.** One-click start, 60-second rounds, clean reset between players, and a
  local leaderboard in `localStorage` (no Wi-Fi needed). A second monitor can open
  `?board=1` for the live booth leaderboard.
- **Original assets only.** Art is drawn on a 2D canvas; sound is synthesized with the
  Web Audio API at runtime. The only third-party files are two SIL OFL fonts in
  `assets/fonts/` (licenses included). Do not use Riot/Cloud9 trademarks, names or art.
- **No real names or personal data** in UI copy, comments, commits, or docs. Use the
  pen name "Mujeok Notes" for authorship mentions.

## Code conventions
- Vanilla HTML/CSS/JS. `index.html` → `styles.css` → `game.js` (single IIFE, `'use strict'`).
- No build step, no frameworks. ES5-friendly syntax (`var`, `function`) so it runs on any
  booth laptop browser.
- Keep timing logic in `performance.now()` milliseconds; the round clock must stay
  accurate even if frames are dropped.
- Test hooks live on `window.__flick` (state snapshot / start / end) — keep them working
  so the Playwright smoke test can drive the game headlessly.
- Tone of copy: cheeky, playful, family-friendly trash talk. Never insulting,
  discriminatory or personal.
- When changing gameplay numbers, keep the 60-second round, the 1.5k / 4k / 7.5k / 12.5k / 20k tier
  thresholds, and the "fast click = bigger score" rule intact unless asked otherwise.

## How to verify a change
1. Open `index.html` (or serve the folder with `python3 -m http.server`).
2. A single click on the title screen must start the 3-2-1-GO countdown within 2.6 s.
3. Clicking a cyan orb adds score and bumps the combo; clicking a red mine subtracts 150
   and resets the combo; clicking empty space is a small whiff penalty.
4. `window.__flick.endRound()` must show the result screen, save the score to
   `localStorage` (`flickOrFlop.leaderboard.v1`), and `#againBtn` must start a new round.
5. `?board=1` must show the same leaderboard without any network access.
