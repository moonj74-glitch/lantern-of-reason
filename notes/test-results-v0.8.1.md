# Test results, v0.8.1 (the Keystone Arch)

**Build tested:** `dist/lantern-of-reason/index.html`
- sha256 `cb3c2369480a6eb14e79fd5b2731ad929c773873d99d7ee626760e580bcf5914`
- Branch `claude/lantern-v081-arch`, from `claude/lantern-v080-bridge` at `1bda858`. Game source commit `bcba192`; later commits change only notes and `CLAUDE.md`.
- Not merged, not deployed. `main`, the earlier branches, the preview sites, Netlify and the v0.6.6 rollback were not touched.
- Environment, 2026-11-16: a new cloud container with Chromium 153 through Playwright 1.63.0 (Python) and Node 22. v0.8.0 and earlier were tested on Chromium 141 with Playwright 1.56.0. Frozen copy of the build (`LR_BUILD`). Emulated iPhone SE, iPhone 13 and iPad Mini, plus a 1280×800 desktop. **No real iPhone, iPad or Safari.**

## Why

Jason, 2026-11-15: "if you can improve this in any way, please do now." The next step in his approved plan (2026-11-13) was the second toy: premises and conclusions as an arch.

**About the rebuild:** the arch was first built on 2026-11-15. Its test suite was nearly finished when the container was replaced, and that work had not yet been committed, so it was lost. On 2026-11-16 it was rebuilt from v0.8.0 using the code kept in the conversation, in its final form. It was committed and pushed straight away (`bcba192`), and every result below comes from the rebuilt code.

## What changed

- **The Keystone Arch** replaces the "Premises and conclusions" worksheet, the first bench in the Argument Workshop.
  - The sentences are numbered stones; buttons under the stage show their words.
  - **Picking the keystone.** The player picks the conclusion as the keystone. The right stone goes up and the arch is built around it. A wrong one wobbles at the top, falls back, and is explained.
  - **Pulling stones.** The player then pulls each other stone and says first what will happen:
    - "The arch sags": for a premise. The arch sags and cracks while the stone is out, then Mira puts it back.
    - "Nothing moves": for a remark. The stone comes out, the arch closes up without it, and it is set aside as a planter.
  - A wrong guess is played out and explained, never refused.
- **Teaching order:**
  - Arch 1 (the bakery): Mira sets the keystone and pulls one premise, then hands over.
  - Arch 2 (the garden): the keystone is set for you.
  - Arch 3 (the harbor): find the keystone yourself; help after one miss.
  - Arch 4 (the pier): the remark comes first and the conclusion second; help only after two misses.
- **The same bench underneath:** id `argument`, four steps, the same skill and card. Saves and backups are unchanged.
  - The arguments and sentence roles are the old bench's.
  - The bakery's sentences gained explanations: the old bench only demonstrated them, so they had none.
- **Positions never give a role away:** premises alternate between the two sides, remarks join a side at a seeded place, and each side's order is shuffled.
- **Leave** goes back to the Workshop's list, as with any bench.
- Version 0.8.1. One test-only hook: `window.__LR.arch()`.

**Unchanged:** `content.js`, `mission2-8.js` and `build.py` (the eight adventures), the other benches, the bridge, the theatre, cards, saves and storage keys.

## Summary

| Result | Count |
|---|---|
| Passed | 90 of 90 runs on the frozen build: 84 browser runs and 6 non-browser checks |
| Failed | 0 |
| Interrupted | 0 |

## What ran

- **`tests/arch.py` (new):** 31 checks each at iPhone 13 and iPhone SE (touch taps), desktop (mouse) and keyboard only. Each run covers:
  - the demonstration, with the stones locked while it runs, then your turn;
  - a wrong guess on the remark, played out and explained;
  - a premise pulled: the arch sags while it is out, then the stone goes back;
  - help that fades, and a wrong keystone that wobbles back with its explanation;
  - Leave back to the Workshop's list, which keeps your place; coming back; a reload;
  - all four arches, every stage earned, the card given once;
  - replay with no second card;
  - the campaign's storage unchanged, a backup that passes the backup check, and announcements in words. No page errors.
- **Layout, measured in the same runs** (4 moments per size, 0 problems): the stage, the first stone, both choices, the explanation, the lesson and Next are fully on screen and uncovered, and the panel never scrolls.

  | Device | Stage height |
  |---|---|
  | iPhone SE | 114 px |
  | iPhone 13 | 133–193 px |
  | Desktop | 160–232 px |

- **`tests/academy.py`** (66 checks) and **`academy.py K`** (67):
  - The first bench opens the arch; Mira demonstrates, and you pull the remark and test the rest.
  - Leaving between arches keeps your place, and coming back resumes at arch 2.
  - Every other bench is played as before.
- **`tests/academy_content.js`:**
  - Every arch explanation ends on its own role: ": a premise", ": a remark" or ": the conclusion".
  - Every arch has a remark and at least two premises.
  - The demonstration pulls a premise, so the remark is left for the player.
  - With help, the keystone is set for you.
  - `--mutate`: 31 deliberate mistakes, all caught (5 for the arch).
- **Everything else, unchanged and passing on the frozen build:**
  - the bridge (`bridge.py` 13, SE, desktop, K);
  - the theatre (`theatre.py` touch and K, `theatre_layout.py`);
  - `academy_backup.py`;
  - Mission 1: `regress.py`, `route_a.py`, `routes.py` B C D E F G O P W, `resume.py`, `touch.py`, `smoke.py`, `controls.py`, `paging.py`;
  - missions: `mission2.py` A B C H P T; `mission3.py`–`mission6.py` A B C T; `mission7.py` A B C D T; `mission8.py` A B C T; `campaign.py` (all eight hand-offs);
  - saves, replays and backups: `persist.py` S R C M; `replay.py` R F; `backup_browser.py`;
  - accessibility and devices: `a11y.py` N K S; `oldsafari.py` on four viewports; `hintwalk.py` 1–8;
  - Node: `check_content.js`, `backup-unit.js` (350 checks).
- **Static compatibility (Safari / iOS 13+):** rebuilt in the new container with eslint 8.57.1, eslint-plugin-compat 4.2.0, doiuse 6.0.6 and caniuse-lite 1.0.30001826 (was 1.0.30001817).
  - The checker was calibrated first: it flagged both features in a probe file using two known-unsupported APIs.
  - JavaScript: 0 errors.
  - CSS: the same 13 features as v0.8.0, nothing new.

## Changed test assertions (the rules changed, so the tests did)

`academy.py` played the old worksheet: tagging sentences, a remark labelled "Neither" in the demonstration, and an explanation that appeared only after a second wrong mark. It now plays the arch: Mira's demonstration, pulling the remark, and every stone explained as it is pulled. Leaving and resuming are checked between arches.

## Screenshots inspected (Chromium, iPhone 13 and iPhone SE)

All screenshots were taken on 2026-11-15, before the container was replaced:
- the Workshop entry and Mira's demonstration;
- your turn, and a stone picked;
- a remark coming out, and a premise pulled with the arch sagging and cracked;
- the finished arch with its lesson;
- the guided arch, and a wrong keystone wobbling.

Changes made after looking:
- The first arch drawing left a hole and a floating keystone when a remark came out. It was redrawn as wedge stones, and the arch now closes up.
- The sag was too slight to read, so it was made deeper.
- The end screen now shows only the lesson.
- On iPhone SE an explanation hid the first stone, so the list now scrolls back to the top and Mira's line steps aside.

## Bugs the tests found during building (fixed before this build)

- The demonstration unlocked the stones between setting the keystone and pulling its stone. The nested animation also cancelled the demonstration around it.
- Leave dropped the player out of the Workshop. It now goes back to the Workshop's list.

## Not tested / limitations

- **No real iPhone or Safari**, no finger on glass, sound not heard, and no screen reader.
- **Whether it is fun** is Jason's to judge.
- The arch is played by tapping buttons under the stage; the stones on the stage can't be tapped or dragged.
- Not rerun here:
  - `replay.py O`, which needs the frozen v0.5.0 build, lost with the old container;
  - random play (seeds 51–60): the campaign files are unchanged.
- Roles are authored, not computed: the checker verifies that each explanation agrees with its role, not that the role is right. The roles are the ones the earlier bench already used.

## Ready for

Jason's play of v0.8.1 on his phone (the arch, alongside the bridge and the theatre), and the Master's or GPT's review.
