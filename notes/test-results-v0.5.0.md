# Test results, v0.5.0

Build tested: `dist/lantern-of-reason/index.html`, sha256 `ca7af8186093a74d2df855ad1bb8d0652d1d25e23c16189d731994bced7c4455`, source commit `7d68a63`. Every run below used a frozen copy of that file (`LR_BUILD`), so no rebuild could change what was tested. Chromium (Playwright 1.56.0) only. Devices are Playwright's emulations, not real hardware.

## Release suite (2026-10-18)

| Test | What it covers | Result |
|---|---|---|
| `node tests/check_content.js` | 713 dialogue nodes linked; every clue classed exactly once at every hearing moment (Missions 1–8); Sabine's ledger and the Mission 5 granary arithmetic; every authored answer on all 15 doors, locks and boards matches the exact evaluators | pass |
| `tests/campaign.py` | One new game played from Mission 1 to the end of Mission 8 through the real "Go on to Mission N" hand-offs, with a reload between missions; final ending, record of all eight endings, reload of the finished campaign, title screen | pass |
| `tests/mission3.py` … `mission8.py` A, B, C, T (Mission 7 also D) | For each mission: a thorough route, a weak route, a mixed route (partial evidence, a tempting wrong conclusion), and the real hand-off from the previous mission's end screen with reloads and a mid-hearing resume | 25 of 25 pass |
| `tests/mission2.py` A, B, C, T, H | Mission 2 routes, including the end screen now offering Mission 3 | 5 of 5 pass |
| Mission 1 (`regress`, `route_a`, `routes` B C D E F G O P W, `resume`, `touch`, `smoke`) | Mission 1 routes, controls, saves, corrupt-save recovery, desktop, real touch events, 624 ending-summary combinations | 15 of 15 pass |
| `tests/a11y.py` N | iPhone SE (320px) at the largest text size with reduced motion: boards from Missions 3–7 fit without sideways scrolling, choice text ≥ 16px, toggles show a tick (not colour alone), animations off | pass |
| `tests/a11y.py` K | Keyboard only (desktop): talk, read, solve a single-answer and a choose-all puzzle with Tab / Space / Enter, journal opens with J and closes with Escape | pass |

## Randomized playtester (`tests/monkey.py SEED STEPS START`)

| Seed | Start | Device | Steps | Result |
|---|---|---|---|---|
| 51 | 1 | iPhone SE | 1543 | pass (played Missions 1–2) |
| 52 | 3 | iPad Mini | 1535 | pass (played 3–5) |
| 53 | 4 | iPhone SE | 1698 | pass (restarted a new game from the title; played 1–3) |
| 54 | 5 | iPhone SE | 1395 | pass (restarted; played 1–2) |
| 55 | 6 | iPhone 13 | 1340 | pass (restarted; played 1–3) |
| 56 | 7 | iPhone 13 | 2500 | **fail: no ending reached within 2,500 steps** (restarted a new game, finished Mission 1, ran out of steps in Mission 2). No page errors, no missing nodes, no stuck dialogue, no out-of-range values. See below. |
| 57 | 8 | iPhone 13 | 606 | pass (Mission 8) |
| 58 | 6 | iPhone SE | 1061 | pass (Mission 6), after the tester fix below |
| 59 | 7 | iPhone SE | 1196 | pass (Missions 7–8), after the tester fix below |
| 60 | 6 | iPad Mini | 809 | pass (Mission 6), after the tester fix below |
| 56 (retrace) | 7 | iPhone 13 | 1023 | pass (restarted a new game; Mission 1 ending) |

**Tester fix (test change, not a game change):** with a start mission above 1, the tester used to start a new game 5% of the time on the title screen, which threw away the jump (seeds 53–56). It now always continues the save in that mode. Seeds 58–60 ran after the fix, on the same frozen build.

**Seed 56:** not reproduced. Three reruns on the same frozen build:
- The first (fixed tester, 6,000 steps) was cut off by a test-driver crash (EPIPE). Incomplete.
- The second, run twice (fixed tester, and the original tester retracing the failing path), was cut off both times by container restarts. Incomplete. The retrace’s progress lines show the original path restarting a new game around step 600, finishing Mission 1, and moving steadily through Mission 2 to step 1,500 (dialogue, position and story flags all changing).
- The third retrace of the original path passed: it took a slightly different path (the runs vary with timing) and reached Mission 1's ending at step 1,023.

The most likely cause of the original failure is the tester, not the game. Mission 2's hearing opens only after both bids on the court board have been read. The game's hint system sends players there second, but the tester picks targets at random, and after its restart it had about 1,400 steps left in Mission 2. Not proven: a rare stall in Mission 2 can't be ruled out from these runs, though no page errors, missing nodes, stuck dialogue or out-of-range values were recorded in any of them.

## Not performed

- No real iPhone, iPad or Android device; no Safari or WebKit (not available in the cloud test environment). Safari-specific risks were reviewed by hand only (input zoom under 16px, audio after sleep, saving when the tab is hidden).
- No screen-reader test (VoiceOver, TalkBack). Toggles report `aria-pressed`, but no assistive technology was run.
- No timing of real play. Tests run with instant text; real play time per mission is unmeasured.
- No independent review of v0.4.0 or v0.5.0 yet. A Claude agent self-check of Missions 3–8 found 29 issues; 28 were fixed before this suite ran (listed in the review pack). That self-check is not independent verification.
