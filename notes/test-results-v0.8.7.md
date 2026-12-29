# Test results, v0.8.7 (the toys enter Mission 1's hearings)

**Build tested:** sha256 `709ccb2034c1aa05e93ace512c43c0a8f7de10979f804b1b5a2e838e9cc334a8`, branch `claude/lantern-v087-hearings` from v0.8.6. Not merged, pushed, packaged or deployed. Jason's Windows computer, 2026-11-24, Chromium headless shell 1255 via Playwright, `LR_CLICK_MS=20000`, at most two browsers at once. Every browser run used a frozen copy of the build, made-up saves only and its own fresh browser profile. No real iPhone or Safari.

## What it is

Step 3 of Jason's plan, approved on 2026-11-24 ("bring the new toys into the story's hearings and trim the reading, proved on Mission 1 first"):

- **Two optional toy beats.** At the harbor, after Gorran's accusation collapses and Oren crows that the Vessari must be innocent, the first choice is **Test Oren's argument**. At the hearing, after the lantern catches Amberly's "inspected" and "safe", it is **Test Amberly's argument** (two badges: "safe" as a sound handle, "safe" as clean water). Each opens one Cistern vessel in story mode: the rule is in the task line ("Imagine situations. One leaks if…"), so no Academy visit is needed. The player's first call (sealed or it leaks) picks one of the node's own old outcomes. A first "sealed" is played out: the leak is poured and explained. Then one character answers: Oren or Gorran at the harbor, Amberly or someone in the crowd at the hearing. The old choices stay beside the toy.
- **Exactly the old outcomes:** flags, notes and meters come from the old choice the call maps to; at `hear.4c` both calls carry the old `point` choice's crowd +3, and only the explanation differs.
- **Reading trimmed:** the 30 longest items in Mission 1 were cut by a fifth to a third (`RATES`, the shared one-in-five / one-in-thirty line, included), keeping every fact the evidence system and the arithmetic checks rely on. Mission 1 text measured 7,233 words in v0.8.6 and 7,171 now: the trims removed about 170 words; the four reaction lines and two hidden outcomes added back about 110.
- **The original is kept:** `archive/mission1-v0.8.6/content.js` is v0.8.6's `src/content.js` byte for byte (same sha256 as commit 8a6a5a8), with a README on restoring it. A content check of the restored file passes on the new engine.
- **ChatGPT's critique (`LR HEARINGS-PLANv1`)**, adopted: the toy is optional; the outcomes are exactly the old ones (the crowd penalty for a first "sealed" was dropped); situations are framed as imagined; a character reacts to the leak; the "safe" vessel uses two explicit meanings, so its leak is real. Not adopted yet (for Jason): measuring reading along real routes, and a later sealed story vessel so "it leaks" is not always the right call.

## Results

| Run | Result |
|---|---|
| `story_toys.py 13`, `SE`, `desktop` (new) | **passed**: both beats, both first calls, Back changes nothing, the rule line is visible on every size, the hidden outcomes stay hidden, the reactions play, Academy progress untouched, no page errors |
| `route_a.py`, `routes.py` B C E F G O P D W, `regress.py`, `resume.py`, `touch.py`, `smoke.py`, `hintwalk.py 1` | passed |
| `a11y.py N`, `K`, `S` | passed |
| `cistern.py 13`, `cistern.py SE`, `academy.py`, `academy.py K` | passed (after the bug fix below) |
| `campaign.py` (Missions 1–8 through the real hand-offs, with reloads) | passed |
| `replay.py R`, `F` | passed |
| `replay.py O` | not run: it loads a v0.5.0 build from a path on another computer (`final050/index.html`), which isn't on this PC |
| `check_content.js` | OK, 721 nodes, 15 logic doors, 2 story toys (new check: every pour's feedback starts with its computed verdict, one leak beside a hold and a won't-pour, calls map to this node's own choices, reactions exist; two mutations caught) |
| `backup-unit.js` | 355 checks passed |
| `academy_content.js --mutate` | 45 of 45 mutations caught |
| Static Safari 13 check | no compat problems; the same 13 CSS features as v0.8.5 |
| Rebuild | byte-identical to the tested build |

`story_toys`, `cistern`, `academy`, `route_a`, `smoke`, `hintwalk`, `campaign` and `replay` ran on the tested build. `routes.py` ran on the build just before the bug fix (they differ only in which argument slot `openCistern` reads). `regress`, `resume`, `touch` and `a11y` ran on an earlier v0.8.7 build without the four reaction lines and the fix; their plans never open a toy, so neither change is on their path.

## Bug found and fixed while testing

- The Workshop's bench dispatcher passes the step as `openCistern`'s 4th argument, where the story settings first went, so every Academy Cistern opened in story mode (no demonstration, a Back button). `cistern.py` caught it; the story settings are now the 5th argument.

## Test changes on purpose

- `harness.py`: a plan entry `TOY:leaky` / `TOY:sealed` plays a story toy.
- `hintwalk.py`: it takes the first unused choice, which is now the toy; it now plays an open story toy (calling "it leaks") instead of clicking under the panel.

## Not covered / limitations

- Nobody has played the beats. Jason should play Mission 1's harbor and hearing on his phone: does testing the argument feel like drama or like homework, and do the reactions land?
- The campaign plans use the old choices, so the toy beats are covered by `story_toys.py` and `hintwalk.py 1` only.
- Missions 2–8 are unchanged; carrying the toys there waits for Jason's verdict on Mission 1.
