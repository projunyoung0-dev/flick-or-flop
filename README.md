# FLICK OR FLOP

**60 seconds. One mouse. Zero excuses.**

A booth-ready reaction / flick arcade mini-game built for **Cloud9 × JetBrains: Sky's The Limit
Hackathon 2026** — **Category 3 (Event Mini Game)**.

| | |
|---|---|
| 🎮 **Play now** | https://projunyoung0-dev.github.io/flick-or-flop/ |
| 🖥 **Booth leaderboard monitor** | https://projunyoung0-dev.github.io/flick-or-flop/?board=1 |
| 🎬 **Demo video (≤ 3 min, YouTube)** | https://youtu.be/zy5TheHQYk8 |
| 🏆 **Devpost submission** | https://devpost.com/software/flick-or-flop |
| 🧾 **QA report (written by JetBrains Junie)** | [`QA_REPORT.md`](QA_REPORT.md) |
| 🤖 **AI workflow story (Bonus Prize entry)** | [`AI_SHOWCASE.md`](AI_SHOWCASE.md) |
| 📐 **Methodology write-up** | [`METHODOLOGY.md`](METHODOLOGY.md) |

---

## What it is

FLICK OR FLOP is a one-button, tutorial-free arcade game designed for a **Cloud9 event booth**.
A visitor walks up, **clicks anywhere** on the title screen, and gets a 3-2-1-GO countdown into a
**60-second round** of cyan orbs and red mines:

- **Cyan orbs** — click them before the ring around them runs out. **Faster = more points.**
- **Red mines** — don't touch them. One click costs 150 points and nukes your combo.
- **Combo** — every consecutive hit raises your multiplier bonus and the pitch of the hit sound.
- **FINAL RUSH** — the last 10 seconds spawn faster, smaller, and a lot more mines.
- **Ending screen** — a score tier, a cheeky one-liner, your stats, your board rank, and
  **PLAY AGAIN** (click anywhere or press SPACE). The game returns to the title screen by
  itself after 25 seconds so an unattended booth resets cleanly for the next player.

Everything runs **offline in a single static page**: art is drawn on a 2D canvas, sound is
synthesized live with the **Web Audio API**, and the leaderboard lives in **`localStorage`**.
No CDN, no network calls, no analytics, no build step, no dependencies.

---

## Quick start

```bash
# option 1: just open the file
open index.html            # (or double-click it)

# option 2: any static server
python3 -m http.server 8080
# → http://localhost:8080/           (game)
# → http://localhost:8080/?board=1   (big booth leaderboard for a second screen)
```

Deploying anywhere static (GitHub Pages, a USB stick, a laptop) is the same — copy the folder.

### Controls

| Input | Action |
|---|---|
| **Click / tap anywhere** | Start round · play · "PLAY AGAIN" from the result screen |
| **SPACE / ENTER** | Start or replay from the title / result screen |
| **M** | Mute / unmute (saved) |
| **F** | Fullscreen |
| **R** | Abort the current round and return to the title screen |
| **ESC** | Leave the current round |

### Scoring

| Event | Points |
|---|---|
| Cyan orb hit | **+100** base + up to **+90** speed bonus + **+10 × (combo−1)** (max +300) |
| Red mine clicked | **−150** and combo reset |
| Empty-space click (whiff) | **−20** and combo reset |
| Orb expires untouched | combo reset |

Combo milestones (every 5th hit) play an arpeggio and pop a `COMBO ×N!` toast. The hit sound
rises in pitch with the combo, so you can *hear* how hot a streak is from across the booth.

### Score tiers & ending lines

| Tier | Score | Sample ending line |
|---|---|---|
| **CERTIFIED FLOP** | 0 – 1,499 | "Was that your warm-up, or did the mouse take the day off?" |
| **WARM-UP WARRIOR** | 1,500 – 3,999 | "You found the mouse. Now find the timing." |
| **MID-LADDER MENACE** | 4,000 – 7,499 | "The leaderboard noticed you. It's not worried yet." |
| **FLICK DEALER** | 7,500 – 12,499 | "The targets are filing a formal complaint about you." |
| **PIXEL SNIPER** | 12,500 – 19,999 | "Who let the aim demon out of the practice range?" |
| **CLICK GREMLIN** | 20,000+ | "Certified click gremlin. Touch grass after your shift." |

Each tier has several rotating lines. The tone is cheeky arcade trash-talk — never personal,
never insulting. All names, art, sounds and copy are original (no Riot Games / Cloud9 assets,
agent names, player names or logos).

### Booth setup (no Wi-Fi required)

1. Open the live demo on the booth PC, press **F** for fullscreen.
2. On a **second monitor**, open `…/?board=1` in the same browser. It shows the **local live
   leaderboard** (top 10, with combo and accuracy) and updates instantly when a new run is saved
   (`storage` event + 1 s polling). Same device → same `localStorage` → no network needed.
3. Hand the mouse to the next visitor: **click anywhere** on the result screen, or wait 25 s for
   the automatic reset to the title screen.
4. Optional: `NEW PLAYER` on the result screen clears the name field to `YOU` for the next
   visitor; type any 10-character name to claim the score on the board.

Leaderboard storage: `localStorage["flickOrFlop.leaderboard.v1"]` — top 24 kept, top 10 shown.
A separate `?board=1` tab never writes; it only reads.

---

## Built with JetBrains tooling

This project was developed and reviewed with **JetBrains Junie CLI** — the JetBrains AI coding
agent — running the free **Junie Lite** tier (`junie-lite`, provider `jetbrains-ai`).

- **`junie` CLI v26.12.2 (build 4327.12)** was installed with JetBrains' official installer and
  signed in with a JetBrains Account.
- **`.junie/guidelines.md`** holds the project rules Junie follows on every run (zero-dependency,
  booth-ready, original-assets-only, ES5-friendly conventions, copy tone, verification steps).
- **Junie wrote [`QA_REPORT.md`](QA_REPORT.md)** after auditing the booth loop — and found two real
  defects: an `Array.prototype.findIndex` call that would throw in an ES5-only browser, and an
  unanchored `?board=1` query check that would also match `?board=10`.
- **Junie then fixed both defects** in `game.js`, added `prefers-reduced-motion` support to
  `styles.css`, and updated the QA report. The fixes were verified with an automated headless
  Chromium smoke test (start → countdown → clicks → whiff → result → replay → board mode).
- **`.junie/sessions/`** keeps the transcripts of the three Junie sessions (summarize → audit →
  fix), each saved with its `settings.json` showing `modelId: junie-lite` /
  `providerCode: jetbrains-ai`.

Read the full story in **[`AI_SHOWCASE.md`](AI_SHOWCASE.md)**.

---

## Project layout

```
index.html                 game shell: attract screen, HUD, result card, booth board
styles.css                 neon booth UI, bundled OFL fonts, responsive + reduced motion
game.js                    the whole game (single IIFE, ES5-friendly, no dependencies)
assets/fonts/              Bungee + Chakra Petch (SIL OFL 1.1, licenses included)
.junie/guidelines.md       JetBrains Junie project guidelines
.junie/sessions/           Junie session transcripts + settings (tool-use evidence)
QA_REPORT.md               booth-readiness QA report authored by Junie CLI
AI_SHOWCASE.md             Bonus Prize write-up: how Junie was used to build & harden the game
METHODOLOGY.md             approach & how the game solves the Category 3 brief
LICENSE                    MIT
```

## Verification

- `QA_REPORT.md` — static booth-readiness audit by JetBrains Junie CLI.
- Automated smoke test (Playwright + headless Chromium, not shipped in this repo):
  - title screen renders with no console errors; one click → `countdown` → `playing`
  - 14 timed orb clicks → score 3,453, combo ×14; whiff → −20 and combo reset
  - `endRound()` → result screen, tier line, stats, record badge, board entry saved
  - `PLAY AGAIN` → new countdown → round; `?board=1` → leaderboard renders from `localStorage`
  - decoy hits → −150, combo reset, screen shake + hit-stop (verified in the recorded demo)
- Manual: played at 1280×720 and 1920×1080, fullscreen, muted and unmuted.

## License

Code and original assets: **MIT** © 2026 Mujeok Notes — see [`LICENSE`](LICENSE).
Fonts: **SIL Open Font License 1.1** (`assets/fonts/OFL.txt`, `assets/fonts/OFL-ChakraPetch.txt`).

FLICK OR FLOP is an original work. It is not affiliated with, sponsored by, or endorsed by Riot
Games, Cloud9 Esports, or JetBrains; those names appear only to describe the hackathon context.
