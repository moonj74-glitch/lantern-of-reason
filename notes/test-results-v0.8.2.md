# Test results, v0.8.2 (the Cistern)

**Build tested:** `dist/lantern-of-reason/index.html`
- sha256 `2660873940461941a9506f4a3eb04e5b17ebd70dcf78bb03f13bf027c9837ad6`
- Branch `claude/lantern-v082-cistern`, from `claude/lantern-v081-arch` at `08f61fd`. Game source commit `4381ad4`; later commits change only notes, `CLAUDE.md` and the handoff.
- Not merged, not pushed, not deployed, not packaged. `main`, the earlier branches, the preview sites, Netlify and the v0.6.6 rollback were not touched.
- Environment, 2026-11-21: **Jason's Windows 11 computer** (the first run there). Chromium headless shell 1255 through Playwright 1.65.2 (Python 3.15), Node 22+. Frozen copy of the build (`LR_BUILD`). Emulated iPhone SE, iPhone 13 and iPad Mini, plus a desktop window. **No real iPhone, iPad or Safari.** Other game sessions were running tests on the same machine (CPU often at 85–100%).

## Why

Jason, 2026-11-21: work on the game "until it is the best game or app you can make", using ChatGPT, Vibe and Perplexity. The next item in his approved plan (2026-11-13, step 2) was the third toy: validity as a leak to find.

## What changed

- **The Cistern** replaces the "Valid isn’t the same as true" worksheet, the last bench of the Argument Workshop (same id `validity`, four steps, skill and card; saves and backups unchanged). See "The Cistern (v0.8.2 rules)" in `CLAUDE.md`.
  - An argument is a stone vessel. The player picks a situation, says what pouring it will do (won't pour / holds / leaks), and watches. Every outcome is computed by `ACL.pour`.
  - "Sealed" is earned: Mira pours each way of making the conclusion false, and each breaks a premise (`ACL.sealed` = `LOGIC.valid`). A sealed vessel also says whether it is sound.
  - Wrong guesses and wrong calls are played out and explained. A right "it leaks" must still be shown.
- **Design help:** ChatGPT critiqued the design first (`LR LEAK-PLANv1`; four points adopted, the optional badge-flipping editor left out). Vibe polished the wording (`LR CISTERN-POLISHv1`; two of four suggestions adopted). Perplexity was not used.
- Version 0.8.2. One test-only hook: `window.__LR.cistern()`. The bench is now titled "The Cistern: valid isn’t the same as true"; its four steps are "Fish and Cat", "Dragon and Swimmer", "Three Vessels", "The Poets".

**Unchanged:** `content.js`, `mission2-8.js` and `build.py`, the other benches, the bridge, the arch, the theatre, cards, saves and storage keys. The engine still supports the old `valid` and `world` step kinds; no bench uses them now.

## Summary

| Result | Count |
|---|---|
| Passed | 44 recorded runs on the frozen build: 41 browser runs and 3 non-browser checks plus the static Safari 13 check (0 JS problems, no new CSS features) |
| Failed | 0 on the recorded runs (three first runs timed out on the busy machine and passed when rerun; see below) |
| Interrupted | 0 |

## What ran

- **`tests/cistern.py` (new):** 36 checks each at iPhone 13 (touch), iPhone SE (touch), desktop (mouse) and keyboard only (K). All passed. Covers the demonstration (locked while running; one won't-pour, one hold, Mira's tries, sealed, never a leak), a wrong guess played out, a wrong "sealed" (Mira pours the leak), a wrong "it leaks" (Mira's tries), a right "it leaks" that must still be shown, help that fades (always / after one miss / after two), Leave back to the Workshop, resume, reload, the card once, replay, campaign storage unchanged, the backup check, announcements, and 5 layout moments measured on screen without scrolling the panel.
- **The rest of the suite, 4 at a time:** `arch.py` 13/SE/desktop/K, `bridge.py` 13/SE/desktop/K, `academy.py` and `academy.py K`, `theatre.py` and `theatre.py K`, `theatre_layout.py` SE/13/desktop, `academy_backup.py`, `backup_browser.py`, `persist.py` S/R/C/M, `replay.py` R and F, `smoke.py`, `controls.py`, `touch.py`, `regress.py`, `route_a.py`, `resume.py`, `a11y.py` N/K/S, `paging.py`, `oldsafari.py`, `mission2.py A`, `hintwalk.py 1`, and **`campaign.py`** (one new game through all eight missions via the real hand-offs, 797 s). All passed.
- **Reruns:** `arch.py 13` and `arch.py K` first failed waiting for the walk to the Workshop (15 s) and `bridge.py K` failing to click the title button (5 s), while four browsers and other sessions' tests were running. Nothing in those toys changed. Rerun three at a time, all three passed. An earlier `arch.py 13` on the v0.8.1 build also failed once and passed on rerun the same day, so this is the machine, not v0.8.2.
- **A test-runner mistake:** the first run list asked for `a11y.py 1`, which isn't a mode (`a11y.py` takes N, K or S) and crashed at once. It was replaced by `a11y.py N` and `a11y.py K`, which passed.
- **Non-browser:** `check_content.js` (OK, 717 nodes, 15 logic doors), `academy_content.js` (OK) with `--mutate` **35 of 35** caught, `backup-unit.js` (350 checks, PASS).
- **Static Safari/iOS 13 check:** see the end of this file.

## Changed test assertions (the rules changed, so the tests did)

- `tests/academy_content.js`: the two mutations aimed at the old validity worksheet ("validity feedback that says Valid about an invalid argument", "a valid argument offered as the invalid one") now aim at the Cistern's data (a pour whose feedback says it holds when it leaks; a valid argument offered as one that leaks). Four new ones: a won't-pour naming the wrong premise, a leak that leans on an empty group, a seal try that leaves the conclusion true, a demonstration that pours only situations that hold. Each was checked to be caught by its own rule, not by another one. 31 → 35.
- `tests/academy.py`: the validity bench is now played the short way through `ci_quick` (like the arch and the bridge). It has 63 checks (64 with K), down from 66 (67): the worksheet's three graded-step checks, its stage-order check and its card check became the Cistern's two.
- `tests/bridge_play.py`: Cistern helpers (`ci`, `ci_idle`, `ci_pour`, `ci_call`, `ci_quick`).

## Screenshots inspected (Chromium, iPhone 13 and iPhone SE)

The demonstration's lid ("premise 1 false") and sealed vessel, the cat vessel's wrong guess and its leak (crack and spray), and the choices with the situation's cast. Three layout faults were found this way and fixed before the tested build: the jug was cut off at the top of the stage; on the iPhone SE the call buttons wrapped the bottom row and pushed the choices off screen (they moved under the argument); and the argument was hidden while choosing even when it fitted.

## Bugs found during building (fixed before this build)

- The demonstration first reused the "wrong call" path and would have said "Not as you said" during Mira's own demo (`ciSeal` now takes right / wrong / demo).
- When a step finished, the lesson sat below the fold on an iPhone 13 (`cistern.py` layout check); the argument now hides and the lesson scrolls into view.

## Not tested / limitations

- No real iPhone, iPad or Safari; no finger on glass; no sound; no screen reader.
- `replay.py O` (needs the frozen v0.5.0 build), random play (`monkey.py`), the other missions' thorough routes, `hintwalk.py` 2–8 and the other route tests were not run (campaign files unchanged; the whole campaign ran through `campaign.py`).
- The Cistern's own content has had no independent (ChatGPT) review yet; ChatGPT's design critique was planning help, not a build review.

## Ready for

Jason's look on his phone, and ChatGPT's independent review. Not packaged as a zip and not pushed: the 2026-11-21 portfolio instruction keeps the candidate local.

## Static Safari/iOS 13 check

Run on the frozen build's own inline JS and CSS, in an excluded `.static-check/` folder (not committed). Data: caniuse-lite 1.0.30001826. Target: `safari >= 13, ios_saf >= 13`.
- **JavaScript:** eslint 8.57.1 with eslint-plugin-compat 4.2.0, parsing as ES2019: no problems reported. The checker was shown to catch known gaps first: optional chaining, and `structuredClone` with `ResizeObserver`, each failed it.
- **CSS:** doiuse 6.0.6 flags the same 13 features as the frozen v0.8.1 build (css-boxdecorationbreak, css-focus-visible, css-gradients, css-logical-props, css-marker-pseudo, css-math-functions, css-overflow, css-overscroll-behavior, css-touch-action, css3-cursors, flexbox-gap, pointer, text-decoration); nothing new. The Cistern's flex `gap` has margin fallbacks in the `@supports not (inset: 0)` block like the other toys.
- This is a static check against caniuse data only. No Safari or WebKit ran.

## Added afterwards: two tabs on one profile (2026-11-21, same frozen build)

New `tests/twotab.py` (portfolio QA request): a synthetic campaign ("Tester") is continued in a second tab on the same browser profile, the player moves there and it saves, then the first (stale) tab saves. **6 of 6 passed at iPhone 13 and 6 of 6 at desktop** (storage stays readable valid saves; a reloaded tab continues the stored game; no page errors). `backup_browser.py` rerun alongside: 13 of 13 passed.

**Observed (no project rule covers this, so it is a question for Jason, not a pass or fail):** each tab keeps its own game in memory and saves it when hidden or closed, so the last tab to save wins, silently. When the stale tab saved, the main save went back to its older game; the newer progress survived only in the backup copy (`lantern.save.backup.v1`, which every save fills with the previous main save, and which a restore can bring back). Reloading the newer tab then saved its own game again, so the main save flipped back. Neither tab showed a warning. Nothing was corrupted. **Question for Jason:** should the game warn when it is open in two tabs (or refuse to save from the older one)? Game behaviour was not changed.
