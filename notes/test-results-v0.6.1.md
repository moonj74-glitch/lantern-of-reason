# Test results, v0.6.1 (test receipt)

**Build tested:** `dist/lantern-of-reason/index.html`
- sha256 `c2e57ad2b2b40f918a0c5ab4e6df166ff3e838eb0ad7f9d25d8d05cd659f89c7`
- game source commit `e44305d`

**What v0.6.1 is:** v0.6.0 plus (1) a graphics polish (ground variation, wall shadows, vignette) and (2) a failed-save notice, which is Claude's own patch. It is NOT the LR-PLANv11 candidate (`57c0ec1f…`): that code, the replay-exit changes and section 6 were never supplied to this session and are NOT integrated. The v0.6.0 notes below about missions, reference answers and Mission 1 parity still apply unchanged, because the full suite was rerun.

Every run below used one frozen copy of that file (`LR_BUILD`), so a rebuild couldn't change what was tested. The run finished on 2026-11-01.

**Engine:** Chromium 141.0.7390.37 through Playwright 1.56.0 (Python), with Node 22.22.0 for the static checks. Devices are Playwright's emulations of iPhone 13, iPhone SE, iPad Mini and a 1280×800 desktop. That is not real hardware.

## Summary

| Result | Count |
|---|---|
| **Passed** | 75 browser runs (74 from v0.6.0 plus `savefail.py`), plus `check_content.js` and the two static compatibility checks |
| **Failed** | 0 |
| **Interrupted** | 0 |
| **NOT RUN** | see the list below |

**Coverage:**
- Campaign transitions: `campaign.py` plays all eight hand-offs in one game, with reloads. Each mission's `T` test uses the real hand-off from the previous end screen.
- Endings: every mission's A, B and C routes reach different endings.
- Saves and reloads.
- Old saves: `replay.py O` loads a save written by the frozen v0.5.0 build.
- Touch: `touch.py`.
- Randomized reload runs: 10 seeds, up to 13 reloads each.
- Viewports: iPhone 13, iPhone SE, iPad Mini and desktop.

## Results by test

Passed: 75 · Failed: 0 · Interrupted: 0

### Passed (75)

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
| `monkey.py 51 2500 1` | seed 51 device iPhone SE steps 1746 reloads 13 click-races 0 2537s mission=3 ending=blamed m1ending=divided proposal=None rec=None ruling=None finding |
| `monkey.py 52 2500 3` | seed 52 device iPad Mini steps 1294 reloads 13 click-races 0 1290s mission=4 ending=stands m1ending=careful proposal=None rec=None ruling=None finding |
| `monkey.py 53 2500 4` | seed 53 device iPhone SE steps 1348 reloads 9 click-races 0 1049s mission=6 ending=clamor m1ending=careful proposal=None rec=None ruling=None finding= |
| `monkey.py 54 2500 5` | seed 54 device iPhone SE steps 1548 reloads 13 click-races 0 1302s mission=7 ending=deadlock m1ending=divided proposal=None rec=None ruling=None findi |
| `monkey.py 55 2500 6` | seed 55 device iPhone 13 steps 520 reloads 6 click-races 0 589s mission=6 ending=clamor m1ending=long proposal=None rec=None ruling=None finding=clamo |
| `monkey.py 56 2500 7` | seed 56 device iPhone 13 steps 782 reloads 13 click-races 0 565s mission=7 ending=deadlock m1ending=clear proposal=None rec=None ruling=None finding=d |
| `monkey.py 57 2500 8` | seed 57 device iPhone 13 steps 289 reloads 4 click-races 0 310s mission=8 ending=old m1ending=divided proposal=None rec=None ruling=None finding=old d |
| `monkey.py 58 2500 2` | seed 58 device iPhone SE steps 1170 reloads 13 click-races 0 1311s mission=2 ending=stopgap m1ending=divided proposal=None rec=hale ruling=filters fin |
| `monkey.py 59 2500 7` | seed 59 device iPhone SE steps 1083 reloads 13 click-races 1 622s mission=8 ending=old m1ending=divided proposal=None rec=None ruling=None finding=old |
| `monkey.py 60 2500 6` | seed 60 device iPad Mini steps 1241 reloads 13 click-races 0 1379s mission=8 ending=old m1ending=clear proposal=None rec=None ruling=None finding=old  |
| `oldsafari.py desktop` |  |
| `oldsafari.py iPad Mini` |  |
| `oldsafari.py iPhone 13` |  |
| `oldsafari.py iPhone SE` |  |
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
| `savefail.py` |  |
| `smoke.py` |  |
| `touch.py` |  |

### Failed (0)

None.

### Interrupted (counted as not passed) (0)

None.


## What the new v0.6.0 tests check

| Test | Checks |
|---|---|
| `replay.py R` | **The campaign side:** a campaign reaches Mission 4 through the real Mission 3 hand-off. The title names the mission, and the replay menu lists Mission 3 with its campaign ending. A mission with no snapshot is listed as not replayable. **The replay itself:** it starts from Mission 3's entry state: the same record of Missions 1–2, the same notebook, no Mission 3 finding. It is labelled in the intro and in a HUD tag. **Leaving and reloading:** early exit, a reload, a second reload mid-replay, and completion with a different ending. The end screen is labelled, has no hand-off, and keeps its playtest answers apart. A reload on the finished replay shows its ending again; Back to the title ends it. **Campaign storage:** the campaign save, its backup, the mission-entry snapshots and the campaign's playtest answers are byte-identical after entry, after early exit and after completion. The campaign then continues in Mission 4 as it was left. |
| `replay.py F` | The final screen lists all eight endings. A replay of Mission 8 that reaches a different ending labels its record as the replay's, and leaves the campaign untouched. |
| `replay.py O` | A save written by the frozen v0.5.0 build (`ca7af818…`) continues in v0.6.0 and is named on the title. Its finished missions are listed as not replayable. The notebook groups old notes by mission. The next hand-off takes a snapshot. |
| `hintwalk.py 1…8` | Plays each mission by following only Oren's hints, on iPhone 13, iPhone SE, iPad Mini and desktop (two missions each). Movement is the game's own tap-to-walk pathing over the live map, and its real collision code. Doors and locks count as walls until their puzzles are solved, and puzzles are solved in place. Checked at every step: the hint names a place; that place exists; legal movement reaches it from where the player stands; following it makes progress, with no hint followed 5 times without change. At the end everything on the map is reachable. Mission 1 includes the ledger (opened from the journal), the waterworks lock and the station map. |
| `mission2.py P` | The hearing's prerequisite, in two games (guild bid first, then Marrow's first). With neither bid, then one bid, then a reload between bids, Tessaly won't open the hearing and Oren keeps pointing at the court board. With both bids she offers it, Oren's scene about the bids plays, Oren moves on, and nothing opens by itself. The actual Mission 1 transition is `mission2.py T`. |
| `a11y.py S` | **Structure:** one polite live region, the dialogue box not itself live, and pop-ups marked as labelled dialogs. **Announcing:** intro pages are announced. A line is announced whole while it is still typing on screen, and no line is announced in pieces. There is no more than one announcement per line shown, plus notices. **What's never announced:** Looking-back explanations and hidden things. **Labels and events:** Oren's marker has a visible text tag and is announced once. The trust lamps, the Talk button ("Talk to Fenn") and the Journal pop-up are labelled. A solved puzzle is announced. No screen reader is run. |
| `oldsafari.py` (4 viewports) | A simulation, not Safari. The CSS has `inset`, flexbox `gap` and `:focus-visible` removed, and its `@supports not (inset: 0)` fallback applied. Full-screen layers still cover the screen, title buttons and dialogue choices keep their spacing, pop-ups fit with their close button, the end screen scrolls to its buttons, and nothing scrolls sideways. The same check fails on v0.5.0's CSS, where the end screen couldn't scroll to "Go on to Mission N". |
| `check_content.js` (extended) | Everything from v0.5.0, plus: the engine's ending-title table matches every mission's end screen; any state-dependent evidence tier is valid; and GPT's reference answers come out of the evaluators themselves. The reference answers are: "only if" and "if" truth tables; both clerks answer No; empty classes; 600 ÷ 5 + 40 = 160 in the year-book; and 9 of 108 = 8⅓%. Each check was mutation-tested: breaking the evaluator made it fail. |

## Static compatibility check (Safari / iOS 13 and later)

Run on the frozen build's own JS and CSS. Data: caniuse-lite 1.0.30001817. Target: `safari >= 13, ios_saf >= 13`.

- **JavaScript:** eslint 8.57.1 with eslint-plugin-compat 4.2.0, parsing as ES2019. **0 errors.** The checker was shown to catch known gaps: `structuredClone`, `ResizeObserver` and optional chaining all failed it. The plugin checks the APIs in its own database, not every API.
- **CSS:** doiuse 6.0.6. Every flag, with what was done:

| Flag | Effect | Status |
|---|---|---|
| `css-logical-props` (`inset`) | before Safari 14.1, `inset` is ignored | fixed: `top/right/bottom/left` set beside every `inset` |
| `flexbox-gap` | before 14.1, no gaps between flex items | fixed: margins in `@supports not (inset: 0)` |
| `css-focus-visible` | before 15.4, ignored | fixed: kept in its own rule, so it no longer cancels the hover rule |
| `css-math-functions` | `clamp()` before 13.1 | not used; only `min()`, which works from 11.1 |
| `pointer` | pointer events partial on iOS 13.0–13.1 | the stated floor |
| `css-overscroll-behavior`, `css-overflow`, `css-gradients`, `css-touch-action`, `css3-cursors` | partial or unsupported | cosmetic only, nothing breaks |

**Compatibility claims, exactly:** the JS and CSS were checked statically against caniuse data for Safari and iOS 13 and later. Rendering was checked only in Chromium 141, plus the simulation above. No Safari or WebKit build ran.

## Randomized tester and seed 56

From v0.6.0 the tester sometimes does what Oren suggests: more often late in a run, as a player who asks Oren would. It writes its path to `tests/shots/monkey-SEED.trace.json`, so seeds 51–60 here take different paths from v0.5.0's runs of the same seeds.

**Seed 56 (v0.5.0 report, kept as it was):**
- In v0.5.0 it exceeded its 2,500-step budget once: it restarted a new game, finished Mission 1 and ran out of steps in Mission 2.
- Later runs did not reproduce the original path.
- The original path was never recorded (the tester didn't record paths then), so it can't be replayed exactly.

**This session:**
- Seed 56 was run again on the frozen v0.5.0 build, with the original v0.5.0 tester from commit `7d68a63`. It passed: 1,467 steps, 13 reloads, reaching Mission 2's ending Sand and Hope. That is a different path from the original failure, as before.
- Seed 56 on v0.6.0, with the current tester, passed: 782 steps, Mission 7.
- **Seed 56 is not called fixed.** Its original failure is unexplained beyond the v0.5.0 analysis, which found the tester most likely never read both Mission 2 bids.
- Separately, `mission2.py P` now shows that the hearing opens exactly when both bids are read, and that Oren points at the court board until then.

## Test expectations changed in v0.6.0 (and why)

- **The "See your ending" label.** The Continue button now names the mission, so exact-label checks became "starts with, and names Mission N". This is the intended UI change. Files: `mission2.py`–`mission8.py` T, `campaign.py`, `resume.py`, `monkey.py`.
- **Ines's question in Mission 6.** The right answer's choice id is now `none`, not `no`, so the engine no longer always lists it last. The answer itself is the same. Files: `mission6.py`, `campaign.py`.
- **The Mission 7 loan.** "Owes the guilds a hundred and sixty-five" is now "must repay a hundred and sixty-five". The epilogue used to count a year's interest by midwinter. File: `mission7.py` B.
- **The campaign count.** It is now in words ("all seven earlier missions", "none of the seven"). Files: `mission8.py`, `campaign.py`.
- No other expectation changed.
- One reasoning rule did change: Eudora's relayed account is now partial. `mission6.py` C still reaches its ending, Smoke, because a contradiction the Inquiry has noted keeps it from defaulting to blaming the Clamor.

## v0.6.1 additions

| Test | Checks |
|---|---|
| `savefail.py` | `localStorage.setItem` is made to throw mid-game: one visible notice, announced once; no second notice while it keeps failing; a notice when saving works again; the campaign saved after recovery includes the progress made while storage failed; no page errors. Mutation-checked: removing the report makes it fail (4 failed checks). |
| Graphics | Screenshots before and after on iPhone 13 emulation (Lowmarket, Temple). No automated visual test; the 75 runs show nothing broke. |

## NOT RUN

- No real iPhone, iPad or Android device.
- No Safari or WebKit. The browser isn't installed in this environment, and installing browsers isn't allowed here.
- No screen reader (VoiceOver, TalkBack). `a11y.py S` checks the markup and the announcement log only.
- No measured play time. Tests run with instant text.
- No direct read of the three source pages GPT named. The environment's network policy blocked onlinestatbook.com, www.archives.gov and iep.utm.edu; they were checked through search summaries (see `sources.md`).
- LR-PLANv11 items: HUB's two save replacements, the replay-exit changes and section 6 (code never supplied).
- No independent review of v0.4.0–v0.6.1 yet. The four self-checks are Claude's, not independent.

## Remaining defects and limits

- None known that block play.
- **Cosmetic on old Safari:** before 15.4 there is no hover or focus-visible styling; before 16 there is no overscroll containment.
- **Mission 1 hints:** for v0.2.2 parity they were not reworded. Two name a method rather than a place ("ask what the sick have in common", "what about the people who aren't sick?"). Left for GPT's judgment.
- **Nice-to-haves left for later:** see CLAUDE.md, under Later.
