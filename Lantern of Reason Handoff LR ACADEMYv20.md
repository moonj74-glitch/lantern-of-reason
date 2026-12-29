# Lantern of Reason — handoff to a programming chat on Jason's computer

LR ACADEMYv20

**To the receiving AI:** begin your first reply with `LR ACADEMYv20` and then `Received by: [your actual AI/service name]`. Then do the "First steps" in section 10 in that same reply. Don't change any game code until Jason gives you a task.

---

## 1. What we are building

**Lantern of Reason** is a free browser game for Jason Moon. It teaches basic logic, argumentation, philosophy and symbolic logic.

- **The story campaign:** eight missions, all built. A first-year philosophy student, the last one left at the burned Academy of Aster, investigates, argues and rebuilds across an island city.
- **Lantern Academy:** an explorable school offered first on the title screen, where the skills are learned. It is the current focus of development.
- **How it ships:** one self-contained HTML file. No accounts, no servers, no paid services, no dependencies at run time. It works offline and from a local folder.
- **Who plays it:** Jason plays on his iPhone. He is not a programmer, and he works on Windows.

**Roles:**
- Claude (you) implements.
- ChatGPT reviews the delivered builds independently: reasoning, facts and coverage. A review by another Claude agent is a self-check, never an "independent review".
- Jason relays handoffs and decides direction. He judges whether it is fun.

**Why the current work exists.** Jason played v0.6.6 on his iPhone. He liked the look but found it boring: the teaching was buried in reading and menus. On 2026-11-13 he said:

> "this was supposed to teach basic logic, argumentation, philosophy and symbolic logic but it needs work so fix it"

He then approved this five-step plan, to be done in order:

1. **The player's hands on something in the first 30 seconds.** Done in v0.8.0.
2. **Rebuild the worksheet benches as toys, one at a time,** on the Strawman Theatre's pattern.
   - Counterexamples as a bridge: **done**, v0.8.0, the Bridge of Always.
   - Premises and conclusions as an arch: **done**, v0.8.1, the Keystone Arch.
   - Validity as a leak to find: **next**.
   - Deduction as a real seating bench: the Deduction Hall.
   - Then the Symbolic Logic Forge (conditionals and truth tables), built the same way.
3. **Bring the toys into the story's hearings and trim reading.** Prove it on Mission 1 first, and only with Jason's go-ahead, because it changes protected mission content.
4. **Music and a livelier world.**
5. **A real iPhone and Safari run,** then one merged `main` and one play link before anyone else plays.

**No new missions, text, rooms or cards until the play itself is fun.**

---

## 2. Where everything is

**Repository:** private GitHub `moonj74-glitch/lantern-of-reason`.

**Current work:** branch `claude/lantern-v081-arch`.
- Tip `390c955`. The game source commit is `bcba192`; the later commits change only notes and `CLAUDE.md`.
- The working tree was clean when this handoff was written.

**Current version: v0.8.1** (2026-11-16), the Keystone Arch.
- Tested build sha256: `cb3c2369480a6eb14e79fd5b2731ad929c773873d99d7ee626760e580bcf5914`
- Not merged and not deployed.

**Branches** (each one builds on the one before):

| Branch | Tip | What it is |
|---|---|---|
| `main` | `bd4486d` | An older line: another session's security review (PRs 1–6), numbered 0.6.1–0.6.4 there. **Untouched. Merging is Jason's decision.** |
| `claude/lantern-v065-complete` | `0a8e8de` | v0.6.5: the two lines merged into one game. |
| `claude/lantern-v066-polish` | `7bab98b` | v0.6.6, the look and touch polish. **This is the working rollback; keep it.** |
| `claude/lantern-v070-academy` | `115ad67` | v0.7.0: the first playable Academy. |
| `claude/lantern-v071-academy` | `bd3d3b5` | v0.7.1: four bounded Academy improvements. |
| `claude/lantern-v072-academy` | `fc72148` | v0.7.2: the Strawman Theatre. |
| `claude/lantern-v073-academy` | `29b6c8c` | v0.7.3: the theatre fits a phone. |
| `claude/lantern-v074-academy-backups` | `3243ad4` | v0.7.4: Academy progress travels in backups (backup format 2). |
| `claude/lantern-v080-bridge` | `1bda858` | v0.8.0: the Bridge of Always, plus hands-on openings. |
| **`claude/lantern-v081-arch`** | **`390c955`** | **v0.8.1: the Keystone Arch. CURRENT.** |

There are also older GitHub branches: `feature/portable-progress-backups`, the `fix/*` branches and `security/netlify-response-headers`. They belong to the `main` line; leave them alone.

**Live and preview copies. Do not modify any of these:**
- **Netlify:** Jason publishes it himself by dragging the `lantern-of-reason` deploy folder onto his Netlify site. The site's address isn't recorded in the project; Jason knows it. **No AI deploys.**
- **ChatGPT-hosted frozen v0.7.0 playtest site:** never modify it.
- **Private v0.7.3 phone preview:** https://lantern-academy-v073-playtest.leanclover2.chatgpt.site/. Jason said "Keep it unchanged". It still has the old theatre opening.

**Delivered zips** (gitignored, so not in the repo):
- `Lantern of Reason v0.8.0.zip` and `Lantern of Reason v0.8.1.zip`. Each holds only the deploy folder `lantern-of-reason/` (`index.html` and `_headers`).
- These were in the cloud container, which will be reclaimed. Rebuild them from the branch when needed (section 3).

**The owner record is `CLAUDE.md`** at the repo root. It is long and detailed, and it is authoritative. Every rule, release and test result is there. **Read it in full before working.**

---

## 3. Setting it up on Jason's Windows computer

You need **Git**, **Python 3** and **Node.js** (any current LTS). You also need access to the private repository, through GitHub Desktop, `gh auth login`, or Git Credential Manager.

```powershell
git clone https://github.com/moonj74-glitch/lantern-of-reason.git
cd lantern-of-reason
git checkout claude/lantern-v081-arch
py build.py                      # writes dist\lantern-of-reason\index.html
start dist\lantern-of-reason\index.html
```

**Browser tests:** Python Playwright with Chromium.
- On his own computer, install normally: `py -m pip install playwright`, then `py -m playwright install chromium`.
- The rule "never run `playwright install`" applied only to the cloud container, which shipped its own browser.
- Results were last recorded on Playwright 1.63.0 / Chromium 153. Earlier versions were on 1.56.0 / Chromium 141.

**Running the tests:**
- On Windows, use `py` wherever `CLAUDE.md` says `python3`.
- Run every test from the repo root after `py build.py`.
- For long runs, freeze a copy of the build and point the tests at it, so a rebuild mid-run can't change what is being tested:
  ```powershell
  copy dist\lantern-of-reason\index.html $env:TEMP\lr-frozen.html
  $env:LR_BUILD = "$env:TEMP\lr-frozen.html"
  ```
- Running more than about four browsers at once causes spurious timeouts.

**Known path issues:**
- `tests/replay.py O` needs a frozen v0.5.0 build in `LR_V050`; its default points at a cloud scratch path that no longer exists. To run it, rebuild v0.5.0 from commit `a3498a4` into a separate folder (a worktree is easiest) and set `LR_V050` to that `index.html`.
- `tests/harness.py` itself uses no Linux-only paths.
- None of the tests has been run on Windows yet. Expect small path or shell problems, and fix them in the tests, not the game.

**Static Safari 13 compatibility check** (not in `tests/`). It needs npm:
- eslint 8.57.1 with eslint-plugin-compat 4.2.0 (ES2019 parser), and doiuse 6.0.6 with postcss.
- Use caniuse-lite 1.0.30001826, and target `safari >= 13, ios_saf >= 13`.
- The setup is described in `notes/test-results-v0.6.0.md`.
- Expected results: 0 JavaScript errors, and the same 13 CSS features flagged, nothing new.

---

## 4. How the code is laid out

| Path | What it is |
|---|---|
| `build.py` | Inlines `src/style.css`, `src/content.js`, `src/mission2.js` … `src/mission8.js`, `src/academy.js` and `src/engine.js` (the engine is wrapped in an IIFE) into `dist/lantern-of-reason/index.html`. |
| `src/content.js` | Mission 1's writing, plus the shared exact evaluators: `LOGIC` (categorical logic, Venn regions), `PROP` (truth tables), `KK` (truth-tellers and liars), and `LOGIC.right`, which grades every puzzle type. |
| `src/mission2.js` … `src/mission8.js` | One file per mission. **Protected content:** don't change any of them without Jason's go-ahead. |
| `src/academy.js` | Academy data and evaluators. `ACL` holds `isCounter`, `breaksArgument`, `possible`, `arrangementOk`, and the bridge evaluators `fate`, `rebuilt`, `breaker` and `stands`. `ACADEMY` holds the map, the people, `SKILLS`, `CARDS` and `WORKSHOPS` (benches and their steps), plus `THEATRE`. |
| `src/engine.js` | Everything that runs: maps, movement, dialogue, the journal, puzzle boards, saves, backups and the toys. `VERSION = '0.8.1'`. Main sections: theatre (`openTheatre`, `thPhase`, `thLayout` …), bridge (`openBridge`, `brTray`, `brSend`, `brRepair`, `brFit` …), arch (`openArch`, `arKey`, `arPull`, `arDone`, `arSeq`, `arFit` …), and backups (`validateBackup`, `academyState`, `restorePlan`, `AC_MILESTONES`). `runStep` maps a step kind to its opener (`bridge: openBridge`, `arch: openArch`). Test hooks live on `window.__LR`. |
| `src/index.html`, `src/style.css` | The page shell (the footer says "Prototype v0.8.1") and all the styling. |
| `dist/lantern-of-reason/` | The built game and `_headers` (Netlify security headers). Deploy the whole folder. |
| `notes/` | `arguments.md` (52 argument maps); `evidence-and-ledger.md` (generated by `node tests/dump_review.js`; never edit it by hand); `sources.md` (every claim and how it was checked); one `test-results-vX.Y.Z.md` per release, the latest being `test-results-v0.8.1.md`. |
| `tests/` | 38 files. Python Playwright playthroughs built on `harness.py`; Node checks (`check_content.js`, `academy_content.js`, `backup-unit.js`); fixtures. |

**Save slots in browser storage:**
- The campaign uses `lantern.save.v1`, `.save.backup.v1`, `.replay.v1`, `.starts.v1` and `.settings.v1`.
- The Academy has its own slot, `lantern.academy.v1`. It never writes the campaign keys; it only reads the campaign save, for the Lantern.
- Restores use `lantern.restore.recovery.v1` for rollback.
- Backup format 2 is `{app, format: 2, campaign, previous, replay, starts, settings, academy}`. Format 1 files are still accepted, and they never touch the Academy.

---

## 5. The toy pattern (build the next one this way)

The Strawman Theatre (v0.7.2/0.7.3), the Bridge of Always (v0.8.0) and the Keystone Arch (v0.8.1) all follow the same pattern:

- **A canvas stage above real buttons.** The canvas is decorative (`aria-hidden`); every piece, choice and target is a real button that works by touch, mouse and keyboard.
- **The metaphor is the logic.** For example, a traveller turned back at the gate is outside the claim; one who crosses fits it; one who brings the bridge down is a counterexample.
- **Say, then see.** The player predicts first, then watches the result. A wrong guess is **played out and explained, never refused**. Nothing is scored.
- **Same bench underneath.** The toy replaces a worksheet bench while keeping its id, step count, skill and card, so saves and backups mean what they meant.
- **Teaching order on every bench: SHOW → GUIDE → PRACTICE → APPLY.**
  - SHOW: the game demonstrates one move of each kind, then hands over.
  - GUIDE: help is always offered.
  - PRACTICE: help after one miss.
  - APPLY: help only after two misses.
  - **Nothing may first appear in the final step.** `tests/academy_content.js` enforces this.
  - The demonstration must never give the key answer away. For example, Hob demonstrates a traveller that fits, never the counterexample.
- **Grade by computation where possible** (`ACL`, `LOGIC`, `PROP`). Author an answer only where truth isn't computable, such as the arch's sentence roles or the fairness of a strawman reply. Even then, a checker must verify that each explanation agrees with its role.
- **Phones:** the panel never scrolls; only the list area does. When space is tight, the stage gives up height (class `tight`, a minimum of about 112 px). On the smallest screens the choices take the list's place (`solo`), and Mira's line steps aside while an explanation shows (`msgon`). Text sizes and touch targets are never reduced.
- **Reduced motion** skips walking, falling and easing. Outcomes are announced in words.
- **Leave** returns to the Workshop list. The bench remembers which step is next; leaving mid-step restarts that step.
- **Tests for each toy:**
  - A dedicated Playwright test, like `tests/bridge.py` and `tests/arch.py`, run in four modes: `13` (iPhone 13, touch), `SE` (iPhone SE, touch), `desktop` (mouse) and `K` (keyboard only). It covers wrong guesses first, the demonstration, help that fades, leave/resume/reload, the card given once, replay, campaign storage unchanged, and layout measured on screen. Shared helpers are in `tests/bridge_play.py`.
  - Content rules in `tests/academy_content.js`, plus new `--mutate` mistakes it must catch (31 of 31 currently).
  - A test-only hook on `window.__LR`, like `bridge()` or `arch()`.

**The next toy is "validity as a leak to find"** (plan step 2). Its data is the existing validity bench in `ACADEMY.WORKSHOPS` (`src/academy.js`). It is graded by `LOGIC.valid` and `ACL.breaksArgument`.
- Design it the same way. Settle the metaphor first. Here, an argument is a vessel; a situation where every premise is true and the conclusion false is the leak.
- Keep the bench id, step count, skill and card.

---

## 6. Rules that must hold (from `CLAUDE.md`; read it for the full list)

**Authority and safety:**
- No merge to `main`. No deploy. No force-push. Don't modify the preview sites or the v0.6.6 rollback.
- Work on a new branch per version, created from the previous one. The next would be `claude/lantern-v082-…` from `claude/lantern-v081-arch`.
- Never claim an untested result. Report each result as passed, failed, interrupted or NOT RUN. Code inspection, browser emulation, real-phone play and Jason's playtest are different kinds of evidence; never blur them.
- Never put AI model identifiers in commits, code or notes.
- Treat Jason's email and personal details as private, and never send them to outside services.

**Game design:**
- Every argument, rewarded answer and feedback line claims only what the evidence supports. A fallacy in an argument never proves its conclusion false.
- Defensible positions are never graded wrong; the game grades the reasoning.
- The Socrates scenes are imagined, and the game says so in their first line. No invented quotations.
- Other traditions (Nyāya, the Later Mohists, Ibn Sīnā) are named only as coming later, with nothing taught about them until it has been checked.
- No visible grading or score tallies. Choices don't give the answer away.
- Cards are earned once. No randomness, streaks or grinding.

**Saves:**
- Never break save compatibility. Older saves must load.
- The Academy and the campaign stay in separate slots.
- A failed restore must leave existing progress intact.

**Versions:**
- Bump `VERSION` in `src/engine.js` and the footer in `src/index.html` whenever text or behaviour changes.
- An unchanged resend keeps its version. Never reuse or invent a version number.

**Tests:**
- Change a test's expectation only when the intended rule changed, and say so.

---

## 7. How work is delivered

**Commit before long test runs.** The cloud container was once replaced mid-work and uncommitted work was lost. Push to the version branch after commits.

Commit trailer used so far:
```
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```
(The cloud session also added a `Claude-Session:` link line; a local chat has its own session or none, so just use whatever your tool provides.)

**For each release:**
1. Build.
2. Freeze the build and run the suite.
3. Write `notes/test-results-vX.Y.Z.md`, including the build sha256 and the source commit.
4. Update `CLAUDE.md`: the version, the rule section for the new toy, Releases and Next steps.
5. Make the zip `Lantern of Reason vX.Y.Z.zip` holding only `lantern-of-reason/`, and check that its `index.html` is byte-identical to the tested build.

**Handoffs:**
- Handoffs use the code **LR ACADEMYvN**. This one is v20; the next new or revised handoff is **LR ACADEMYv21**.
- A handoff ends with two lines: the code and revision, then "This goes to [receiver]".
- Prompts that Jason relays start with a label and "Received by: [AI]". Reply with the same label and "Received by: [your name]", and do the work in that same response.

**Talking to Jason:**
- Keep replies short and in plain language, without jargon.
- If he asks *why* something was done, answer before changing anything.
- Don't add unrequested features or steps.

---

## 8. Where we are right now

**v0.8.1 is built, fully tested in emulation, committed and pushed.**
- On the frozen build, 90 of 90 runs passed: 84 browser runs and 6 non-browser checks.
- `arch.py` passed in all four modes (31 checks each). `academy.py` passed with 66 checks, and `academy.py K` with 67.
- `academy_content.js --mutate` caught 31 of 31 mistakes.
- The whole campaign suite passed, including all eight mission hand-offs.
- The static compatibility check passed: 0 JavaScript errors and no new CSS features.

**What the Academy has now:**
- Socrates asks the player a question by his second line.
- Hob's Bridge of Always (counterexamples).
- Mira's Keystone Arch, the first bench of the Argument Workshop (premises and conclusions).
- The Strawman Theatre, whose first scene now shows one move of each kind and then hands over.
- The Deduction Hall, which is still a worksheet-style seating puzzle.
- Cards, lantern finds, the map, and the Adventure Gate.

**NOT RUN for v0.8.1:**
- Any real iPhone or Safari, a finger on glass, sound and screen readers.
- `replay.py O` (needs the v0.5.0 build; see section 3).
- Random play (seeds 51–60); the campaign files are unchanged.

---

## 9. Open items, in order

1. **Jason plays v0.8.1 on his iPhone:** Socrates' first question, Hob's bridge, the Keystone Arch and the theatre's new first scene. The question is whether he is playing with ideas or reading and answering. v0.8.1 is not on any preview site; how he gets it on his phone is his choice. He could open the built file, or deploy it himself to Netlify or a new preview.
2. **Reviews still open:**
   - ChatGPT/the Master's review of v0.7.4 (Academy backups);
   - their review of v0.8.0 and v0.8.1;
   - GPT's review of v0.6.6.
3. **Next toy:** validity as a leak to find (section 5), then the Deduction Hall as a real seating bench, then the Symbolic Logic Forge. One at a time, each with Jason's look before the next.
4. **Afterwards:** toys in the hearings (Mission 1 first, only with his go-ahead), then music and a livelier world, then the Evidence Laboratory and the Paradox Garden.
5. **Jason's decisions:** whether `claude/lantern-v065-complete` (and the later line) replaces `main`, and when to publish.
6. **Optional:** rebuild the frozen v0.5.0 build so that `replay.py O` can run again.

---

## 10. First steps for the new chat

1. Reply with `LR ACADEMYv20` and `Received by: [your name]`.
2. Confirm that the repository is cloned on Jason's computer and that `claude/lantern-v081-arch` is checked out at `390c955` or later, with a clean tree. If it isn't cloned yet, give Jason the exact steps from section 3 and stop there.
3. Read `CLAUDE.md` in full, then `notes/test-results-v0.8.1.md`.
4. Run `py build.py`, then the quick checks:
   - `node tests/check_content.js`
   - `node tests/academy_content.js --mutate`
   - `node tests/backup-unit.js`
   - If Playwright is installed, also `py tests/arch.py 13` and `py tests/smoke.py`.
   Report each one as passed, failed or not run, with the error text for anything that failed.
5. Then wait for Jason's next task. Don't start the next toy unless he asks for it.

LR ACADEMYv20
This goes to the new programming chat on Jason's computer (Claude Code, local).
