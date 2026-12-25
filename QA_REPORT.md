# Booth Readiness QA Report

Scope: static source audit. No test files were present; runtime smoke tests were not run because Node.js is unavailable in this environment.

## Top strengths
- Round duration uses `performance.now()` against a 60,000 ms target; hidden-tab time is rebased (`game.js:11, 668-716, 924-930`).
- The 3-2-1-GO countdown completes in about 2.28 seconds; hit score rewards both speed and combo, while mines cost 150 (`game.js:321-354, 429-475`).
- Leaderboard is local, bounded, and rendered with `textContent` for player-entered names; the separate board refreshes and listens for storage changes (`game.js:90-111, 541-555, 607-654, 973-975`).
- Local fonts, canvas art, and Web Audio synthesis support the offline/no-CDN goal (`styles.css:5-19`, `game.js:113-222`).
- Instructions are concise and playful, and the title screen offers one-click start plus visible rules (`index.html:35-48`).

## Real bugs found
- **Fixed — ES5 compatibility:** Replaced `Array.prototype.findIndex` with an ES5-safe loop so `endRound()` can fill result details and schedule auto-reset in ES5-only browsers.
- **Fixed — Board query overmatch:** Anchored the `board=1` query match so `?board=10` and `?board=1extra` do not open board mode.

## Five small improvements (ranked by impact / effort)
1. **High / Medium — Accessibility:** Add keyboard play for canvas targets; gameplay is pointer-only and the HUD is `aria-hidden` (`index.html:16,19-32`; `game.js:505-532`).
2. **Medium / Low — Storage resilience:** Surface write failures and keep a usable in-memory board when reads work but localStorage writes fail (`game.js:92-101`).
3. **Medium / Low — Booth reset:** Resume or complete the result auto-reset after the name field is left focused, so unattended results cannot remain indefinitely (`game.js:586-596`).
4. **Fixed — Motion accessibility:** Honor `prefers-reduced-motion` by disabling animations and transitions, including pulsing, countdown, result, and toast motion.
5. **Medium / Medium — Regression coverage:** Add a small browser smoke test for countdown timing, hit/mine/whiff scoring, persisted results, replay, and `?board=1`.