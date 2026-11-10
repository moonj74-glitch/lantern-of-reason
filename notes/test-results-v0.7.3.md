# Test results, v0.7.3 (the Strawman Theatre fits a phone while you play, LR ACADEMYv7)

**Build tested:** `dist/lantern-of-reason/index.html`
- sha256 `8e0cbffcc1d433e52c0c8b0d1a3db7145cca7c3d844dc1187aae2ce9dd6ec649`
- game source commit `32fdb9a` (`src/` and `build.py` unchanged after it; later commits change only notes and `CLAUDE.md`)
- Branch `claude/lantern-v073-academy`, from `claude/lantern-v072-academy` at `fc72148` (verified on 2026-11-10: local and remote both at `fc72148`, clean tree, no newer work, the v0.7.2 build rebuilt to `414efc1d…` exactly).
- Not merged, not deployed. `main`, Netlify, the v0.7.0 playtest site and the v0.6.6 rollback were not touched.
- Test environment: Chromium 141 via Playwright 1.56.0 (Python), Node 22. Emulated iPhone SE (320×568), iPhone 13 (390×664), iPad Mini and a 1280×800 desktop. Frozen copy (`LR_BUILD`). 2026-11-10. **No real iPhone, iPad or Safari.**

## What changed (layout only)

Authorized by Jason (LR ACADEMYv7) after Vibe's v0.7.2 review found the theatre's rebuild step overflowed both phones (panel about 1,036 px tall on a 568 px iPhone SE, and 1,001 px on a 664 px iPhone 13).

While the player is spotting words, rebuilding the answer or sorting lines:
- **The panel no longer scrolls.** It is a full-height column, and only the piece area scrolls.
- **Shorter stage and header.** The stage is 19% of the screen height, between 104 and 180 px: 108 px on the iPhone SE, 126 on the iPhone 13, 152 on the desktop. The header shrinks to one line. Both return to full size for the opening lines and the curtain.
- **One bubble while rebuilding and sorting.** Only the claimant's speech bubble shows, at full width. The twisted line is already struck out by then, and it reappears as a sorting card.
- **Feedback under the stage.** It takes the instruction line's place just below the stage, never over the actors or the prop. Tap it to bring the instruction back. The instruction now also says how to move pieces ("Drag or tap a piece, then a gap").
- **Gaps and bins stay pinned** above the pieces while the piece area scrolls. After each successful placement the remaining pieces come back up under them.
- **Filled gaps** sit inline, like highlighted text. They are finished and no longer tap targets. Empty gaps keep their full touch size.
- **Bins.** The honest-disagreement bin shows a count ("Kept on stage: 2"); the full lines stay in the page, where screen readers can still find them. The bins sit side by side.
- **Buttons.** The lone "Leave" row is hidden while working; the × in the corner leaves the theatre and is labelled so. Next and Show me stay pinned at the bottom whenever they appear. The full button row returns at the end of each scene.

Text sizes and touch targets were not reduced. No lesson text, scene, philosophical content, reward, save format, other Academy area or mission changed: `content.js`, `mission*.js`, `academy.js` and `build.py` are identical to v0.7.2. Changed files: `src/engine.js` (theatre layout code only), `src/style.css`, the version footer in `src/index.html`, and the new test.

## Measured layout (tests/theatre_layout.py, frozen build)

All positions are CSS pixels from the top of the screen. Each device was played through all four scenes with real touch taps (desktop: mouse clicks), and the panel never scrolled. 27 interactive moments were measured per device, including moments just after a wrong move. 0 problems at all three sizes.

| Device | Moment | Stage | Bottom of the first row of pieces | Pieces fully on screen |
|---|---|---|---|---|
| iPhone SE 320×568 | rebuild, scene 2 (with help) | 149–257 (108) | 524 | 2 of 6 |
| | after a wrong piece | 149–257 | 491 | 3 of 6 |
| | rebuild, scene 3 | 149–257 | 524 | 1 of 6 (the first row is one long piece) |
| | rebuild, scene 4 | 128–236 | 463 | 2 of 7 |
| | sort, scene 4 | 128–236 | 445 | 3 of 3 |
| iPhone 13 390×664 | rebuild, scene 2 | 149–275 (126) | 520 | 5 of 6 |
| | rebuild, scene 3 | 149–275 | 480 | 6 of 6 |
| | sort, scene 4 | 128–254 | 463 | 3 of 3 |
| Desktop 1280×800 | rebuild, every scene | 128–280 (152) | 402–434 | all |

At every one of those moments:
- the stage is fully on screen, at least 100 px tall, with its middle uncovered;
- every open gap, bin or tappable word is fully on screen and uncovered;
- the first row of pieces is fully on screen and uncovered;
- the visible buttons are on screen;
- the bubbles don't overlap the stage, and nothing scrolls sideways;
- pieces, gaps, bins and buttons are at least 40 px tall, words at least 36 px;
- text is at least 14 px.

Before v0.7.3 (the v0.7.2 build, same test): FAIL at both phone sizes. The buttons were off screen at every measured moment, and the play-through got stuck because pieces and words were out of reach without scrolling the panel.

## Summary

| Result | Count |
|---|---|
| Passed | 80 browser runs in the main suite (including the new `theatre_layout.py`, plus `theatre.py`, `theatre.py K`, `academy.py`, `academy.py K`); random play: 10 of 10 seeds; plus `check_content.js`, `backup-unit.js` (215 checks), `academy_content.js`, `academy_content.js --mutate` (21 of 21) and the two static compatibility checks |
| Failed | 0 |
| Interrupted | 0 |

## What ran

- **`tests/theatre_layout.py` (new): 33 checks over three sizes.**
  - It plays every scene to the end with taps only and the theatre card is given.
  - It measures 27 moments per size, covering the twisted-word, rebuild and sort steps, and checks after a wrong word, a wrong piece and a wrong drop.
  - Every tap was on screen without scrolling the panel. Pieces lower in the tray were scrolled into view inside the piece area only.
  - Leave returns to exploring the Academy.
  - It fails on the v0.7.2 build at iPhone SE and iPhone 13.
- **`tests/theatre.py`** (taps plus real mouse drags, iPhone 13; 37 checks) and **`theatre.py K`** (keyboard only; 36 checks), both unchanged and passing. They cover:
  - all four scenes, with wrong moves first and retries;
  - the card given once, and replay giving no second card;
  - leaving and resuming, and reload;
  - campaign storage identical before and after.
- **`tests/academy.py`** (68) and **`academy.py K`** (69), unchanged and passing.
- **Unchanged suites on the frozen build, all passing:**
  - Node: `check_content.js`, `backup-unit.js`, `academy_content.js` (and `--mutate`);
  - Mission 1: `regress.py`, `route_a.py`, `routes.py` B C D E F G O P W, `resume.py`, `touch.py`, `smoke.py`, `controls.py`, `paging.py`;
  - missions: `mission2.py` A B C H P T; `mission3.py`–`mission6.py` A B C T; `mission7.py` A B C D T; `mission8.py` A B C T; `campaign.py` (all eight hand-offs);
  - saves, replays and backups: `persist.py` S R C M; `replay.py` R F O; `backup_browser.py`;
  - accessibility and devices: `a11y.py` N K S; `oldsafari.py` on four viewports; `hintwalk.py` 1–8.
- **Random play** (seeds 51–60, run separately on the same frozen build): all 10 passed, with random reloads and no errors.
  - 51: iPhone SE, 1,538 steps, 13 reloads, reached Mission 3
  - 52: iPad Mini, 921 steps, 13 reloads, Mission 3
  - 53: iPhone SE, 467 steps, 4 reloads, Mission 4
  - 54: iPhone SE, 1,220 steps, 13 reloads, Mission 5
  - 55: iPhone 13, 1,353 steps, 13 reloads, Mission 8
  - 56: iPhone 13, 953 steps, 13 reloads, Mission 8 (one click race, handled)
  - 57: iPhone 13, 280 steps, 4 reloads, Mission 8
  - 58: iPhone SE, 522 steps, 7 reloads, Mission 3
  - 59: iPhone SE, 1,074 steps, 13 reloads, Mission 8
  - 60: iPad Mini, 1,571 steps, 13 reloads, Mission 8
- **Static compatibility:**
  - The JavaScript check has 0 errors for Safari / iOS 13+.
  - One CSS feature v0.7.2 didn't use: `box-decoration-break`, on filled gaps; the `-webkit-` form is included. Without it, a filled gap that wraps onto two lines shows its border open at the line break. Cosmetic.
  - The `position: sticky` used for the pinned gaps and bins carries its `-webkit-` form, which older iOS needs.

## Screenshots inspected

Chromium, at iPhone SE, iPhone 13 and 1280×800 desktop, for scene 2 (GUIDE): the opening line, the twisted-word step and the same after a wrong tap, the rebuild step and the same after a wrong piece, with the last piece picked up, the fair answer built, sorting, sorting after a wrong drop, and the curtain.

Changes made after looking:
- **Feedback moved off the stage.** The first version put it as a caption over the bottom of the stage. The measurements passed, but on the small stage a three-line message covered the actors and the prop, so it moved to under the stage. The test now also checks the middle of the stage is uncovered.
- **The honest bin shows a count.** Full kept lines made the pinned bins grow until they covered the cards.
- **Filled gaps went inline.** As gaps filled with long phrases, the sentence grew and squeezed the piece band below a single piece's height.

## Limitations and tradeoffs (stated, not hidden)

- **On the iPhone SE only the first row of pieces is visible at once,** sometimes a single long piece (scene 3). The rest are reached by scrolling the piece area, while the stage, the gaps and the instruction stay where they are. Showing more would need smaller pieces or text, which the authorization rules out. On the iPhone 13 five or six of six pieces are visible.
- **The stage is smaller while working** (108 px on the SE): actors about 40 px tall, the prop correspondingly smaller. Both return to full size for the opening and the curtain.
- **While working, the theatre is left with the × in the corner** rather than a "Leave" button; the full button row returns at the end of each scene.
- Not tested: a real iPhone or Safari, real finger drags on glass (touch taps were emulated real touch events; drags were mouse), phone frame rate, a screen reader.
- The separately proposed frame-rate optimization was not done, as instructed.
- Academy progress is still not in save backups (known limitation, unchanged).

## Ready for

GPT's review and Jason's physical iPhone playtest of the theatre (the decisive check: does it feel like playing with arguments on his phone?).
