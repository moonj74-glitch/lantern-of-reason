# Test results, v0.8.4 (the Seating Bench)

**Build tested:** sha256 `edc3c049e1960e3bcbf329b91dc2d32fb35f109ba38d4e96a0522c43013886b2`, game source `fa760ce`, branch `claude/lantern-v084-bench` from v0.8.3 (`f8d38cb`). Not merged, pushed, packaged or deployed. Jason's Windows computer, 2026-11-21 and 2026-11-22, Chromium headless shell 1255 via Playwright 1.65.2. Every browser run used a frozen copy of the build, made-up saves only and its own fresh browser profile. No real iPhone or Safari.

## What it is

The Deduction Hall's four steps (bench id `deduction`, same puzzles, skill and card) now have a stage above the grid: a wooden bench with five numbered seats. Whoever the grid seats walks over and sits; everyone else waits in front with a name plate. Each clue gets a lamp in words: "✓ holds", "✕ broken" (the bench wobbles once and the clue is announced) or "can’t tell yet". Lamps are live while Imani shows and in the guided step; practising and on your own they light only when you press Check, so the bench never does the reasoning for you. Help fades as on the other toys (always, after one miss practising, after two on your own). The canvas is decorative; the grid stays the controls. Code: the Seating Bench section of `src/engine.js`, `.dhstage` in `src/style.css`, new test `tests/hall.py`.

## Results

| Run | Result |
|---|---|
| `hall.py 13`, `hall.py SE`, `hall.py desktop` | **11 of 11 passed** at each size |
| `twotab.py 13` (the v0.8.3 save guard) | 12 of 12 passed |
| `smoke.py` | passed |
| `check_content.js` | OK, 717 nodes, 15 logic doors |
| `academy_content.js --mutate` | 35 of 35 mutations caught (every Deduction Hall puzzle and narration still checked) |
| `backup-unit.js` | 350 checks passed |
| Static Safari 13 check (eslint-plugin-compat, doiuse) | passed |
| Rebuild from `fa760ce` | byte-identical to the tested build |
| `oldsafari.py` | 7 of 7 passed |
| `persist.py S` (save failures, Settings status) | 16 of 16 passed |
| `academy_backup.py` (with `LR_CLICK_MS=20000`) | 47 of 47 passed |
| `academy.py` (touch, with `LR_CLICK_MS=20000`) | **63 of 63 passed** on the second run; the first failed only the two Gate checks below |
| `academy.py K` (keyboard, with `LR_CLICK_MS=20000`) | **not cleanly passed on this PC.** Two runs: 63 of 64, then 61 of 64. Each failed a different walk wait (the Liar stone; then the Workshop door and the Gate). Every Deduction Hall check passed both times: the Hall opens, each grid step refuses a wrong answer with feedback and accepts the right one, the steps go Watch, With help, Practise, On your own, and the card is shown |
| `academy.py` on frozen **v0.8.3**, same settings, same hour | failed the same two Gate checks as v0.8.4's first run |

## Two bugs found and fixed while building

- **The page stopped drawing.** The first canvas sat in the page flow: each frame it set its pixel width from the panel, which widened the panel, which widened the canvas. The canvas is now positioned out of the flow and capped at 2400×600; `hall.py` checks the panel is never widened.
- **A comment swallowed a line of code** (`let l` in `dhRefresh`), so the first lamp threw a ReferenceError. Fixed; `hall.py` checks for page errors.

## The computer was the problem for some runs

During the first regression pass about 20 sessions were sharing this PC and the CPU sat at 97–100%. Plain Playwright clicks took 2.7–4 seconds against the harness's 5-second limit, and a frozen v0.8.3 `smoke.py`, which has none of this change, stalled the same way. The first `academy.py`, `academy.py K` and `academy_backup.py` runs stalled on the intro's Continue button and dialog buttons, before any Deduction Hall code runs. A later pass was killed when the session closed (exit 0xC000013A). On 2026-11-22 `academy_backup.py` stalled the same way on frozen v0.8.3, which passed it 47 of 47 the day before.

So the harness's click limit can now be raised for a loaded PC: `LR_CLICK_MS` in `tests/harness.py` (default still 5000 ms; tests only). With 20 s, the clicks stopped stalling. What remained were `academy.py`'s fixed walk waits: 12 s for the walk to the Adventure Gate, 8 s for the Workshop door and the Liar stone. On a loaded PC the walk sometimes takes longer; the Gate still opened, since the next click on its button succeeded. Frozen v0.8.3 failed the same Gate checks under the same conditions. Those waits were left as they are; lengthening them would be a change to the test's timing, not to the game. Every run above went one browser at a time; listed results come only from complete runs.

## Not covered / limitations

- No real iPhone or Safari; nobody has played the bench yet. Jason should look at the Cistern and the bench before the Symbolic Logic Forge.
- The bench draws five seats; every Deduction Hall puzzle has five people. A puzzle with a different number would still work (seats follow the puzzle) but has not been seen.
- `academy.py K` should be rerun on a quieter PC for a clean pass.
- Not rerun on this build: the campaign, the theatre, the bridge, the arch, the cistern and the persistence suites other than `persist.py S`. The change only adds a stage and lamps to the Deduction Hall's steps; `stepDemo` and `stepGrid` are used only by that bench.
