# Test results, v0.8.11 (one line: 0.8.8 source, the December 14 repairs, two backup repairs)

Made by Claude, Opus 5.6 (claude-opus-5-6), 2026-12-23, branch `claude/20261223-lantern-one-line` from `0c87413` (0.8.8). Not merged, not published.

## What it is

- **0.8.8 source**: the newest line (toys in Missions 2–8, the reset guard, the two-tab guard, Academy in backups).
- **The December 14 repairs** made on the public copy (`play-lantern-of-reason`, branch `claude/grev-fixes-v1`, its 0.8.8 to 0.8.10, 13 commits) and never put into the source. The public copy used the number 0.8.8 for a different build than this source did. 0.8.11 is the first number after both. The three-way merge had 5 clashes, all of them wording or version lines for the same change.
- **Two backup repairs by Claude Duet**, found on the separate 0.7.0 line (`ff72b22`, `3695981`), which this line and the public 0.8.7 also needed:
  - after a trade-off choice (Mission 1 rebuild, Mission 2 recommendation) "Download save backup" refused every campaign;
  - so did a campaign whose timing records are older than three of the counters.

Vibe's Steelman Gym and paper-based curriculum (0.7.0 line, `86e79ae`) are not in this build. They stay on their own branch.

## Tests changed, and why

- `backup-unit.js`: its stand-in page gained what the new code asks for (`contains`, a drawing pen, `Path2D`). Downloading a backup now stores the date of the last backup, on purpose; the test allows that one slot and nothing else. Duet's trade-off checks were added.
- `old-saves-node.js` and its fixtures: brought over from the 0.7.0 line; they load `academy.js` here.
- `persist.py C`: a saved place or checkpoint that no longer exists is now repaired instead of refused (December 14). The test checks that looking changes nothing stored and that the game continues in the same mission.
- `academy_backup.py`: leaves out the last-backup date when it compares storage.
- `december14.py` (new): 12 checks of the December 14 repairs in a real browser. 8 fail on 0.8.8.
- `harness.py`, `title_reach.py`: `LR_CHROMIUM` can name the browser to use.

## Results (Linux, full Chromium 1243, made-up players; one browser job at a time)

Build tested: sha256 `0b37440b5c0949a3168801c745a2cbee81b829e762481e0b6801635a2a5919c7`.

| Run | Result |
|---|---|
| `check_content.js`; `backup-unit.js` (360 checks); `old-saves-node.js` (25) | passed |
| `december14.py` (12), `twotab.py 13` and `desktop`, `backup_browser.py`, `academy_backup.py` | passed |
| `persist.py S`, `R`, `C`, `M`; `title_reach.py`; `reset_guard.cjs`; `keyboard_hud.cjs` | passed |
| `smoke.py`, `touch.py`, `resume.py`, `regress.py`, `controls.py`, `academy.py`, `world.py`, `a11y.py N`, `K`, `S` | passed |
| `mission2.py A` to `mission8.py A`, `replay.py R`, `story_toys.py 13` | passed |
| Not run | `campaign.py` (one game through all eight missions), the other mission routes, `hintwalk.py`, the Bridge, Arch, Forge and Cistern suites, Windows, a real phone |
