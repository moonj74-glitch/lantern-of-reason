# Test results, v0.8.6 (music, pigeons, and the Forge after ChatGPT's review)

**Build tested:** sha256 `31c2aad5de316555ca3a4c7de1fa6bc46cedd967785656eefca4fb33d9819037`, commit 8a6a5a8 on branch `claude/lantern-v086-world`, from v0.8.5. Not merged, pushed, packaged or deployed. Jason's Windows computer, 2026-11-24, Chromium headless shell 1255 via Playwright, `LR_CLICK_MS=20000`, one browser at a time. Every browser run used a frozen copy of the build, made-up saves only and its own fresh browser profile. No real iPhone or Safari; no sound was heard (headless).

## What changed

- **Music** (step 4 of Jason's plan, begun): a Music slider in Settings, separate from Sound (default 0.5). Quiet generated music with four moods (the Academy, a mission's town, a hearing, night); nothing plays before the first tap; silent when hidden or at 0. The setting is saved and goes into backups (optional field, so older backups still restore).
- **Pigeons**: a few pigeons on the Academy's and towns' open ground take off when you walk up and come back later; a flock crosses now and then. None with reduced motion, indoors or in the dark.
- **The Forge after ChatGPT's review** (`LR FORGE-REVIEWv1`): the converse is described as turning the sign around; the "IF didn't happen" rows say that a logic link counts them true while an everyday "if" can mean more; chains are predicted "Always holds / Can snap", and an "always holds" call offers **Test the rest**, which sweeps the untested rows.

## Results

| Run | Result |
|---|---|
| `forge.py SE`, `13`, `desktop`, `K` | passed (Test the rest included) |
| `world.py 13`, `world.py desktop` (new) | passed: the slider, no notes before a tap, the Academy mood, Music 0 silent with no new notes, saved, in backups, back up plays, 3–10 pigeons that take off on approach, none with reduced motion, no page errors |
| `academy.py`, `academy.py K` | passed |
| `academy_backup.py` | passed after the expectation change below |
| `hall.py 13`, `cistern.py 13`, `bridge.py 13`, `arch.py 13`, `theatre_layout.py SE` | passed |
| `theatre.py` | failed twice on a click timeout (20 s) while the PC was busy, then passed on rerun; timing only |
| `smoke.py`, `twotab.py 13`, `oldsafari.py`, `persist.py S`, `backup_browser.py`, `controls.py`, `touch.py`, `a11y.py S` | passed |
| `check_content.js` | OK, 717 nodes, 15 logic doors |
| `academy_content.js --mutate` | 45 of 45 mutations caught |
| `backup-unit.js` | 355 checks passed (new: music too loud, music as text, backups without music) |
| Rebuild | byte-identical to the tested build |

## Test expectations changed on purpose

- `academy_backup.py` D: a format 1 backup (v0.7.3) has no Music setting. Restoring it keeps the Music level already set in that browser, so the stored settings gain that one key. The check now allows exactly that key and nothing else; every other part is still byte-for-byte the file's.
- `academy.py`: its walking loops now wait up to 400 steps, with an early exit.

## Not covered / limitations

- No sound was heard: headless checks prove notes are scheduled and the gain follows the slider, not that the music is pleasant. Jason should listen on his phone: is it calm and not repetitive, and is 0.5 a good default?
- No real iPhone or Safari. The static Safari 13 check was not rerun (no new syntax beyond Web Audio calls already used by sound effects).
- Not rerun on this build: the campaign and route suites (no mission text changed in v0.8.6).
