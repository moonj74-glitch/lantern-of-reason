# Test results, v0.8.8 (the toys carried into Missions 2–8, and the Playtest Hub's save guards)

**Build tested:** sha256 `fc1378de2b2f134855dcd6c73570bb0dad108ef293649b6ab6b5740b6321062d`, branch `claude/lantern-v088-hearings` from v0.8.7 (`b372ecc`). Not merged, pushed, packaged or deployed. Jason's Windows computer, 2026-12-04/05, Chromium headless shell 1255 via Playwright, `LR_CLICK_MS=20000`, at most three browsers at once. Every browser run used a frozen copy of the build, made-up saves only and its own fresh browser profile. No real iPhone or Safari.

## What it is

Jason's direct instruction of 2026-12-04: resume the planned Mission 2–8 work after v0.8.7 (not a playtest verdict), first bringing forward the Playtest Hub's tested protections, then the same optional story toys mission by mission.

- **From the Playtest Hub's local candidate 47329** (read only; the Hub was not changed):
  - **Reset guard.** New game says what starting over replaces, offers Cancel, and replaces the four campaign slots together through `replaceStoredSlots`, with the same rollback record as a restore. A newer save in another tab stops it.
  - **Keyboard-HUD fix.** Enter or Space on a focused HUD button presses only that button.
  - **Tests kept.** The Hub's two tests are kept as `tests/reset_guard.cjs` and `tests/keyboard_hud.cjs`. The only change: they read `LR_BUILD`, and the parent-hash check runs only with `--baseline`.
- **One optional Cistern beat** in each mission with an invalid hearing argument:

  | Mission | Node | Argument tested |
  |---|---|---|
  | 2 | `m2.c.3` | Lisle's Fountain |
  | 4 | `m4.c.4` | Voss's surplus (affirming the consequent) |
  | 5 | `m5.c.2` | Garrow's twenty sacks |
  | 6 | `m6.c.3` | Sallow's Clamor |
  | 8 | `m8.c.4` | Hale's "every master" |

  - **How each beat works.** It reuses that node's own dialogue and evidence. "It leaks" maps to a hidden copy of the node's best old choice: the same effects, explained as found. A first "sealed" maps to the node's weak choice. Reaction lines restate what the characters already said. At `m5.c.2` the reaction is Garrow's own old answer.
  - **No beat in Missions 3 and 7.** Mission 3's arguments are valid on purpose, and a sealed story vessel is still held for Jason. Mission 7's arguments are trade-offs and a false choice.
- **Not changed:** Missions 2–8 text was not trimmed. The Evidence Laboratory and Paradox Garden holds are untouched.

## Results

| Run | Result |
|---|---|
| `story_toys_all.py 13`, `SE`, `desktop` (new) | **passed**. Every beat, both first calls: the toy is offered first and the hidden outcomes stay hidden; Back changes nothing; the outcome has exactly the old choice's crowd, trust and flags; the leak is played out after "sealed"; the reaction plays; Academy progress is untouched; no page errors. **Run history:** at SE, Missions 2 and 8 first failed the layout check (the situations were below the screen) and passed after the fix below. The final build then passed at 13 and desktop, and at SE for Missions 2 and 8 (Missions 4, 5 and 6 are unchanged since their SE pass). |
| `story_toys.py 13` (Mission 1) | passed |
| `hintwalk.py` 2, 4, 5, 6, 8 | passed (the walk now plays each new toy) |
| `mission2.py A`, `mission4.py A`, `mission5.py A`, `mission6.py A`, `mission8.py A` | passed |
| `campaign.py` (Missions 1–8 through the real hand-offs, with reloads; starts through the new New game flow) | passed |
| `reset_guard.cjs` (new, from the Hub) | passed |
| `keyboard_hud.cjs` (new, from the Hub) | passed (no `--baseline`: the Hub's previous candidate isn't in this repo) |
| `persist.py S`, `R`, `C`, `M`, `twotab.py 13`, `backup_browser.py`, `resume.py`, `smoke.py` | passed. `persist.py R` failed once in an earlier, interrupted run (`Page.reload: net::ERR_FAILED`) and passed on rerun. |
| `academy_backup.py` | passed, 47 checks, after the test change below |
| `backup-unit.js` | passed, 357 checks |
| `check_content.js` | OK, 730 nodes, 15 logic doors, 7 story toys. Three mutations were caught: calls swapped (M4), the leak turned into a hold (M5), a missing reaction (M8). |
| `academy_content.js --mutate` | 45 of 45 caught |
| Rebuild | byte-identical to the tested build |

## Bug found and fixed while testing

- On iPhone SE, the Mission 2 and Mission 8 arguments wrapped to six lines, which pushed the situations below the screen. Their premises and conclusion are now one line each (for example "Our guild built the Fountain." / "No one fell sick from it." / "So our work gives safe water.").

## Test changes on purpose

- **`backup-unit.js`** (summarised from the earlier session):
  - The rollback test restores a differing copy, because an identical restore now skips writes.
  - The read-back fault tampers with the Academy slot after it is written.
  - A four-slot new-campaign rollback record is now valid, and is tested.
- **`academy_backup.py`, section F.** The "rollback refused too" fault used to let one write through and then refuse. Because a restore now skips slots that already hold their bytes, the Academy-only restore made one write and the fault never fired. Removals now count too, so one slot changes before storage refuses. The intent of the check, and what it requires (blocked, record kept, recovery on the next load), are unchanged.

## Not covered / limitations

- Nobody has played any of the seven story beats. Jason's playtest question from v0.8.7 now covers all of them: does testing the argument feel like drama or homework?
- `story_toys_all.py` opens each toy's node directly (the test hook `say`) after jumping to the mission. The real route to each node is covered by `hintwalk` and the Mission A routes, which use the old choices or the toy's "it leaks".
- Not run: real iPhone/Safari, screen readers, `replay.py O` (needs the v0.5.0 build), Missions B/C/T routes, random play, the a11y suites.
