# Test results, v0.7.0 (Lantern Academy, first playable milestone)

**Build tested:** `dist/lantern-of-reason/index.html`
- sha256 `60ee586383cea73559e4240b930bd5b062ba368b7193ce8224a3f2592566d7da`
- game source commit `77c8884` (`src/` and `build.py` unchanged after it; later commits change only notes, `CLAUDE.md` and two test expectations)
- Branch `claude/lantern-v070-academy`, from v0.6.6 (`7bab98b`, branch `claude/lantern-v066-polish`, kept as the rollback).
- Test environment: Chromium 141 via Playwright 1.56.0 (Python), Node 22. Viewports: iPhone 13, iPhone SE, iPad Mini and a 1280×800 desktop, all emulated. Run on a frozen copy (`LR_BUILD`). Finished 2026-11-09. **No real iPhone, iPad or Safari.**

## What v0.7.0 adds (LR ACADEMYv1)

- **Lantern Academy**, an explorable square offered first on the title. The campaign is grouped below it as "Story Campaign" (Continue, Replay, New game: unchanged).
- **Socrates' Square:** an imagined conversation, labelled as imagined in its first line. Socrates tests Dion's "courage is never retreating" with one case. A plaque gives the documented facts only.
- **The Argument Workshop** (Mira), four benches: premises and conclusions, counterexamples, strawmen, valid isn't true. **The Deduction Hall** (Imani): a five-seat puzzle shown clue by clue, then a guided step, a practice step and a new puzzle on your own.
- **Every bench** goes SHOW → GUIDE → PRACTICE → APPLY. Wrong answers get feedback and another try. Answers are computed by evaluators, not looked up.
- **Album** of seven cards (one hidden, found by lantern light), each saying how to use it. Skills shown with their four stages. **Map** for one-tap travel.
- **The Adventure Gate:** the Lantern of the Eight Adventures (one piece per finished campaign mission, read from the campaign save) and what each adventure draws on. Advice only: nothing is locked. The Gate continues or begins the campaign.
- **Separate save:** `lantern.academy.v1`. The Academy never writes the campaign save, its backup, the replay or the mission snapshots.
- No mission text, puzzle, answer, evidence tier or campaign save format changed (`src/content.js` and `src/mission*.js` are identical to v0.6.6).

## Summary

| Result | Count |
|---|---|
| Passed | 83 browser runs (including the two new Academy runs), plus `check_content.js`, `backup-unit.js` (215 checks), `academy_content.js`, `academy_content.js --mutate` (9 of 9 mistakes caught) and the two static compatibility checks |
| Failed | 0 after one test-expectation change (below) |
| Interrupted | 1 (seed 60, by the suite runner's time limit), then rerun: see below |

## Notes on this run

- **One expectation changed, on purpose.** `mission8.py T` failed its check "title screen: the whole campaign": it expected the subtitle "A campaign in eight missions". v0.7.0 changes it to "An Academy to explore, and a campaign in eight missions", because the title now offers the Academy. The same expectation was updated in `campaign.py` before it ran. `mission8.py T` then passed on the same frozen build. No reasoning rule changed.
- **Seed 60 was interrupted** when the whole suite reached the session's 2-hour limit for one background command. It was rerun alone on the same frozen build and passed (iPad Mini, 843 steps, 10 reloads, ended in Mission 6).
- **Static compatibility:** the JavaScript check has 0 errors for Safari / iOS 13+. The CSS check lists one feature v0.6.6 didn't use: `::marker`, which colours the used clue numbers gold in the Deduction Hall. Older Safari may show them in the default colour. Cosmetic only.

## What ran

New for v0.7.0:
- `tests/academy.py` (iPhone 13, touch): 55 checks. The title order; entering with a name and the intro; Oren's welcome and his first hint (Socrates); the HUD; the Academy's own save slot; Socrates' scene and its label; the plaque; the Workshop opened by a tap on its door; leaving a bench part-way and resuming at the same step; every graded step of every bench with a wrong answer first (refused with feedback) and then the right one; the stage order on every bench; every card; the hidden card only by lantern light; the album (7 cards with their uses, 20 stage marks); the map; a reload (the title offers to return, with the card count; position and progress kept); the Gate (8 pieces, 8 adventures, all open); starting the campaign from the Gate; a finished campaign mission lighting one piece; Settings' note on backups; Continue still resuming the campaign. **Campaign storage (save, backup copy, replay, starts, recovery) compared byte for byte before and after Academy play: unchanged.**
- `tests/academy.py K` (desktop, keyboard only for the workshops): the same, plus arrow keys moving between grid cells on all three grid steps. 56 checks.
- `tests/academy_content.js`: every dialogue link and speaker; the Socrates label; one rewarded answer at Socrates' key moment; every entity's action; card and skill references; SHOW first and APPLY last on every bench; exactly one conclusion per tagging step; exactly one counterexample per question (by the claim's own test) and feedback that matches it; strawman steps with exactly one fair reply; validity feedback that says Valid or Invalid exactly when `LOGIC.valid` agrees; exactly one situation showing invalidity; every seating puzzle with exactly one solution and, in the player's puzzles, every clue needed; the demonstration's narration matching the exact grid after each clue; guided steps that ask for something new.
- `tests/academy_content.js --mutate`: nine deliberate mistakes, each caught.

Unchanged suites, all on the frozen build: `check_content.js`; `backup-unit.js` (now also loads `academy.js`, and checks the bundle equals the source); `regress.py`, `route_a.py`, `routes.py` B C D E F G O P W, `resume.py`, `touch.py`, `smoke.py`, `controls.py`, `paging.py`; `mission2.py` A B C H P T; `mission3.py`–`mission6.py` A B C T; `mission7.py` A B C D T; `mission8.py` A B C T; `campaign.py` (all eight hand-offs); `persist.py` S R C M; `replay.py` R F O (O against the frozen v0.5.0 build); `backup_browser.py`; `a11y.py` N K S; `oldsafari.py` on iPhone SE, iPhone 13, iPad Mini, desktop; `hintwalk.py` 1–8 on four viewports; `monkey.py` seeds 51–60.

Random play (seed, device, steps, reloads, where it ended): 51 iPhone SE 1735 steps 13 reloads, Mission 3; 52 iPad Mini 923, 13, Mission 3; 53 iPhone SE 1295, 12, Mission 5; 54 iPhone SE 1538, 13, Mission 7; 55 iPhone 13 1178, 13, Mission 8; 56 iPhone 13 957, 13, Mission 8; 57 iPhone 13 283, 4, Mission 8; 58 iPhone SE 1588, 13, Mission 4; 59 iPhone SE 1427, 13, Mission 8; 60 iPad Mini 843, 10, Mission 6 (the rerun). Random play does not enter the Academy.

## Found and fixed during this milestone (before the frozen build)

- The Academy's evaluator object was first called `AC`, which the engine already uses for the audio context; inside the engine the name meant the audio context, so grading threw. Renamed `ACL`. Found by `tests/academy.py`.
- The host's portrait sat under the close button; the Gate's buttons were below a long list; the Academy's signposts all read "ACADEMY"; the Gate sat at the map's bottom edge under the on-screen controls; album cards were cramped two to a row on a phone. All fixed after screenshots were reviewed (Chromium, iPhone 13 size).

## NOT RUN

- WebKit / Safari, real iPhone or iPad, a screen reader. The grid's labels and the announcements were checked in the page, not with VoiceOver.
- Measured play time and whether the Academy is fun: that needs Jason's (and a young player's) real play.
- Academy progress in save backups: not built (documented limitation, said in Settings).
- GPT's review of v0.7.0 has not happened yet.

## Known limitations

- Only part of the Academy exists: Socrates' Square, the Argument Workshop, the Deduction Hall, the album, the map and the Gate. The Symbolic Logic Forge, the Evidence Laboratory and the Paradox Garden are signposts ("opening later").
- Adventure "prerequisites" are advice only; several adventures name skills whose areas aren't built (shown as "later").
- One thinker so far (Socrates). Nyāya, the Later Mohists and Ibn Sīnā are named on the plaque as coming later; nothing is taught about them yet.
- The Deduction Hall's demonstration puzzle has one redundant clue ("Ana sits at one end"): it narrows the grid on the way, but the other four clues alone settle it. Harmless in a demonstration; the player's own puzzles need every clue.
- The Socrates facts on the plaque were checked through search summaries (Britannica, Encyclopedia.com, Project Gutenberg's *Laches*), not the pages themselves.

## Independent review (Vibe, 2026-11-09)

Vibe (Mistral AI) reviewed the Academy at `a4ab4c7`. It rebuilt the game (same sha256), reran `academy_content.js` (with `--mutate`) and `academy.py` (A and K), and rechecked every puzzle answer and the plaque's facts on its own.
- **Must-fix:** none.
- **Should-fix, done:** the Liar card's Eubulides attribution had no row in `notes/sources.md`. Added (`2e7ed68`); the card's wording was already hedged and correct, so the game is unchanged.
- **Ideas, not done (they change game text, so they need a new version and a go-ahead):** show a "remark" sentence (role "neither") in the first bench's demonstration before the last step tests it; more lantern-light hidden finds; a repeatable question with Socrates; make the Gate's skill advice more visible.
- Fun is still unmeasured: it needs Jason's real play.
