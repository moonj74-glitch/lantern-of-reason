# Test results, v0.8.5 (the Symbolic Logic Forge)

**Build tested:** sha256 `63eb3320ef307aeb52f35c7f55de9475caf18cf62c34f20ad6b71c319ed838c4`, branch `claude/lantern-v085-forge` from v0.8.4. Not merged, pushed, packaged or deployed. Jason's Windows computer, 2026-11-22, Chromium headless shell 1255 via Playwright 1.65.2, `LR_CLICK_MS=20000`, one browser at a time. Every browser run used a frozen copy of the build, made-up saves only and its own fresh browser profile. No real iPhone or Safari.

## What it is

The Symbolic Logic Forge, a new building east of the square with Petra the smith: one bench (`conditionals`, four steps, skill "Conditionals and truth tables", card "If… then"). Each sentence is a lamp, lit or dark; an "if" is a link that snaps only when its IF lamp is lit and its THEN lamp dark; an argument is a chain that breaks in a row where every premise holds and the conclusion is false. The rack under the stage is the truth table. Letters (`B → D`, `¬B`) from step 2, as Jason chose. Design: `notes/forge-design.md` (LR FORGE-PLANv2, ChatGPT's critique included). Rules: CLAUDE.md, "The Symbolic Logic Forge".

## Results

| Run | Result |
|---|---|
| `forge.py SE`, `forge.py 13`, `forge.py desktop`, `forge.py K` (new) | **passed** at each size: all four steps with wrong predictions first, Petra's demonstrations, help that fades, Leave and resume, card once, replay, campaign storage unchanged, a backup that holds it, announcements, and the layout at six moments (stage, argument, rack and choices on screen without scrolling the panel) |
| `academy.py` (touch), `academy.py K` (keyboard) | passed (after the expected-count updates below) |
| `academy_backup.py` | passed |
| `hall.py 13`, `bridge.py 13`, `arch.py 13`, `theatre.py` | passed |
| `cistern.py 13`, `cistern.py SE` | passed (after the test fix below) |
| `smoke.py`, `twotab.py 13`, `oldsafari.py`, `persist.py S`, `backup_browser.py` | passed |
| `check_content.js` | OK, 717 nodes, 15 logic doors |
| `academy_content.js --mutate` | 45 of 45 mutations caught (10 new for the Forge); benches 6, steps 24, cards 11 |
| `backup-unit.js` | 351 checks passed (one new: a Forge bench past its steps is refused) |
| Static Safari 13 check (`.static-check/`, eslint-plugin-compat 4.2.0, doiuse 6.0.6, caniuse-lite 1.0.30001826) | passed: no compat problems; the same 13 CSS features as v0.8.4 (none new); the only undefined name is the game API `G`, defined in a later script, as in v0.8.4 |
| Rebuild | byte-identical to the tested build |

## Test expectations changed on purpose

- `academy.py`: the Gate before study now lists **7** skills ready to study (the Forge's included, "where" may say Forge) and **4** opening later (was 6 and 5); the album has **11** cards (was 10) and the title says "9 of 11"; the Forge, like the theatre, is marked played there so Oren's hints move on (it is played in `forge.py`). The hint order is now ... Hall, Forge, Liar, heap, cat, Gate.
- `cistern.py`: waits 300 ms before reading the announcement log after the demonstration. It failed the same way on frozen **v0.8.4** (the last announcement was still in its 150 ms batch); the game was right (sealed vessel, "Valid… Not sound" on screen). Test timing only.

## Bugs found and fixed while building

- A click could land in the pause between answering and the row playing, when the Forge reported itself idle; Petra's demonstrations and the pause now count as busy.
- Petra's demonstration rows were cleared from the rack between tasks; tested rows now stay for consecutive row tasks.
- iPhone SE: the panel overflowed. Fixed by hiding the lone Leave row, an empty task line, the legend only with letters, the rack stepping aside while predicting a chain, tighter sizes and a shorter help line; Test buttons kept at 30 px. The rack's "Chain" header split mid-word; headers no longer break inside words.

## Not covered / limitations

- No real iPhone or Safari; nobody has played the Forge yet. Jason should: does testing rows feel like play, and are the letters a help or a wall?
- "Or", "if and only if" and proofs are not taught; the design proposes a second bench, "Either… or", for Jason's go-ahead.
- Not rerun on this build: the campaign and route suites (no mission code changed), `cistern.py desktop/K`, `bridge.py`/`arch.py` at other sizes, `hall.py` at SE and desktop.
