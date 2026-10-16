# Lantern of Reason

Browser game about argumentation and spotting bad reasoning, made for Jason Moon. A first-year philosophy student, the last one left at the burned Academy of Aster, investigates a sickness in Lowmarket, the harbor district, before a public hearing where Councilor Hale (Civic Renewal party, nicknamed "the Clamor" by its critics) asks the people to expel the Vessari merchants. Inspired by John Snow and the 1854 Broad Street pump.

**Current version: v0.2.2 — Mission 1: The Wells.** v0.2.1 was approved as a playable prototype on 2026-10-11 (GPT code review). v0.2.2 (2026-10-16) is a repair pass: 29 epilogue/wording fixes from an independent audit of every ending combination, save/resume and iPhone robustness fixes, and a pacing log for playtests. Scope is frozen until playtesting: no music, no new districts, no design expansion until Jason and others have played it.

## Where things are

| Path | What it is |
|---|---|
| `src/content.js` | All writing: speakers, 10 clues, 17 field notes, Eudora's notebook pages, the full dialogue/debate script (`NODES`), both puzzles, the John Snow history note. Effects call the global `G`. |
| `src/engine.js` | Everything else: maps, movement and tap-to-walk pathfinding, lantern, dialogue/choice UI, journal, puzzles, save/resume, end screen, the `G` API that content calls, and `window.__LR` test hooks. |
| `src/index.html` | Page shell. `/*CSS*/` and `/*JS*/` placeholders are filled by the build. Title screen shows the version ("Prototype v0.2.2"). |
| `src/style.css` | All styling. Mobile-first; safe-area insets; text sizes S/M/L. |
| `build.py` | Inlines CSS + `content.js` + `engine.js` into one self-contained file: `dist/lantern-of-reason/index.html`. |
| `dist/lantern-of-reason/index.html` | The built game (v0.2.2). This folder is what gets deployed. |
| `tests/` | Playwright playthroughs (Python). See Testing. |

No dependencies at runtime. One HTML file, works offline and from a local folder.

## Build, run, deploy

```
python3 build.py                     # writes dist/lantern-of-reason/index.html
```
Open `dist/lantern-of-reason/index.html` in a browser to play. Jason deploys by dragging the `lantern-of-reason` folder onto Netlify.

Delivery to Jason: a zip named `Lantern of Reason Mission 1 vX.Y.Z.zip` containing **only** `lantern-of-reason/index.html` (no source, no tests). Bump the version in `src/index.html` (title footer) and in the playtest copy text in `engine.js` (`playtest (v0.2.2)`) whenever text or behavior changes; an unchanged resend keeps its version. Never publish to a hosted link unless Jason asks.

## Testing

Needs Python Playwright with Chromium (`pip install playwright && python -m playwright install chromium` if not preinstalled). Run from the repo root after `python3 build.py`:

```
python3 tests/route_a.py      # best route: all 10 clues, both secrets, Case Board, The Rope Goes Up
python3 tests/routes.py B     # thin evidence, "we don't know yet", repair -> Careful Watch
python3 tests/routes.py C     # poor reasoning, lose the vote, lecture room -> Divided Square
python3 tests/routes.py E     # accepts bad air, ad hoc rescue, revises; "wait" -> The Long Wait
python3 tests/routes.py F     # dismisses bad air (lucky guess), board
python3 tests/routes.py O     # close every pump -> overreach epilogue
python3 tests/routes.py G     # evidence already in hand at the market; lecture room + Fenn's question night
python3 tests/routes.py D     # controls, journal, settings, save/resume, corrupt-save recovery
python3 tests/routes.py W     # desktop viewport
python3 tests/resume.py       # reload mid-conversation at opening, Fenn, harbor, hearing, rebuild, epilogue
python3 tests/touch.py        # real touch events on the d-pad
python3 tests/monkey.py 7     # randomized playtester (any seed): random choices, wandering, menus, puzzles, mid-game reloads
```
Tests emulate an iPhone 13. Screenshots go to `tests/shots/`. Running more than about four browsers at once causes spurious timeouts; rerun a failing route alone before debugging. All pass on v0.2.2, plus randomized runs across iPhone, small-phone, iPad and desktop sizes. Safari's engine (WebKit) isn't available in the cloud test environment; Safari-specific risks were reviewed by hand (input zoom under 16px, audio resuming after sleep, saving when the tab is hidden).

## How the game works (key design rules — keep these)

- **Investigation is the core loop:** investigate → confront → consequence. Debates test what you found.
- **Evidence level** (`G.evidence()`): thin / some / strong, from *complementary kinds* of evidence, not a count. Strong = which-water ledger + a mechanism (cistern stain or waterworks log) + a spared group (brewery, fish stalls or Vessari crew). Without Sabine's water question you can't pass "some."
- **The hearing proposal** is judged against that level: with strong evidence, acting (close the pump, watch the counts) is rewarded and hedging costs you; with thin evidence, "we don't know yet" is right. Overclaiming always costs trust. "We don't know" must never be the automatic winner.
- **Three separate tracks:** Lowmarket trust (0–10, HUD lamps), crowd support per scene (meter), and evidence. A sound argument can lose the crowd.
- **Moves before names:** the player does the move (trace, clarify, test, distinguish, concede, revise, match confidence to evidence); the name unlocks in the field notebook with the player's own Lowmarket example. Misnaming a fallacy costs trust.
- **Correction depends on the player's own earlier choice:** the bad-air idea (accepted / tentative / dismissed / reasoned / evidence-already-in-hand) and the harbor "timing is suspicious" line, which Gorran quotes back at the hearing.
- **No visible grading:** no clue or note counts, no score tallies. A verdict card appears only at nodes marked `key: true` (7 moments). Every other explanation (`why`) goes to the journal's **Looking back** tab, with a dot on the Journal button.
- **Rebuilding:** three trade-offs, no favorite, no verdict card — repair the drain / public Case Board / Academy lecture room open to all. Each has a benefit and a cost in the epilogue. If the player promised daily counts at the hearing (`promisedBoard`) and funds something else, the game says how the promise is kept.
- **Outcomes show exposure and trends, not proof.** The repaired pump stays out of service until its water is checked. Boiling is a precaution against germs, not protection from everything. Hale's week-later challenge ("cases were already falling") must be honestly answerable on every route.
- **Endings:** The Rope Goes Up (formerly Clear Water), Careful Watch, The Long Wait, Divided Square. The end screen shows "What happened in Lowmarket" (after the vote vs a week later), the history note, and playtest questions with a Copy results button.
- **Pacing log** (`S.tm`, playtest only, never shown on screen): time walking / in conversation / in journal and puzzles / standing still, time to reach the hearing, longest stretch with nothing new, Oren hints asked, journal tabs opened, mid-scene resumes. It appears only in "Copy results" so playtests can judge pacing and teaching load.
- **Save/resume:** saving mid-conversation stores a checkpoint from the start of that encounter (also at `hear.0`, `rebuild`, `epi`, marked `ckpt: true`). Resume replays the encounter from there, so no gain counts twice. A finished save shows "See your ending."
- **Fire mystery hook** (optional): burned archive door (syllogism puzzle) → Eudora's page defending Ione; lantern-revealed chalk owls → hidden reading bench → lamp-oil invoice. Sets up the next district, the Archive Quarter.

## Content standards

Every argument, rewarded answer and feedback line must claim only what the in-story evidence supports ("points toward," "most known cases," "doesn't establish"). A fallacy in an argument never proves its conclusion false. Characters with grievances are treated fairly (Hale is right about council neglect). v0.1 had an independent reasoning/fact check (30 findings, all fixed), v0.2.1 a GPT code review (5 fixes), and v0.2.2 an independent audit of every epilogue combination (vote × proposal × rebuild × promise; 29 fixes, e.g. the Case Board can't show days before it existed, and the thin-evidence "guess" route now has an honest answer to Hale). Re-check any new text the same way.

## Workflow with Jason

Jason runs reviews through GPT and pastes them in. Evaluate each review, adopt what's right, push back where it's wrong, then implement the approved scope and rerun the tests. Deliver only the deploy zip. Keep replies short and in plain language. Don't add unrequested features.

## Next steps (after playtesting, not before)

1. Real iPhone/iPad test: d-pad, tap-to-walk, readable text, saves surviving Safari closing.
2. Exploration pacing: where walking between people becomes a chore.
3. Teaching load: whether the main route asks too much (17 notebook entries exist; the core six are trace, test, separate grievance from cause, revise, post hoc, match confidence to evidence).
4. Only then: music, more districts (Archive Quarter next), companions, factions, city building.
