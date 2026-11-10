# Test results, v0.7.2 (the Strawman Theatre, LR ACADEMYv4)

**Build tested:** `dist/lantern-of-reason/index.html`
- sha256 `414efc1dd4d4b30baed5fce421e2cca3d122763bce45a2c03e80a37655e8b408`
- game source commit `db4ee84` (`src/` and `build.py` unchanged after it; later commits change only notes and `CLAUDE.md`)
- Branch `claude/lantern-v072-academy`, from v0.7.1 (`bd3d3b5`). Not merged, not deployed. The v0.7.0 playtest site, Netlify, GitHub `main` and the v0.6.6 rollback were not touched.
- No earlier LR ACADEMYv3 work existed to reconcile: the working tree was clean, and no branch or commit beyond `bd3d3b5` carried it.
- Test environment: Chromium 141 via Playwright 1.56.0 (Python), Node 22. Emulated iPhone 13, iPhone SE, iPad Mini and a 1280×800 desktop. Frozen copy (`LR_BUILD`). 2026-11-10. **No real iPhone, iPad or Safari.**

## What v0.7.2 changes

1. **The Heap wording (GPT's correction).**
   - The third answer ("there really are no heaps") is now a real position held by a few philosophers. Its cost is spelled out: words like "heap", "tall" and "bald" would never strictly fit anything. Most philosophers find that too high, but the view can be defended.
   - The ending now allows for all three answers and says which routes are common: an exact line nobody can find, a vague word with blurry edges, or no heaps at all. "Most philosophers take one of the first two routes; a few take the third."
   - The card says "almost everyone thinks heaps exist" instead of "heaps exist".
   - The collectible, the interaction and the grading (none of the three answers is marked wrong) are unchanged.
2. **The Strawman Theatre**, a stage game in the Academy between the Argument Workshop and the Deduction Hall.
   - Two actors argue on a canvas stage with curtains, a painted backdrop, footlights, a trapdoor and an audience.
   - One actor twists the other's claim, and the twist appears as an enormous prop. The player:
     - taps the words that were never said, and each tap shrinks the prop;
     - rebuilds a fair answer from pieces: the claimant's own words, then an honest objection;
     - sorts what was said into Honest disagreement (stays on stage) and Strawman (through the trapdoor).
   - The prop turns into the real thing, the claimant agrees with the fair version, and the audience bounces.
   - The four scenes:

     | Scene | Stage | Prop: the twist → the real thing | What's different |
     |---|---|---|---|
     | 1. The Bench | SHOW | furniture mountain → one bench | the game does every move itself, with captions |
     | 2. The Late Library | GUIDE | a moon over a library that never closes → a clock moved on one hour | help: twisted words light up after one miss, gaps are labelled, a picked-up piece lights its gap |
     | 3. Water in the Reading Room | PRACTICE | a wave over a tower of books → one closed bottle | the hint comes only after a second miss |
     | 4. The Ferry Trip | APPLY | a ship that sails all year → a small ferry | two honest objections (one blunt and rude) and one strawman to sort; then answer with a restatement and either objection. A personal attack ("Juno never thinks things through") is refused as an objection |
   - The player can tap, drag (a ghost piece follows the finger or mouse) or use the keyboard. There are no timers, every miss is explained, and retries are unlimited.
   - The Fair Restatement card is given once. A new skill, "Restating a view fairly", is listed at the Gate for adventure 2. Scenes resume after leaving or reloading, and the programme replays any scene without new rewards.

Unchanged: all eight missions (`content.js` and `mission*.js` are identical to v0.7.1), the campaign save format, backups, replays. The Argument Workshop, Deduction Hall, Socrates, the cards and the lantern finds are unchanged, apart from Oren's hint order, which now includes the theatre.

## Summary

| Result | Count |
|---|---|
| Passed | 79 browser runs in the main suite, including the new `theatre.py` (touch with mouse drags) and `theatre.py K` (keyboard only); random play: seeds 51–60, 10 of 10 passed (89 browser runs in all); plus `check_content.js`, `backup-unit.js` (215 checks), `academy_content.js`, `academy_content.js --mutate` (21 of 21 caught) and the two static compatibility checks |
| Failed | 0 |
| Interrupted | 0 |

## What ran

New for v0.7.2:
- **`tests/academy_content.js`, theatre checks.** Each check is held against the actual words, not authored keys:
  - every restatement piece appears in the claimant's claim;
  - every twisted phrase and every wrong piece does not;
  - every objection piece comes from an honest line and doesn't just repeat the claim;
  - strawman lines contain a twisted phrase, and honest lines contain none;
  - scenes run show, guide, practice, apply;
  - sorting and rebuilding with an objection appear in SHOW and are done with help in GUIDE before APPLY;
  - GUIDE labels every gap; SHOW has its captions.
- **Six new mutations, all caught (21 of 21 in all):**
  - a restatement piece the claimant never said;
  - an objection that is really the distortion;
  - words the claimant did say, marked as never said;
  - an honest line that repeats the strawman;
  - a final scene with no honest disagreement;
  - sorting never practised with help before the final scene.
- **`tests/theatre.py` (iPhone 13; taps and real mouse drags): 37 checks.**
  - The theatre opens from a tap on its door.
  - **SHOW:** the distortion grows into a prop; the game strikes the twisted words, rebuilds the answer and sorts the lines by itself; the furniture becomes a bench; Juno agrees.
  - Leaving between scenes resumes at the next scene.
  - **GUIDE:**
    - a fair word tapped is refused ("did say that"), the claimant reacts, and the twisted words light up;
    - a twisted piece in a gap bounces back ("I never said that!"), with the reason;
    - a fair piece in the wrong gap is refused without being called twisted;
    - picking up a piece lights its gap;
    - mouse drags fill gaps, and the moon becomes a clock;
    - an honest objection dropped in the trapdoor is refused with "does it twist…".
  - A reload resumes at scene 3.
  - **PRACTICE:** no help at first; the hint only after a second miss; gaps unlabelled.
  - **APPLY:**
    - a blunt, rude but honest objection sent to the trapdoor is refused ("not a strawman");
    - the strawman kept on stage is refused;
    - the strawman drops through the trapdoor and the ship shrinks;
    - a personal attack offered as the objection is refused;
    - either honest objection completes the answer, and the ship becomes a ferry.
  - The card is given once. The programme lists four scenes, and a replay gives no second card.
  - The album shows the card, and the stage is announced (who says what, what the props do).
  - At least 8 real drags were made with both ends on screen.
  - Campaign storage is identical before and after. No page errors.
- **`tests/theatre.py K`** (desktop, keyboard only: Enter on a piece, then Enter on a gap or bin): the same scenes and checks, without drags. 36 checks.
- **`tests/academy.py` and `academy.py K`** (68 and 69 checks), updated for the new card and skill.
  - Ten cards in the album, nine found without the theatre; "9 of 10" on the title; six skills ready to study at the Gate.
  - The test marks the theatre as played before checking the lantern hints, because Oren now points to the theatre first. A comment in the test says so.
  - These are changed expectations, because the Academy gained a building. No reasoning rule changed.

Unchanged suites on the frozen build: `check_content.js`; `backup-unit.js`; `regress.py`, `route_a.py`, `routes.py` B C D E F G O P W, `resume.py`, `touch.py`, `smoke.py`, `controls.py`, `paging.py`; `mission2.py` A B C H P T; `mission3.py`–`mission6.py` A B C T; `mission7.py` A B C D T; `mission8.py` A B C T; `campaign.py`; `persist.py` S R C M; `replay.py` R F O; `backup_browser.py`; `a11y.py` N K S; `oldsafari.py` on four viewports; `hintwalk.py` 1–8.

Random play (seeds 51–60, run separately on the same frozen build because the whole suite exceeds a 2-hour command limit): all 10 passed. 51 iPhone SE 1583 steps, 13 reloads, ended in Mission 2; 52 iPad Mini 1458, 13, Mission 5; 53 iPhone SE 1283, 13, Mission 5; 54 iPhone SE 1234, 13, Mission 5; 55 iPhone 13 810, 10, Mission 8; 56 iPhone 13 949, 13, Mission 8; 57 iPhone 13 284, 4, Mission 8; 58 iPhone SE 1179, 13, Mission 2; 59 iPhone SE 1435, 13, Mission 8; 60 iPad Mini 1287, 13, Mission 8. Random play does not enter the Academy.

**Static compatibility:** the JavaScript check has 0 errors for Safari / iOS 13+. The CSS check lists one feature v0.7.1 didn't use: `text-decoration` thickness and colour, for the line through struck-out words. Older Safari may draw a thinner line in the default colour. Struck words also change background and carry a text label ("never said"), so this is cosmetic. The stage height has a plain fallback before `clamp()` (which Safari 13.0 lacks).

**Looked at:** screenshots at iPhone 13, iPhone SE and 1280×800 desktop (Chromium) of every phase of all four scenes, including a piece mid-drag, a refused piece, the trapdoor, the curtain and the programme. Fixed after looking:
- punctuation starting a new line next to a word button;
- a long twisted phrase squeezing the other speech bubble into a thin column;
- actors too large next to the prop;
- the SHOW scene needing two presses per demonstration.

## NOT RUN

- WebKit / Safari, a real iPhone or iPad, a screen reader.
- Real finger drags on glass. Emulated touch here means taps; drags were made with the mouse, which uses the same pointer events.
- Measured frame rate on a phone. The stage redraws every frame while the theatre is open (two actors drawn directly, a prop, curtains). It was not measured with CPU throttling as v0.6.6's map was.
- Whether it is fun, and whether Jason feels he is playing with arguments rather than reading and answering. That is the decisive test, and it needs his play.

## Known limitations

- Academy progress (now including the theatre) is still not in save backups. It needs a separately designed and reviewed backup migration.
- Deduction Hall clue types "not next to" and "somewhere to the left" are still demonstrated but not practised with help (GPT: address when the Hall becomes a physical game).
- Adventure preparation remains advice only.
- The theatre has four fixed scenes. Replays are the same scenes; the order of the pieces is shuffled once per game.
- Leaving mid-scene restarts that scene. Progress is saved per finished scene.
- Reading is reduced but not gone: each scene still has a claim, a twisted line, one-line task captions and short feedback.

## For the next independent review (Vibe)

See the review prompt in the v0.7.2 hand-off. In short: play `claude/lantern-v072-academy` at the commit given, build with `python3 build.py`, open the Strawman Theatre (the red-roofed building between the Workshop and the Hall), and judge:
1. whether it feels like playing with arguments rather than reading and answering;
2. whether each scene's twist is a true strawman and each honest objection is truly honest;
3. whether wrong moves are explained well;
4. whether touch, drag and keyboard all work;
5. whether the Heap correction is fair to all three views.

## Independent review (Vibe, 2026-11-10)

Vibe (Mistral AI) reviewed `f995083`.
- **What it reran:** the build (same sha256), `academy_content.js` and `--mutate` (21 of 21), `theatre.py` (37), `theatre.py K` (36) and `academy.py` (68). It also probed layout and frame rate and rechecked the sorites sources.
- **Verdict:** no must-fix. Ready for a separate playtest. Vibe judged the theatre "substantially more playful" than the menu workshops, with the caveat that the pieces are still text.

**Should-fix 1, small screens: confirmed, and wider than reported.** Measured on the frozen build (Chromium, emulated):

| Device (viewport) | Phase | Panel height | Where the stage, gaps and pieces are |
|---|---|---|---|
| iPhone SE (320×568) | twisted-word | 642 | the buttons sit just below the screen |
| iPhone SE (320×568) | rebuild | 1036 | stage 91–284, gaps 365–506, pieces 516–782 |
| iPhone 13 (390×664) | rebuild | 1001 | gaps 545–686, pieces 696–910 |

- Vibe found the iPhone 13 fits; that holds for the twisted-word step but not the rebuild step.
- So on both phones the player scrolls during the rebuild, and can't watch the prop change while placing pieces.
- Gaps and pieces can still be scrolled into view together, and every test passes. It is a play-feel problem, not a broken step.
- **Not fixed:** it changes the build, so it would be v0.7.3 and needs GPT's or Jason's go-ahead.
- **Proposed fix:**
  - a shorter stage while the gaps or bins are showing, and on short screens;
  - a compact tray;
  - the action buttons fixed at the bottom of the panel;
  - `theatre.py` run at iPhone SE and iPhone 13, with a check that the stage, the gaps and at least the first row of pieces are on screen together.

**Should-fix 2, frame rate: agreed, low priority.**
- The stage redraws every frame even when nothing moves.
- Proposed: draw only while something is animating.
- Real-phone frame rate is still not measured.

**Ideas, not done (each needs a go-ahead):**
- a subtle strawman scene that answers a weaker part of a claim;
- more scenes;
- tying the Fair Restatement card into a campaign debate (protected campaign content, so Jason's decision).

**Correction to the review text:** Vibe quotes the Heap answer as "'cheap,' 'tall' or 'bald'". The game says "heap" (`src/academy.js:130`). That is a typo in the review, not in the game.
