# Test results, v0.8.3 (a stale second tab no longer overwrites newer progress)

**Build tested:** sha256 `53171aa66f2b54b3b3fc8dec4b4fdce20d2eef49100643e72f6d666d9c0fe8f8`, game source `7943fb6`, branch `claude/lantern-v083-savesafe` from v0.8.2 (`0bde2e5`). Not merged, pushed, packaged or deployed. Jason's Windows computer, 2026-11-21, Chromium headless shell 1255 via Playwright 1.65.2; frozen copies of each build; made-up saves only, each run in its own fresh browser profile. No real iPhone or Safari.

## Why

The v0.8.2 two-tab check (`tests/twotab.py`) showed that when the same game was open in two tabs, the older tab's autosave silently replaced the newer progress (it survived only in the backup copy). The portfolio request asked for a small, local fix that keeps the newer progress and its backup, explains the conflict, and leaves single-tab saves, old saves, downloaded backups and confirmed restores unchanged.

## What changed (`src/engine.js` only, plus the footer)

- Each tab remembers, in memory only, the exact stored text of its slot (campaign, replay or Academy) when it loaded or last wrote it, and which game object that was for (`OWN`, `ownSlot()` in `resumeSaved`, `enterAcademy`, `newGame`, `startReplay`, `startAcademy`; updated after every successful write).
- If that slot has changed since, `save()` writes nothing (neither the slot nor the campaign's backup copy) and says: "This game was saved in another tab or window. To keep that newer progress, this tab has stopped saving. Reload the page to continue from it." Shown once per episode, again on any explicit save (Save and return, the Academy gate), on returning to the tab, and in Settings' save status.
- No save-format change. Restores still clear the live game (`S = null`), so a restore in the same tab is never blocked; a restore in another tab makes this tab stop saving, as it should. Two test-only hooks: `saveNow()`, `saveStatus()`. Version 0.8.3.

## Results

| Run | Build | Result |
|---|---|---|
| `twotab.py 13` | `7943fb6` | **12 of 12 passed** |
| `twotab.py desktop` | `7943fb6` | **12 of 12 passed** |
| `twotab.py 13` | v0.8.2 | 5 checks **failed**, as intended (the stale tab overwrote the main save; no explanation; explicit save not refused; the reloaded tab couldn't save normally) |
| `backup_browser.py` (downloaded backup: download, clear, restore from the title, continue) | `7943fb6` | 13 of 13 passed |
| `academy_backup.py` (Academy-only, combined and format 1 restores, previews, confirmation, faults, recovery) | `7943fb6` | 47 of 47 passed |
| `persist.py S` (save failures, Settings status), `persist.py C` (unusable and legacy saves) | `7943fb6` | 16 of 16, 12 of 12 passed |
| `persist.py S R C M`, `backup_browser.py`, `academy_backup.py`, `replay.py R`, `resume.py`, `smoke.py`, `academy.py`, `twotab.py` 13 and desktop | `dcfd385` (first candidate) | 12 of 12 runs passed |
| `backup-unit.js` | `dcfd385` | **failed** (see below) |
| `backup-unit.js` (350), `check_content.js`, `academy_content.js --mutate` (35 of 35) | `7943fb6` | passed |

Every browser run went one at a time.

## The failure found and fixed

On the first candidate (`dcfd385`), `backup-unit.js` failed: it puts a new game object in place and clears storage directly, and the guard still held the previous game's slot text, so it refused that save. No real tab does this, but the guard was broader than the bug. From `7943fb6` the guard protects only the game object it loaded or saved; any other object's first save adopts the slot as before. The browser behaviour of real tabs is the same, and the checks above were rerun on `7943fb6`.

## Not covered / limitations

- Mission starting points (`lantern.starts.v1`) and playtest answers are not guarded (they are not the save or its backup).
- The message shows as a toast for about two seconds; it is repeated on returning to the tab, on any save attempt and in Settings.
- If the player clears the site's data while a game is open, that tab now stops saving (the slot changed under it) and asks for a reload; before, it would have written its game back.
- Not run on `7943fb6`: `persist.py R` and `M`, `replay.py R`, `resume.py`, `smoke.py` and `academy.py` (passed on `dcfd385`; the fix only narrows when the guard applies), the campaign, the toys, real iPhone or Safari.
