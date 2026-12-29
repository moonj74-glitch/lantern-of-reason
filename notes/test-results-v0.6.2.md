# Test results, v0.6.2 (LR-PLANv11 integration, Claude's implementation)

**Build tested:** `dist/lantern-of-reason/index.html`
- sha256 `1523bd9aa66475428fc1bd2dbd852caa6df0faa94d491da38006a4d6a6e99053`
- game source commit `f2495d5` (v0.6.1 was delivered with different contents, so this is v0.6.2)
- Test environment: Chromium 141.0.7390.37 via Playwright 1.56.0 (Python), Node 22.22.0. Viewports: iPhone 13, iPhone SE, iPad Mini and a 1280×800 desktop, all emulated. Run on a frozen copy (`LR_BUILD`). Finished 2026-11-02.

## What v0.6.2 integrates, and what it does not

**Written by Claude from the LR-PLANv11 handoff text (the handoff supplied the code this time):**
- **Replacement 1 (`save`)**, as retained, extended per section 6: `save(explicit)` returns success, no-state is a successful no-op with no writes, and a failed explicit attempt warns exactly once.
- **Replacement 2** (Settings Save and return), exactly as supplied.
- **Replay exit:** `lsDel` returns true or false; Settings End this replay and the finished-replay Back to the title are gated on it, exactly as supplied.
- **Section 6 A–F:**
  - **A, independent failure episodes** (`SAVEFAIL`: campaign, replay, backup), each tied to its run. Only the same slot's success clears it. One warning per unresolved episode, one per explicit failed attempt. The backup notice never hides a primary failure.
  - **B, backup-only failure:** reported separately ("progress is saved, but the backup copy could not be updated"). No backup is claimed when none was attempted.
  - **C, malformed checkpoint:** a malformed checkpoint is caught before any storage write, with no fallback to live state, and is retryable.
  - **D, Settings status line** that updates while Settings is open.
  - **E, Save and return:** a failure keeps the Settings modal, the live state and the dialogue.
  - **F, neutral snapshot wording.**
- **Section 7:** saved games are validated as detached data before adoption (schema, mission, map, resume node, collections, replay marker). Legacy v1 saves without mission, history or purse still load. Absent and unreadable saves are told apart (an unreadable one shows a title note). A choice takes effect once per view: duplicate delivery and stale buttons do nothing.
- **Section 3 content:**
  - Mission 3: Sallow's presence is no longer a "counterexample"; the night register shows his rule is unsupported and doesn't single Ione out. The key register stays partial.
  - Mission 6: the Warden's board rejects accounts only against explicit observations. Lightning and the weather are removed; "heat blows glass outward" is gone; accident and deliberate fire need not be the only accounts that fit. Eudora withdraws unearned certainty without clearing the Clamor. Late ink dates the writing, not the event.
  - Notebook: Mission 5 counts in sour loaves throughout; Mission 6 teaches that a shared interest can affect reliability without making sources dependent, with a new pair on Ione's board.

**NOT integrated, because it was not in the handoff:**
- HUB's in-memory candidate itself (`57c0ec1f…`) and its 20 Node VM checks. Claude implemented the described behaviour independently, so those hashes do not describe this build.
- The evidence from HUB's 37 Edge checks does not carry over; Claude's own tests cover replay exit.
- A direct browser test of a malformed `D.ck.json` (C above) is **NOT RUN**: the checkpoint can't be reached through any existing hook, and the handoff forbids adding production hooks for tests. The circular-state serialization failure was tested instead.
- WebKit/Safari, real devices, screen readers and measured play time are **NOT RUN**.

## Summary

| Result | Count |
|---|---|
| Passed | 78 browser runs, plus `check_content.js` and the two static compatibility checks |
| Failed | 0 |
| Interrupted | 0 |

## Results by test

Passed: 78 · Failed: 0 · Interrupted: 0

### Passed (78)

| Test | Note |
|---|---|
| `a11y.py K` |  |
| `a11y.py N` |  |
| `a11y.py S` |  |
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
| `monkey.py 51 2500 1` | seed 51 device iPhone SE steps 1546 reloads 13 click-races 0 2247s mission=1 ending=divided m1ending=None proposal=cautious rec=None ruling=None findi |
| `monkey.py 52 2500 3` | seed 52 device iPad Mini steps 1547 reloads 13 click-races 0 1247s mission=5 ending=banned m1ending=careful proposal=None rec=None ruling=None finding |
| `monkey.py 53 2500 4` | seed 53 device iPhone SE steps 1535 reloads 13 click-races 0 1231s mission=6 ending=clamor m1ending=careful proposal=None rec=None ruling=None finding |
| `monkey.py 54 2500 5` | seed 54 device iPhone SE steps 1057 reloads 11 click-races 0 871s mission=5 ending=banned m1ending=divided proposal=None rec=None ruling=None finding= |
| `monkey.py 55 2500 6` | seed 55 device iPhone 13 steps 1200 reloads 13 click-races 0 1167s mission=8 ending=split m1ending=long proposal=None rec=None ruling=None finding=spl |
| `monkey.py 56 2500 7` | seed 56 device iPhone 13 steps 951 reloads 13 click-races 1 701s mission=8 ending=old m1ending=clear proposal=None rec=None ruling=None finding=old do |
| `monkey.py 57 2500 8` | seed 57 device iPhone 13 steps 284 reloads 4 click-races 0 305s mission=8 ending=split m1ending=divided proposal=None rec=None ruling=None finding=spl |
| `monkey.py 58 2500 2` | seed 58 device iPhone SE steps 1384 reloads 13 click-races 0 1222s mission=4 ending=stands m1ending=divided proposal=None rec=None ruling=None finding |
| `monkey.py 59 2500 7` | seed 59 device iPhone SE steps 1085 reloads 13 click-races 1 613s mission=8 ending=split m1ending=divided proposal=None rec=None ruling=None finding=s |
| `monkey.py 60 2500 6` | seed 60 device iPad Mini steps 832 reloads 10 click-races 1 1014s mission=6 ending=clamor m1ending=clear proposal=None rec=None ruling=None finding=cl |
| `oldsafari.py desktop` |  |
| `oldsafari.py iPad Mini` |  |
| `oldsafari.py iPhone 13` |  |
| `oldsafari.py iPhone SE` |  |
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


## New targeted regressions (v0.6.2)

| Test | Checks |
|---|---|
| `persist.py S` | Campaign primary failure announced once, with the open Settings status updating; repeats in one episode do not warn again; a successful Settings write doesn't clear a failure; Save and return fails with the world, Settings modal and state kept and warns once per attempt; closing Settings continues play; recovery announced once; retry completes and the stored game is intact; a new failure after recovery starts a new episode; a circular state is a reported failure that recovers; backup-only failure; combined failure reports the primary only; primary recovery doesn't clear a failing backup. Mutation-checked: removing the explicit-warning rule fails it. |
| `persist.py R` | Settings End this replay and the finished replay's Back to the title: failure keeps the state, screen and modal and announces the error; retry removes RKEY, sets S null and shows the title; no autosave or lifecycle event recreates RKEY; the replay Continue is absent after cleanup, also after reload; campaign storage bytes and existence unchanged throughout. |
| `persist.py C` | Unsupported schema, nonexistent mission, invalid map, malformed collections, a missing resume node, a replay marker in the campaign slot and missing flags are each refused with the stored bytes unchanged and a title note; absent storage shows no note; a bad primary falls back to a good backup; a legacy v1 save loads. |
| `persist.py M` | For all eight missions with the retained actions (fenn.start>trace, m2.board>guild, m3.wyn.hub>records, m4.quist.hub>orders, m5.garrow.hub>board, m6.mabry.hub>when, m7.tamsin.1>stake, m8.hale.1>why): the node and enabled choice are asserted; one activation vs duplicate delivery gives the same canonical state; a stale button does nothing; a reload at the checkpoint followed by one action equals the uninterrupted reference. Mutation-checked: without the per-view guard it fails. |
| `check_content.js` (extended) | Hand-worked expectations for Mission 6's sources (independent iff the origins differ; a shared interest alone is not dependence) and fits boards (no weather exclusion; only the accident and the deliberate fire fit; no general rule about heat and glass); Mission 3 text no longer treats Sallow's presence as disproof. Mutation-checked. |

Earlier checks retained: GPT's reference answers (only-if/if tables, the two clerks, empty classes, 600/5+40=160, 9/108), Mission 1 parity, Mission 2 bids (neither, each alone, both, reload between, the actual Mission 1 handoff: `mission2.py P` and `T`), the campaign through all eight handoffs, legal-reachability hint walks on four viewports, and the simulated old-Safari layout.

## Seed 56
Not reproduced, not fixed. The original path was never recorded. Seed 56 passed again in this run on a different path (`monkey.py 56 2500 7`).

## Remaining defects and limits
- None known that block play.
- The Mission 1 hints still name a method in two places (kept for v0.2.2 parity).
- The snapshot-write failure (`NKEY`) is silent apart from the neutral replay-menu wording.
- The nice-to-haves in CLAUDE.md (Later).
