# Test results, v0.8.0 (the Bridge of Always, and hands-on openings)

**Build tested:** `dist/lantern-of-reason/index.html`
- sha256 `b131c6439683d3e9a77f012927ce9bdb926d6a0398911d72c2af2bd66f5275c9`
- Branch `claude/lantern-v080-bridge`, from `claude/lantern-v074-academy-backups` at `3243ad4` (checked on 2026-11-13: local and remote both at `3243ad4`, clean tree, no newer branch).
- Not merged, not deployed. `main`, the earlier branches, the v0.7.3 phone preview, the v0.7.0 playtest site, Netlify and the v0.6.6 rollback were not touched.
- Environment: Chromium 141 via Playwright 1.56.0 (Python), Node 22, frozen copy of the build (`LR_BUILD`), 2026-11-13. Emulated iPhone SE (320×568), iPhone 13 (390×664), iPad Mini and a 1280×800 desktop. **No real iPhone, iPad or Safari.**

## Why

Jason, 2026-11-13: the game "was supposed to teach basic logic, argumentation, philosophy and symbolic logic but it needs work so fix it." He approved a plan (recorded at the top of `CLAUDE.md`) and its first step: the player's hands on something in the first 30 seconds, and the first worksheet bench rebuilt as a toy.

Before v0.8.0, measured on v0.7.4:
- Socrates spoke 7 lines (127 words) before the player's first choice.
- The theatre's first scene was 6 taps of watching.
- The counterexample bench was a worksheet in a pop-up panel: read a claim, pick one of three options.

## What changed

- **The Bridge of Always** replaces the counterexample worksheet. Hob, a bridge-keeper by the pond, builds a bridge on a claim about every case.
  - The gate lets through only what the claim is about.
  - The player picks a traveller and says what it will do: turned back at the gate, crosses safely, or breaks the bridge. Then the traveller walks and the player sees it.
  - A wrong guess is played out and explained, never refused.
  - After the fall, the player picks the claim to rebuild on, and the same travellers test it. The same claim falls again. The opposite claim goes too far and falls to a case that fitted the old one. The honest claim ("At least one …") stands, with the counterexample as the pier holding it up.
  - Four bridges: birds (one move shown, then your turn), numbers (with help), shapes (help after a miss), the docks (a "nobody" claim, on your own). They use the claims the old bench used.
  - Every outcome is computed (`ACL.fate`, `ACL.breaker`, `ACL.stands`).
- **It is the same bench underneath:** id `counterexample`, four steps, the same skill and card. Saved progress and backups mean what they meant. The Workshop still lists it and opens it.
- **Socrates asks by his second line.** Line 1 labels the scene as imagined and gives Dion's claim. Line 2 is his question, with three cases. The two that can't trouble the claim are explained and asked again.
- **The theatre's first scene:** the game shows one move of each kind (strike one phrase, place one piece, sort one line), then the player finishes, with the gaps labelled.
- **Oren's hints** go Socrates, Hob's bridge, the Workshop, and on as before. The Academy map lists Hob's bridge.
- **A small fix:** the bench header no longer runs under the close button.
- Version 0.8.0. One test-only hook: `window.__LR.bridge()`.

**Unchanged:** `content.js`, `mission2-8.js` and `build.py` (the eight adventures); the storage keys and save formats; the other benches, the Deduction Hall, the cards and the lantern finds.

## Summary

| Result | Count |
|---|---|
| Passed | 80 browser runs in the suite; `check_content.js`; `backup-unit.js` (350 checks); `academy_content.js`; `academy_content.js --mutate` (28 of 28); the two static compatibility checks |
| Failed once, then passed | 1 browser run: `theatre.py` (touch). See below |
| Interrupted | 0 |

**`theatre.py` (touch):** in the suite it stalled once in scene 4, at a mouse drag, while four browsers were running at once. Scene 4 and the drag code are unchanged from v0.7.3. Rerun alone on the same frozen build, it passed 3 times out of 3 (42 checks each). I read it as a timing flake under load, not a defect, but a real finger drag on glass is still untested.

## What ran

- **`tests/bridge.py` (new)** at iPhone 13 (47 checks) and iPhone SE (47) with touch taps, desktop with the mouse (46) and desktop by keyboard only (46). Each run plays all four bridges, wrong guesses first:
  - Hob's demonstration runs with the travellers locked, then hands over.
  - A wrong guess is played out and explained; a right one is confirmed.
  - The counterexample brings the bridge down.
  - Rebuilding on the same claim and on the opposite both fall; the honest claim stands on its counterexample.
  - Help fades: the two questions are always offered on bridges 1 and 2, after one miss on bridge 3, and not after one miss on bridge 4.
  - Leaving part-way and coming back restarts that bridge; a reload keeps the place.
  - The card is given once; replaying gives no second card.
  - Finishing from Hob returns to the Academy; the Workshop entry opens the bridge.
  - The campaign's storage never changes; a backup made afterwards passes the backup check.
  - Outcomes are announced in words. No page errors.
- **Layout, measured in the same runs** (8 moments per size, 0 problems): the stage, every traveller button, the three choices, the open claims, the explanation, the lesson and Next are fully on screen and uncovered, and the panel never scrolls.

  | Device | Stage height | When space is tight |
  |---|---|---|
  | iPhone SE 320×568 | 164–165 px | 113–114 px; the three choices take the travellers' place, with a button back |
  | iPhone 13 390×664 | 193 px | 133 px |
  | Desktop 1280×800 | 232 px | not needed |

  Buttons are at least 40 px tall. Text on the choices is at least 14 px.
- **`tests/academy.py`** (68 checks) and **`academy.py K`** (69):
  - Socrates asks by his second line; two wrong first answers are explained and asked again.
  - Oren then points to Hob.
  - The Workshop's counterexample entry opens the bridge, and all four bridges are brought down and honestly rebuilt.
  - Everything else as before.
- **`tests/theatre.py K`** (41 checks), **`theatre.py`** (42, see above) and **`theatre_layout.py`** at iPhone SE, iPhone 13 and desktop (36 checks): scene 1 shows one move of each kind, then the player finishes it.
- **`tests/academy_content.js`:** every bridge's authored words against the evaluators.
  - Exactly one traveller brings each bridge down; at least one fits and one is outside.
  - Each traveller's feedback says what its computed fate is.
  - Only the honest claim may stand. The same claim falls to the counterexample; the opposite falls to a case that fitted.
  - The demonstrated traveller is one that fits, so the demonstration never gives the counterexample away.
  - Socrates must ask by his second line, and a wrong first answer must come back to the question.
  - `--mutate`: 28 deliberate mistakes, all caught (8 of them new for the bridge and Socrates).
- **Unchanged suites on the frozen build, all passing:**
  - Node: `check_content.js`, `backup-unit.js`;
  - Mission 1: `regress.py`, `route_a.py`, `routes.py` B C D E F G O P W, `resume.py`, `touch.py`, `smoke.py`, `controls.py`, `paging.py`;
  - missions: `mission2.py` A B C H P T; `mission3.py`–`mission6.py` A B C T; `mission7.py` A B C D T; `mission8.py` A B C T; `campaign.py` (all eight hand-offs);
  - saves, replays and backups: `persist.py` S R C M; `replay.py` R F O; `backup_browser.py`; `academy_backup.py`;
  - accessibility and devices: `a11y.py` N K S; `oldsafari.py` on four viewports; `hintwalk.py` 1–8.
- **Static compatibility (Safari / iOS 13+):** 0 JavaScript errors. The CSS check flags the same 13 features as v0.7.3 and nothing new; the new `clamp()` and `max()` sizes each have a fixed-size line before them, and the new flex gaps have margin fallbacks.

## Changed test assertions (the rules changed, so the tests did)

- `academy.py`: the Socrates plan answers his new first question; the counterexample bench is played as the bridge; the Gate accepts "bridge" as a place a skill is learned.
- `theatre.py`, `theatre_layout.py`: scene 1 used to be watched to the end; now the game shows one move of each kind and the test finishes the scene.
- `academy_content.js`: "SHOW comes first" also accepts a bridge with a demonstration. One mutation was replaced (the old worksheet's) and eight were added.

## Screenshots inspected (Chromium)

- iPhone 13 and iPhone SE, bridge 1 at every step: open, Hob's demonstration, your turn, a traveller picked, a wrong guess, the collapse, rebuilding, a fallen claim, the honest bridge standing.
- iPhone 13: the numbers, shapes and docks bridges; Socrates' first question; Hob and his bridge in the Academy; the finishing card.

Changes made after looking:
- The header was cut off; it is shorter now.
- The left-most traveller clipped the edge of the stage.
- On iPhone SE the choices pushed the travellers out of view; now they take the travellers' place, with a button back.
- A long explanation pushed the travellers off screen on iPhone SE; the stage now gives up height when space is tight.
- The lesson was hidden below the fold at the end; the end screen now shows only the reason and the lesson.
- Fallen claims move below the ones still open.

## Not tested / limitations

- **No real iPhone or Safari.** Touch taps were real touch events in an emulated phone. Sound was not heard.
- **Whether it is fun** is Jason's to judge. No test measures it.
- The bridge is played by tapping buttons under the stage. The travellers on the stage itself can't be tapped or dragged.
- Random play (seeds 51–60) was not run for this version. It plays the campaign, whose files are unchanged, and the scripted campaign suite above passed.
- The private v0.7.3 phone preview still has the old first theatre scene; v0.8.0 is not on any preview site.
- The old worksheet steps can no longer be reached. A player who had finished the old bench keeps it finished, and Hob lets them play the bridges anyway.
- Screen readers were not run; announcements were checked as text.

## Ready for

Jason's play of v0.8.0 (Socrates' first question, Hob's bridge, the theatre's new first scene), and the Master's or GPT's review.
