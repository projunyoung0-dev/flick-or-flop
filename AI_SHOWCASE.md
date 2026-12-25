# AI-Powered Workflow Story — building FLICK OR FLOP with JetBrains Junie

**Bonus Prize entry: Best AI-Powered Workflow Story**
Project: FLICK OR FLOP — Cloud9 × JetBrains "Sky's The Limit" Hackathon 2026, Category 3 (Event Mini Game)
Author: Mujeok Notes

This is the short, honest account of how **JetBrains Junie CLI** (the JetBrains AI coding agent,
free **Junie Lite** tier) was used to build and harden FLICK OR FLOP — what we asked it, what it
found, what it changed, and how every change was verified.

---

## 1. The setup: a booth game with hard, boring constraints

FLICK OR FLOP is a 60-second, one-button booth arcade: cyan orbs to flick, red mines to dodge,
combo scoring, a cheeky tiered ending screen, and a **local leaderboard** that must work with
**no Wi-Fi** at a Cloud9 booth. The boring constraints are the ones that break live events:

- zero dependencies, zero network requests, static hosting only;
- 60-second round timing that survives dropped frames and hidden tabs;
- clean reset between players (auto-reset, play-again, new-player);
- a second monitor showing the live booth leaderboard from the same `localStorage`;
- original art/audio only (canvas art + Web Audio synthesis) and family-friendly trash-talk copy;
- ES5-friendly vanilla JS so it runs on whatever laptop the booth has.

Those rules had to live *next to the code where the agent could see them*, so we put them in
**`.junie/guidelines.md`** — JetBrains Junie's project-guidelines file. From then on every Junie
session loaded those rules automatically (the transcript shows the project trusted and guidelines
applied).

```
.junie/
├── guidelines.md          ← project rules Junie reads on every run
└── sessions/              ← saved Junie transcripts + settings.json (model: junie-lite)
```

Tooling used, in one line: **JetBrains Junie CLI v26.12.2 (build 4327.12)**, installed with
JetBrains' official installer (`curl -fsSL https://junie.jetbrains.com/install.sh | bash`), signed
in with a JetBrains Account, running **Junie Lite** (`modelId: junie-lite`, `providerCode:
jetbrains-ai`) in both interactive TUI and headless (`junie --task "…"`) modes.

> Evidence: `.junie/guidelines.md`, `.junie/sessions/session-261225-175407-w49j/` (audit) and
> `…-175502-y61d/` (fixes). Each `settings.json` records `"model":{"modelId":"junie-lite",
> "providerCode":"jetbrains-ai"}`.

---

## 2. Session 1 — "What does this project actually do?"

A read-only sanity prompt after the game was first playable:

```bash
junie --task "Read the files in this project (index.html, styles.css, game.js) and give a
3-sentence summary of what the game does. Do not modify any files."
```

Junie opened `index.html`, `styles.css` and `game.js` (the session log shows each file read) and
answered:

> "FLICK OR FLOP is a self-contained 60-second arcade game where players click cyan orbs before
> they disappear and avoid red mines. Faster orb hits earn more points and build combos, while
> mine hits and empty-space clicks cost points and break the combo. The game presents performance
> stats and rankings afterward, saving a local leaderboard that can also be shown on a separate
> booth display."

That took one command and confirmed the code matched the design brief before we spent time on
polish. → `.junie/sessions/session-261225-175348-1ce6/`

---

## 3. Session 2 — the booth-readiness audit (and two real bugs)

The most valuable Junie run was an explicit **booth-readiness audit** with a fixed output format:

```bash
junie --task "Audit this project for booth readiness (60-second round loop, 3-2-1 countdown,
combo scoring, localStorage leaderboard, ?board=1 display, accessibility, copy). Create
QA_REPORT.md at the repository root with: (1) top strengths, (2) any real bugs you found with
file/line references, (3) 5 small improvements ranked by impact/effort. Keep it under 60 lines.
Do not modify any other file."
```

Junie explored the repo itself (globbed `assets/**`, searched for test files, ran `git status`,
tried `node --check game.js`), read `game.js` line by line and wrote **`QA_REPORT.md`**. It did
not just summarize — it found **two defects we had missed**, both with exact line numbers:

1. **ES5 compatibility hole** — `game.js:557` called `Array.prototype.findIndex` inside
   `endRound()`. On an ES5-only booth browser the round would save the score and then throw
   *before* the result screen was filled in or the auto-reset was scheduled.
   → *"In an ES5-only browser, `endRound()` throws after saving the entry but before filling
   result details or scheduling auto-reset."*
2. **Board query overmatch** — the board-mode check `/[?&]board=1/` also matched `?board=10`
   or `?board=1extra`, opening the booth board by accident.

It also ranked five improvements by impact/effort (keyboard play, storage-failure resilience,
auto-reset while the name field is focused, `prefers-reduced-motion`, regression coverage).

Why this workflow worked: Junie is a coding agent, not a chat window. Given a **deliverable**
(`QA_REPORT.md`), a **scope** (audit, don't refactor) and the project guidelines, it did the
tool work — file search, file reads, shell probes — and produced an artefact the team could act
on. → `.junie/sessions/session-261225-175407-w49j/` (transcript + `QA_REPORT.md`)

---

## 4. Session 3 — Junie fixes its own findings

We then handed the report back to Junie:

```bash
junie --task "Please fix the two real bugs from QA_REPORT.md in game.js: (1) replace the
Array.prototype.findIndex usage with an ES5-safe loop, (2) make the ?board=1 query check
anchored so board=10 does not match. Also add a prefers-reduced-motion block to styles.css
that disables pulsing/slide animations. Keep the changes small and update QA_REPORT.md to
mark them fixed."
```

Junie edited all three files:

- replaced `findIndex` with a plain `for` loop (1-based rank preserved);
- anchored the query check so `board=10` / `board=1extra` no longer trigger board mode;
- added a `@media (prefers-reduced-motion: reduce)` block that turns off animations and the
  toast slide;
- marked the items fixed in `QA_REPORT.md`.

Then it **verified its own change** without Node.js available: it wrote and ran a one-liner
Python assertion over the sources (`assert "findIndex" not in js`, regex checks for
`?board=1` / `?board=10`, CSS block presence) and reported *"Source-level checks passed for the
rank lookup, exact board parameter matching, and reduced-motion behavior."*

Afterwards the change was re-verified end-to-end with our headless Chromium smoke test (title →
countdown → 14 timed hits → whiff → result screen → PLAY AGAIN → `?board=1`), with zero console
errors. → `.junie/sessions/session-261225-175502-y61d/`

---

## 5. What made Junie effective here

| Practice | Why it mattered |
|---|---|
| **Project guidelines in `.junie/guidelines.md`** | Junie loaded the booth constraints (ES5, offline, copy tone, verification steps) on every run — the audit checked *our* rules, not generic style. |
| **Ask for an artefact, not a conversation** | "Create `QA_REPORT.md` with strengths / bugs with line refs / ranked improvements" produced something the team could review and act on. |
| **Small, scoped tasks** | Summarize → audit → fix were three short sessions. Each has a clean transcript (`.junie/sessions/`) and a small diff. |
| **Let the agent verify** | Junie chose its own verification path (a Python assertion) when `node` was missing, and reported what it could not check. |
| **Human-side end-to-end test** | The audit and fix were confirmed by a real browser smoke test — the agent's report was a hypothesis until the game passed it. |

## 6. Numbers

- 3 Junie CLI sessions (1 summarize, 1 audit, 1 fix) — all on **Junie Lite** (free tier).
- 2 real defects found by Junie, 2 fixed by Junie + 1 accessibility improvement (`prefers-reduced-motion`).
- 1 new artefact written by Junie: `QA_REPORT.md` (21 lines).
- 0 dependencies added, 0 network calls introduced, 0 files outside the requested scope changed.
