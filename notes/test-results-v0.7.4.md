# Test results, v0.7.4 (Lantern Academy progress in save backups, LR ACADEMYv16)

**Build tested:** `dist/lantern-of-reason/index.html`
- sha256 `cf3b5a4190cd8c77beb298b49ebf335c08785c0b734495d769363f7ac70c0c47`
- Branch `claude/lantern-v074-academy-backups`, from `claude/lantern-v073-academy` at `29b6c8c` (checked on 2026-11-11: local and remote both at `29b6c8c`, clean tree, no newer branch or work).
- Not merged, not deployed. `main`, the v0.7.3 branch, the v0.7.3 phone preview, the v0.7.0 playtest site, Netlify and the v0.6.6 rollback were not touched.
- Environment: Chromium 141 via Playwright 1.56.0 (Python), Node 22, emulated iPhone 13 (iPhone SE for the screenshots), frozen copy of the build (`LR_BUILD`), 2026-11-11. **No real iPhone, iPad or Safari.**

## What changed

Before v0.7.4 the Academy saved only on the device: "Download save backup" left it out, and a player with only Academy progress could not make a backup at all.

- **Backup format 2:** `{app, format: 2, campaign, previous, replay, starts, settings, academy}`. `academy` is required and may be null. A file needs a campaign, a replay or an Academy. Every download is now format 2. The file name and the download mechanism are unchanged.
- **Academy validation, separate from the campaign's.** The campaign validator is unchanged and still refuses mission 9 in the campaign, its backup copy, the replay and the mission starts. The Academy state must be an ordinary state with `academy: true`, `mission: 9`, `map: 'academy'`, a position on the Academy map, no hearing or ending, no history and no replay. Its `ac` record is checked against the Academy's own data:
  - skills and the four stages, each stage `true`;
  - cards, each with a positive, finite time earned;
  - a card order with no repeats, holding exactly the cards earned;
  - each bench between 0 and its number of steps, and the theatre between 0 and 4 scenes;
  - milestones from `AC_MILESTONES`;
  - `started`.

  Unknown ids, prototype keys, negative, fractional, out-of-range or non-finite values are refused. Older Academy saves without `ac.done` (v0.7.0) are accepted. A dialogue checkpoint may only be an Academy node (or Oren's hint).
- **Export:** an active Academy is exported from the live game, using the open dialogue's checkpoint exactly as saving does. Otherwise the stored Academy is used. If the stored Academy can't be read, no file is made and the player is told "Your Academy progress on this device could not be read…". While an interrupted restore waits for recovery, no file is made either. Before v0.7.4 that case quietly left the campaign out. Downloading changes no storage and no live progress.
- **Restore:** a format 2 file replaces the Academy slot too, under the same rollback record, write and read-back check. A **format 1** file (every backup made before v0.7.4) keeps its original contract and never touches the Academy slot. A format 2 file with `academy: null` removes the Academy.
- **Preview:** it lists every part in words: replaces, added, removed (the backup has none), none, or kept (an older file, made before Academy progress could be saved). The native confirmation names what will be removed.
- **Recovery:** the rollback record has 5 rows (format 1, and every record written before v0.7.4) or 6, with the Academy last. Anything else is refused and kept. Rollback now skips a slot that already holds its old bytes. A test found that a storage refusal repeated on an untouched slot could otherwise stop the rollback.
- **Blocked restores:** if the rollback itself fails, saving stays blocked for every slot, the Academy included. The game now returns to the title, where the Academy and New game buttons are disabled with the recovery notice. Before, this showed only after a reload.
- **`G.acSet` records only listed milestones.** `backup-unit.js` checks that every `acSet` call in `academy.js` is listed.
- **Settings text** now says Academy progress is included in backups.
- Version 0.7.4 (engine `VERSION`, title footer). One test-only hook: `window.__LR.backup()` (what a backup would hold; it never downloads or stores).

**Unchanged:**
- `academy.js`, `content.js`, `mission2-8.js`, `style.css` and `build.py`;
- the storage keys, the gameplay save schema, lessons, rewards and the theatre;
- the playtest answers (`lantern.playtest.v1`, `lantern.playtest.replay.v1`).

## Negative control (v0.7.3, untouched)

- **Browser:** `tests/academy_backup.py` on the v0.7.3 build (`8e0cbffc…`) **fails** at "A: Settings download makes a file for an Academy-only player". The game said "A restorable backup could not be created." The genuine play before it passed.
- **Node:** a probe running the real v0.7.3 engine (`29b6c8c`):
  - Academy only: no backup ("Invalid Lantern backup").
  - Academy and campaign: a format 1 file with the Academy **missing**, although the Academy slot held 647 bytes.
- The same probe on v0.7.4 includes the Academy in both cases.

## What ran on the frozen build (all passed; 0 failed, 0 interrupted)

| Test | Result |
|---|---|
| `tests/academy_backup.py` (new) | 47 checks |
| `node tests/backup-unit.js` (extended) | 350 checks (215 before) |
| `tests/backup_browser.py` (extended to the Academy slot and format 2) | 13 checks |
| `tests/academy.py` (one assertion changed, one added) | 69 checks |
| `tests/theatre.py` (one added) | 38 checks |
| `tests/persist.py` S, R, C, M | 16, 13, 12, 48 checks |
| `tests/replay.py R` | 16 checks |
| `tests/smoke.py` | passed |
| `check_content.js`, `academy_content.js`, `academy_content.js --mutate` | OK; 21 of 21 mutations caught |
| Static JavaScript compatibility (eslint-plugin-compat, Safari/iOS 13+) | 0 errors |

No CSS changed, so the CSS compatibility check was not rerun.

### `tests/academy_backup.py` (real browser, emulated iPhone 13)

- **A. Download.**
  - Genuine play: entering the Academy, Oren's welcome, and the Liar found by lantern light (a real card).
  - A **labelled fixture** then writes more legal progress into the live state: skills, benches, theatre 2 of 4, the Socrates milestone.
  - The actual Settings download is format 2, has no campaign, and holds the Academy exactly as saved.
  - Storage and live progress are unchanged by downloading. The message says the download was *requested*.
- **B. Restore in a separate profile.** That actual file goes into a **separate fresh browser profile** (new context), through the file input, the preview ("added", "none") and the native confirmation (asked once).
  - Every slot is exactly the file's.
  - Name, position, flags, choices, cards in order with their times, skills, benches, theatre progress and milestones all came back.
  - The title is usable afterwards. After a reload it offers "Return to the Academy … N of 10 cards".
  - The ordinary Academy entry continues the restored progress, and finding the Liar again gives **no second card**.
- **C. Everything at once.**
  - Six parts: a genuine campaign (missions 1-2 archived by the game's own hand-off, Mission 3 finished), its backup copy, a Mission 3 replay, the mission starts, settings and the Academy.
  - Downloaded, then restored in another fresh profile.
  - Every slot was compared with the file **immediately** after the restore. The title then offered Continue, Replay and the Academy.
- **D. Old format 1 file.** `tests/fixtures/format1-v073.json` is a **real file downloaded from the v0.7.3 build** (artificial player "Old Format").
  - Into a profile with Academy progress: the preview says the file is older and the Academy is kept. Afterwards the Academy bytes are identical and the campaign is the file's.
  - Into a fresh profile: the preview says the older file has none. Afterwards there is still no Academy, and the old campaign continues where it was made.
- **E. Refusals, from inside the Academy.** Storage and live progress were compared before and after each case.
  - Refused before any change, with a message and no preview: not JSON, another app, format 3, format 2 without `academy`, an unknown card id, a card order that contradicts the cards, the theatre past its scenes, a coordinate off the map.
  - A file of 16,000,001 bytes is refused unread.
  - Cancelling the file choice, closing the preview, and declining the native confirmation (which named what would be removed) each changed nothing.
- **F. Faults and recovery.** Storage's own `setItem` was replaced in the page and always put back in a `finally`.
  - Academy write refused mid-restore: exact rollback of every slot, an honest message, and not blocked.
  - Rollback refused too: back on the title, the record kept, the Academy and New game disabled, "needs recovery" said. After a reload with working storage, every slot was recovered exactly.
  - A hand-written 6-slot interruption recovers on reload, the Academy included.
  - An old 5-slot record still recovers and leaves the Academy alone.
  - An unordered record is refused and kept, with the Academy and New game disabled.
  - The playtest answers were never touched.
- No console or page errors in any of the four profiles.

### `tests/backup-unit.js` (Node VM, the real engine; not a browser)

- **Export:**
  - An Academy-only export is format 2 and holds the Academy exactly as stored.
  - The stored Academy is exported while a campaign is the active game.
  - An open Academy dialogue exports its checkpoint exactly as `save()` writes it.
  - Downloading changes no storage and no live state.
- **Restore and versions:**
  - The Academy-only restore works in an empty profile, and `loadAcademy` returns every card once.
  - A v0.7.0-shape state (no `ac.done`) and a part-way state both round-trip exactly.
  - Combined six-part restore, byte-exact.
  - Legal states for **all eight missions** in the campaign, backup-copy and replay slots pass.
- **Refused in campaign slots:** Academy states in the campaign, backup-copy, replay and mission-start slots, and campaign mission 9.
- **Format 1:**
  - The preview says "kept", and restoring leaves the Academy bytes identical.
  - A fresh profile gets no Academy.
  - A format 1 file with an `academy` field is refused; the original "campaign or replay" rule still holds.
- **Format 2 with `academy: null`:** the preview says "remove", and the Academy is removed.
- **46 invalid Academy files:** refused with no storage write.
- **Unreadable Academy on the device** (not JSON, or an unknown card): no download, the honest message, nothing changed.
- **Faults:**
  - Each of these gives an exact rollback of every slot: refused writes at the rollback record, the Academy replacement, a later replacement after earlier writes, deleting a slot the backup lacks, and a tampered read-back.
  - Simulated page loads (`boot()`, the real startup code on the same storage) recover a 6-slot and an old 5-slot interruption.
  - Six malformed records (unordered, unrelated target, seven rows, four rows, a number value, not rows) are refused and kept. Academy and campaign saves are refused while they wait.
  - A recovery that fails at startup keeps Academy and campaign saves refused, even after a settings change. The next load with working storage recovers.
  - A restore whose rollback also fails blocks Academy saves until the next load recovers.
- **Mutation check:** 7 of 8 deliberate breakages caught:
  - export without the Academy;
  - restore skipping the Academy slot;
  - recovery knowing only five slots;
  - the bench limit removed;
  - rollback rewriting unchanged slots;
  - format 1 touching the Academy;
  - an unreadable Academy silently left out.

  Not caught: removing the card-order uniqueness check. It is redundant: a repeated card always leaves an earned card missing from the order, which the agreement check refuses.

### Changed test assertions

`tests/academy.py` used to check that Settings in the Academy says its progress is "not yet included" in backups. The rule changed, so it now checks "included in save backups". Added assertions:
- `academy.py`: a backup made after real play holds the played Academy exactly as stored, with the genuine campaign.
- `theatre.py`: a backup after playing all four theatre scenes passes and holds theatre progress 4.

## Screenshots inspected (Chromium, iPhone SE)

- Settings in the Academy (the new wording).
- The restore preview of an Academy-only file in a fresh profile.
- The preview of the real format 1 file in a profile with Academy progress.

Every part's status is in words, not colour. The text wraps without sideways scrolling. With six parts the Restore button sits below the fold, in the panel's normal scroll.

## Not tested / limitations

- **No real iPhone or Safari:**
  - downloading a file on iOS (Save to Files), the file picker on iOS and iOS's native confirmation were not seen;
  - the download message only says the download was requested, because a browser test cannot prove the file reached safe storage.
- The fixture states stand in for long Academy play. Genuine played states were checked through `academy.py` (every bench, three lantern finds) and `theatre.py` (all four scenes); both pass the backup check.
- The v0.7.0 save shape was tested as a constructed state (`acNew()` without `done`), not as a file saved by the v0.7.0 build.
- Play time (`tm`) keeps counting while a menu is open, so live-versus-stored comparisons during play ignore it; stored-versus-restored comparisons include it.
- If the campaign on a device fails the backup check, no backup is made at all, Academy included, with the general message. This was already true of v0.7.3 for campaigns.
- Not rerun here: the long full-campaign run, mission routes, the theatre layout test, keyboard variants and random play. They exercise code v0.7.4 did not change, and their v0.7.3 credit stands for v0.7.3 only.

## Ready for

The Master's review of v0.7.4. Jason's separate physical iPhone playtest of the theatre is unchanged and still pending; it uses the v0.7.3 preview.
