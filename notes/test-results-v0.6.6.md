# Test results, v0.6.6 (presentation and touch polish)

**Build tested:** `dist/lantern-of-reason/index.html`
- sha256 `33c79f801ca08e37ace716f9277113a514e00852b2bd35ae4a3f5f27f79ac692`
- game source commit `94715a1` (`src/` and `build.py` unchanged after it)
- Test environment: Chromium 141 via Playwright 1.56.0 (Python), Node 22. Viewports: iPhone 13, iPhone SE, iPad Mini and a 1280×800 desktop, all emulated. Run on a frozen copy (`LR_BUILD`). Finished 2026-11-09. **No real iPhone, iPad or Safari.**

## What v0.6.6 changes

Presentation and touch only, from Jason's autonomous-session brief (VG AUTONOMYv1, 2026-11-08). **No mission text, puzzle, answer, evidence tier or save format changed** (`src/content.js` and `src/mission*.js` are identical to v0.6.5).
- Rounded cartoon people (blinking eyes, breathing, swinging arms, steps, hair styles from the look), with every pose cached as a bitmap at the screen's pixel scale.
- Speaker portraits in the dialogue box.
- The map drawn at the screen's own pixel density, capped near 8 million pixels. It used to be drawn at one pixel per unit and enlarged 2-4x without smoothing, which made it blocky.
- Softer floors, grass, walls and indoor stone; props and buildings in the same rounded, outlined style; the burned Academy as a ruin; warm light baked into maps.
- Ambient life (idle glances, motes, petals, dust at the feet), wavelets on all water, a brass lantern, a glowing hint marker, an illustrated intro.
- A smooth camera shared by drawing and tapping, a tap marker and a wall cross, and hold-and-drag steering.

## Performance (measured, not on a phone)

Chromium with CDP CPU throttling at 6x, `__LR.bench(60)`. Repeated runs vary by about 2x.
- Mission 1 square: about 1.5-3.8 ms a frame.
- Mission 8 hearing crowd: 1.8-5 ms a frame with the pose cache, against 58-92 ms drawing the same people directly.
- A map is built once, on entering it, in 0.1-0.4 s.
- The pose cache settles near 250 entries in the biggest crowd (cap 500).

## Summary

| Result | Count |
|---|---|
| Passed | 81 browser runs, plus `check_content.js`, `backup-unit.js` (215 checks) and the two static compatibility checks |
| Failed | 0 |
| Interrupted | 0 |

## Notes on this run

- **Two hand-off tests failed first and were rerun after a test-harness fix.** `mission5.py T` and `mission8.py T` failed in the first pass, both at the same harness line.
  - The harness checked "no dialogue open, not walking", then clicked Talk. If the walk arrived in between, the arrival opened the dialogue and hid the Talk button, so the click timed out.
  - Captured state at the failure: the player beside Tessaly, her first line just shown. The game behaved correctly.
  - `harness.py` now clicks only a visible Talk button and tolerates the dialogue opening during the click. Both tests then passed on the same frozen build.
  - Before the fix, while the main suite was also running, the test failed 4 times in 9 runs. Ten later runs passed: 5 with tracing switched on and 5 in parallel. A race this timing-dependent can't be proven gone by passing runs. The fix removes the race from the harness, and the captured state shows the game behaving correctly.
- **The randomized playtesters were rerun four at a time.** Seed 51 is slow, and the suite runs the testers in batches that wait for the slowest. Seed 51 was interrupted once and run again from the start; the result below is from the complete run.
- New test `controls.py` (emulated touch: tap marker, wall cross, drag steering, tapping a person while the camera is still following). Mutation-checked: an offset tap mapping and a disabled drag handler each make it fail.

## Results by test

Passed: 81 · Failed: 0 · Interrupted: 0

### Passed (81)

| Test | Note |
|---|---|
| `a11y.py K` |  |
| `a11y.py N` |  |
| `a11y.py S` |  |
| `backup browser.py` |  |
| `campaign.py` |  |
| `controls.py` |  |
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
| `monkey.py 51 2500 1` | seed 51 device iPhone SE steps 1750 reloads 13 click-races 1 2621s mission=3 ending=blamed m1ending=careful proposal=None rec=None ruling=None finding |
| `monkey.py 52 2500 3` | seed 52 device iPad Mini steps 1578 reloads 13 click-races 1 1710s mission=5 ending=banned m1ending=divided proposal=None rec=None ruling=None finding |
| `monkey.py 53 2500 4` | seed 53 device iPhone SE steps 1298 reloads 9 click-races 0 1079s mission=5 ending=banned m1ending=careful proposal=None rec=None ruling=None finding= |
| `monkey.py 54 2500 5` | seed 54 device iPhone SE steps 1223 reloads 13 click-races 0 1075s mission=5 ending=banned m1ending=divided proposal=None rec=None ruling=None finding |
| `monkey.py 55 2500 6` | seed 55 device iPhone 13 steps 535 reloads 8 click-races 0 527s mission=6 ending=clamor m1ending=long proposal=None rec=None ruling=None finding=clamo |
| `monkey.py 56 2500 7` | seed 56 device iPhone 13 steps 952 reloads 13 click-races 0 716s mission=8 ending=split m1ending=clear proposal=None rec=None ruling=None finding=spli |
| `monkey.py 57 2500 8` | seed 57 device iPhone 13 steps 284 reloads 4 click-races 0 322s mission=8 ending=split m1ending=divided proposal=None rec=None ruling=None finding=spl |
| `monkey.py 58 2500 2` | seed 58 device iPhone SE steps 1709 reloads 13 click-races 0 1562s mission=4 ending=stands m1ending=divided proposal=None rec=None ruling=None finding |
| `monkey.py 59 2500 7` | seed 59 device iPhone SE steps 1182 reloads 13 click-races 0 739s mission=8 ending=old m1ending=divided proposal=None rec=None ruling=None finding=old |
| `monkey.py 60 2500 6` | seed 60 device iPad Mini steps 1290 reloads 13 click-races 1 1611s mission=8 ending=split m1ending=careful proposal=None rec=None ruling=None finding= |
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

- WebKit/Safari, real iPhone or iPad, screen readers, measured play time, real-phone frame rates.
- An independent (GPT) review of v0.6.x.
