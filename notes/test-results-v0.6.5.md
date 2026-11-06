# Test results, v0.6.5 (the two lines in one game)

**Build tested:** `dist/lantern-of-reason/index.html`
- sha256 `3173f1aa642a0010e601b7c906a93b41f56f34ccc257d9feb6073795e5f38ec9`
- game source commit `0a87438` (`src/` and `build.py` unchanged after it)
- Test environment: Chromium 141 via Playwright 1.56.0 (Python), Node 22.22.0. Viewports: iPhone 13, iPhone SE, iPad Mini and a 1280×800 desktop, all emulated. Run on a frozen copy (`LR_BUILD`). Finished 2026-11-06.
- The run was interrupted twice by container restarts. Only tests without a finished log were rerun, on the same frozen file; no result below comes from a different build.

## What v0.6.5 is

- **Three-way merge** of GitHub `main` (PRs 1-6: backups and restore, timing validation, bounded journal, literal names, backup validation, pinned test imports, Netlify `_headers`) and this project's v0.6.1/v0.6.2, on their shared v0.6.0 source. Only `src/engine.js` and `src/index.html` conflicted.
- **Merge defect, found and fixed before this run:** Settings lost its backup section and "Save and return to title" stopped working (one side's `;` ended the Settings string; the missing buttons then threw). `persist.py S` found it; `backup_browser.py` covers it now, and fails on the defect (mutation-checked).
- **Improvements:** long plain lines shown in pages at sentence ends; a notice when a mission's starting point can't be stored; the unreadable-save note points to restoring a backup and is hidden while a restore needs recovery.
- **No mission text, puzzle, answer or evidence tier changed** since v0.6.2. `notes/evidence-and-ledger.md` was regenerated because it had not been updated after v0.6.2's Mission 3/5/6 corrections.

## Summary

| Result | Count |
|---|---|
| Passed | 80 browser runs, plus `check_content.js`, `backup-unit.js` and the two static compatibility checks |
| Failed | 0 |
| Interrupted | 0 |

## No-browser checks

- `node tests/check_content.js`: CONTENT CHECKS OK, 717 nodes, 15 logic doors (with the reference answers).
- `node tests/backup-unit.js`: PASS, 215 checks (Node VM, not a browser).
- Static compatibility (Safari / iOS 13+): JavaScript 0 errors; CSS reports the same feature list as v0.6.2, all covered by the documented fallbacks or cosmetic.

## New tests in v0.6.5

- `backup_browser.py`: download a backup from Settings, clear the browser's storage, restore from the title screen's Settings, continue; every slot equals the file; a replay travels with the backup; a file that isn't a Lantern backup changes nothing; no page errors. Mutation: putting the Settings defect back makes it fail.
- `paging.py`: all 617 plain lines split only at sentence ends and rejoin exactly; no page over 60 words (longest 39); "More (1 of 2)"; the whole line is announced once; the next press shows the rest, then Continue moves on. Mutation: disabling paging makes it fail.
- `replay.py O` now reads the expected version from `src/engine.js` instead of a fixed "0.6.2" (the only changed expectation; the version changed, not a reasoning rule).

## Results by test

Passed: 80 · Failed: 0 · Interrupted: 0

### Passed (80)

| Test | Note |
|---|---|
| `a11y.py K` |  |
| `a11y.py N` |  |
| `a11y.py S` |  |
| `backup browser.py` |  |
| `campaign.py` |  |
| `hintwalk.py 1 iPhone 13` |  |
| `hintwalk.py 2 iPhone SE` |  |
| `hintwalk.py 3 iPad Mini` |  |
| `hintwalk.py 4 desktop` |  |
| `hintwalk.py 5 iPhone 13` |  |
| `hintwalk.py 6 iPhone SE` |  |
| `hintwalk.py 7 iPad Mini` |  |
| `hintwalk.py 8 desktop` |  |
| `mission2.py A` |  |
| `mission2.py B` |  |
| `mission2.py C` |  |
| `mission2.py H` |  |
| `mission2.py P` |  |
| `mission2.py T` |  |
| `mission3.py A` |  |
| `mission3.py B` |  |
| `mission3.py C` |  |
| `mission3.py T` |  |
| `mission4.py A` |  |
| `mission4.py B` |  |
| `mission4.py C` |  |
| `mission4.py T` |  |
| `mission5.py A` |  |
| `mission5.py B` |  |
| `mission5.py C` |  |
| `mission5.py T` |  |
| `mission6.py A` |  |
| `mission6.py B` |  |
| `mission6.py C` |  |
| `mission6.py T` |  |
| `mission7.py A` |  |
| `mission7.py B` |  |
| `mission7.py C` |  |
| `mission7.py D` |  |
| `mission7.py T` |  |
| `mission8.py A` |  |
| `mission8.py B` |  |
| `mission8.py C` |  |
| `mission8.py T` |  |
| `monkey.py 51 2500 1` | seed 51 device iPhone SE steps 1493 reloads 13 click-races 1 1902s mission=3 ending=blamed m1ending=clear proposal=None rec=None ruling=None finding=b |
| `monkey.py 52 2500 3` | seed 52 device iPad Mini steps 936 reloads 12 click-races 0 788s mission=3 ending=blamed m1ending=careful proposal=None rec=None ruling=None finding=b |
| `monkey.py 53 2500 4` | seed 53 device iPhone SE steps 1541 reloads 13 click-races 0 1389s mission=6 ending=clamor m1ending=careful proposal=None rec=None ruling=None finding |
| `monkey.py 54 2500 5` | seed 54 device iPhone SE steps 1084 reloads 13 click-races 0 885s mission=6 ending=clamor m1ending=divided proposal=None rec=None ruling=None finding= |
| `monkey.py 55 2500 6` | seed 55 device iPhone 13 steps 530 reloads 6 click-races 0 519s mission=6 ending=clamor m1ending=long proposal=None rec=None ruling=None finding=clamo |
| `monkey.py 56 2500 7` | seed 56 device iPhone 13 steps 955 reloads 13 click-races 1 694s mission=8 ending=split m1ending=clear proposal=None rec=None ruling=None finding=spli |
| `monkey.py 57 2500 8` | seed 57 device iPhone 13 steps 280 reloads 4 click-races 0 305s mission=8 ending=split m1ending=divided proposal=None rec=None ruling=None finding=spl |
| `monkey.py 58 2500 2` | seed 58 device iPhone SE steps 1368 reloads 13 click-races 0 1396s mission=4 ending=stands m1ending=divided proposal=None rec=None ruling=None finding |
| `monkey.py 59 2500 7` | seed 59 device iPhone SE steps 1080 reloads 13 click-races 1 614s mission=8 ending=split m1ending=divided proposal=None rec=None ruling=None finding=s |
| `monkey.py 60 2500 6` | seed 60 device iPad Mini steps 833 reloads 9 click-races 1 990s mission=6 ending=clamor m1ending=clear proposal=None rec=None ruling=None finding=clam |
| `oldsafari.py desktop` |  |
| `oldsafari.py iPad Mini` |  |
| `oldsafari.py iPhone 13` |  |
| `oldsafari.py iPhone SE` |  |
| `paging.py` |  |
| `persist.py C` |  |
| `persist.py M` |  |
| `persist.py R` |  |
| `persist.py S` |  |
| `regress.py` |  |
| `replay.py F` |  |
| `replay.py O` |  |
| `replay.py R` |  |
| `resume.py` |  |
| `route a.py` |  |
| `routes.py B` |  |
| `routes.py C` |  |
| `routes.py D` |  |
| `routes.py E` |  |
| `routes.py F` |  |
| `routes.py G` |  |
| `routes.py O` |  |
| `routes.py P` |  |
| `routes.py W` |  |
| `smoke.py` |  |
| `touch.py` |  |

### Failed (0)

None.

### Interrupted (counted as not passed) (0)

None.


## NOT RUN

- WebKit/Safari, real iPhone or iPad, screen readers, measured play time.
- Netlify itself: `_headers` is a file Netlify reads on deploy; whether the live site sends those headers was not checked.
- An independent (GPT) review of v0.6.x.
