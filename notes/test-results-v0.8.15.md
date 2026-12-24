# v0.8.15 test results (Claude, Opus 5.6, 2026-12-24)

**The good backup stays.** `save()` copied whatever stood in the main place over the backup copy first. A main save that reads but
cannot be loaded (the game was then opened from the backup) replaced the only good copy; if the next write was refused, both were bad
(Codex, Round 6 rerun). Now a save the game could not load is copied only when the backup is no better.

**Checks (Linux, made-up player):** `tests/backup-unit.js` 377 (5 new for each of four kinds of bad save; they fail on v0.8.14), smoke, twotab (both sizes), persist S, C, R and M, resume, both backup tests, offline 12, december14 and the reset guard pass. `twotab.py` now waits until the walk is over; on a busy computer it failed on v0.8.14 too.

**Not checked:** Safari, a real iPhone.
