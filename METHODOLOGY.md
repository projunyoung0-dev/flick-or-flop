# Methodology — FLICK OR FLOP (Category 3: Event Mini Game)

## The category's problem

A Cloud9 booth needs a game that **keeps a line moving**: a fan waits a few minutes, plays,
laughs (or groans), sees a result, and the next fan starts — while a **leaderboard on a second
monitor** quietly builds competition for the day. That means the game must be fast, obvious
without a tutorial, robust when used all day, and work **without Wi-Fi**.

## Our approach

### 1. One rule you understand before the countdown ends
**Click the cyan orbs. Don't click the red mines.**
The title screen is one sentence plus a single button ("CLICK ANYWHERE TO START"); the first
controls are literally the mouse button. A 3-2-1-GO countdown (≈2.3 s) is the entire tutorial.
The first orbs are large and slow, then size, speed and mine density ramp continuously, with
**FINAL RUSH** in the last 10 seconds.

### 2. A 60-second loop with an actual finish
- Round length is fixed at **60 s** — comfortably under the 3-minute limit and short enough
  that the queue never waits long behind one player.
- Every hit scores **100 + up to 90 speed bonus + 10 × (combo−1)** — so the skill being
  rewarded is exactly the esports skill the brief suggests: **fast, accurate flicking**.
- Red mines (−150 and combo reset) punish twitchy spam; empty clicks (−20) punish praying;
  an orb that expires untouched also breaks the combo — you can't wait for easy targets.
- Sound design doubles as feedback: Web Audio synthesizes every hit/miss/combo/whiff/mine in
  real time (no audio files), the hit pitch rises with your combo, and screen shake +
  brief hit-stop make impacts feel physical.

### 3. A clear ending, with personality
Every run ends on a **result screen**: a tier name (CERTIFIED FLOP → CLICK GREMLIN), a cheeky
rotating one-liner, big score, hits, accuracy, best combo, mines hit, board rank, a "NEW
RECORD!" badge when earned, the top-5 board, and a giant **PLAY AGAIN** button. The taunts are
original, playful, and never personal — the kind of line you photograph and send to the friend
who just beat you, which is exactly what keeps a booth queue talking.

### 4. Booth-ready by construction
- **Clean reset between players**: click anywhere / SPACE on the result screen, or an automatic
  return to the title screen after **25 s** (paused only while someone is typing a name).
  `NEW PLAYER` clears the name field; `R` aborts a round; `M` mutes; `F` fullscreen.
- **Local live leaderboard, no Wi-Fi**: scores are stored in `localStorage`
  (`flickOrFlop.leaderboard.v1`, top 24 kept, top 10 shown). A second monitor opens `?board=1`
  in the same browser for a full-screen **booth leaderboard** that refreshes instantly via the
  `storage` event (plus a 1 s poll) and shows score, combo and accuracy.
- **Robust timing**: the round clock is derived from `performance.now()` rather than frame
  counts, and time spent with the tab hidden is re-based so a covered tab can't expire a run.
- **Offline, static, dependency-free**: one HTML file + one CSS file + one JS file + two
  bundled SIL OFL fonts. Art is drawn on a 2D canvas. No CDN, no network requests, no storage
  beyond the leaderboard and settings.
- **Runs anywhere**: vanilla ES5-friendly JavaScript, responsive layout (1280×720 up to
  1920×1080 and beyond), `prefers-reduced-motion` support.

### 5. Originality & IP hygiene
Everything is original: the name FLICK OR FLOP, the cyan-orb/red-mine design, the canvas art,
the Web Audio sound design, the tier names and ending lines. No Riot Games or Cloud9
trademarks, agent names, player names, logos or art are used anywhere.

## JetBrains tooling in the workflow

The build was reviewed and hardened with **JetBrains Junie CLI** (free Junie Lite tier):

1. `.junie/guidelines.md` encodes the project's booth constraints so Junie audits against
   *our* rules.
2. Junie performed a booth-readiness audit and authored **`QA_REPORT.md`**, finding two real
   defects (an ES5-hostile `findIndex` call in the result flow and an over-broad `?board=1`
   query match) plus five ranked improvements.
3. Junie fixed both defects in `game.js`, added `prefers-reduced-motion` CSS, and verified
   its changes with a source-level assertion script.
4. The result was confirmed with an automated headless-Chromium smoke test and a recorded
   playthrough (the demo video).

See `AI_SHOWCASE.md` for the full story and `.junie/sessions/` for the transcripts.

## How we know it works

| Check | Result |
|---|---|
| Title → click → countdown → round starts | ✅ (~2.3 s countdown) |
| Timed orb hits build score & combo (14 hits, 3,453 pts) | ✅ |
| Whiff / mine penalties reset combo | ✅ (−20 / −150) |
| Result screen: tier, taunt, stats, rank, record badge | ✅ |
| Leaderboard saved to `localStorage`; survives reload | ✅ |
| PLAY AGAIN / NEW PLAYER / auto-reset (25 s) | ✅ |
| `?board=1` live booth board reflects new runs | ✅ |
| No console errors; fully offline (only local files) | ✅ |
| Booth-readiness audit by JetBrains Junie | `QA_REPORT.md` |
