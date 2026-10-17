# Lantern of Reason

Browser game about argumentation and spotting bad reasoning, made for Jason Moon. A first-year philosophy student, the last one left at the burned Academy of Aster, investigates a sickness in Lowmarket, the harbor district, before a public hearing where Councilor Hale (Civic Renewal party, nicknamed "the Clamor" by its critics) asks the people to expel the Vessari merchants. Inspired by John Snow and the 1854 Broad Street pump.

**Current version: v0.3.0 — Mission 1: The Wells.** v0.2.1 was approved as a playable prototype on 2026-10-11 (GPT code review). v0.2.2 (2026-10-16) was a repair pass (29 epilogue/wording fixes, save/resume and iPhone robustness, a pacing log). v0.3.0 (2026-10-16) is an engagement pass Jason asked for ("more engaging, so players almost forget they are learning"), with permission to change anything: no answer-revealing labels, shuffled choices, show-your-evidence debates, Sabine's sortable ledger, more lantern moments, crowd reactions, a sinking sun, Hale's personal moment and kept promise, Wren's papa in the ending, replay hints. Still one district, no music. Next: playtest v0.3.0.

## Where things are

| Path | What it is |
|---|---|
| `src/content.js` | All writing: speakers, 10 clues (each with a one-line `short` for the evidence picker), 19 field notes, Eudora's notebook pages, the full dialogue/debate script (`NODES`), `PRESENT` (which clue answers which claim, and why tempting ones miss), `LEDGER` (Sabine's 31 households and the three readings), both puzzles, the John Snow history note. Effects call the global `G`. |
| `src/engine.js` | Everything else: maps, movement and tap-to-walk pathfinding, lantern, dialogue/choice UI, journal, puzzles, save/resume, end screen, the `G` API that content calls, and `window.__LR` test hooks. |
| `src/index.html` | Page shell. `/*CSS*/` and `/*JS*/` placeholders are filled by the build. Title screen shows the version ("Prototype v0.3.0"). |
| `src/style.css` | All styling. Mobile-first; safe-area insets; text sizes S/M/L. |
| `build.py` | Inlines CSS + `content.js` + `engine.js` into one self-contained file: `dist/lantern-of-reason/index.html`. |
| `dist/lantern-of-reason/index.html` | The built game (v0.3.0). This folder is what gets deployed. |
| `tests/` | Playwright playthroughs (Python). See Testing. |

No dependencies at runtime. One HTML file, works offline and from a local folder.

## Build, run, deploy

```
python3 build.py                     # writes dist/lantern-of-reason/index.html
```
Open `dist/lantern-of-reason/index.html` in a browser to play. Jason deploys by dragging the `lantern-of-reason` folder onto Netlify.

Delivery to Jason: a zip named `Lantern of Reason Mission 1 vX.Y.Z.zip` containing **only** `lantern-of-reason/index.html` (no source, no tests). Bump the version in `src/index.html` (title footer) and in the playtest copy text in `engine.js` (`playtest (v0.3.0)`) whenever text or behavior changes; an unchanged resend keeps its version. Never publish to a hosted link unless Jason asks.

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
python3 tests/routes.py P     # show-your-evidence variants: drain log, Jory vs carriers, a miss, ledger look-only mid-talk
python3 tests/routes.py D     # controls, journal, settings, save/resume, corrupt-save recovery
python3 tests/routes.py W     # desktop viewport
python3 tests/resume.py       # reload mid-conversation at opening, Fenn, harbor, hearing, rebuild, epilogue
python3 tests/touch.py        # real touch events on the d-pad
python3 tests/monkey.py 7     # randomized playtester (any seed): random choices, wandering, menus, puzzles, mid-game reloads
```
Tests emulate an iPhone 13. Screenshots go to `tests/shots/`. Running more than about four browsers at once causes spurious timeouts; rerun a failing route alone before debugging. All pass on v0.3.0 (every route above, plus randomized seeds 1–8 across iPhone, small-phone, iPad and desktop sizes). The suite takes about 45 minutes in batches of four; a randomized run can take over 20 minutes, so give it a long timeout. Safari's engine (WebKit) isn't available in the cloud test environment; Safari-specific risks were reviewed by hand (input zoom under 16px, audio resuming after sleep, saving when the tab is hidden).

## How the game works (key design rules — keep these)

- **Investigation is the core loop:** investigate → confront → consequence. Debates test what you found.
- **Evidence level** (`G.evidence()`): thin / some / strong, from *complementary kinds* of evidence, not a count. Strong = which-water ledger + a mechanism (cistern stain or waterworks log) + a spared group (brewery, fish stalls or Vessari crew). Without the which-water reading of Sabine's ledger you can't pass "some."
- **The hearing proposal** is judged against that level: with strong evidence, acting (close the pump, watch the counts) is rewarded and hedging costs you; with thin evidence, "we don't know yet" is right. Overclaiming always costs trust. "We don't know" must never be the automatic winner.
- **Three separate tracks:** Lowmarket trust (0–10, HUD lamps), crowd support per scene (meter), and evidence. A sound argument can lose the crowd.
- **Choices don't give the answer away:** no move labels on choices (labels appear only where every option shares one: Propose, Rebuild, Name it). Choice order is shuffled once per game (`S.seed`); "leave"/"no" stay last. Wrong options should be tempting: satisfying, crowd-pleasing or loyal, never obviously silly.
- **Show your evidence** (`PRESENT` in content.js): at harbor.1, harbor.3, hear.2, hear.3 and hear.4c the player picks a clue that answers the claim just made. `ok` clues lead to the player's own line; a miss costs 4 crowd, gets an in-world retort, disables that clue for the node, and logs the reason (`near`, or a generic line) to Looking back. Traps are deliberate: the healthy crew can't answer "carriers," because carriers predict a healthy crew.
- **Sabine's ledger** (`LEDGER`, `openLedger`): Sabine lends it; it lives in the journal after. Sorting by street, water and date, with one reading question each. Street teaches "fits every explanation, so can't choose" (note `apart`); water gives the `water` clue and the cistern margin note; date gives `firstcase`. The numbers must stay consistent with the script: 26 of 31 Harbor, 3 Fountain (2 dock workers), 2 unknown, 0 Rope Street; first case 25 days ago, ship 21; 12 households in the last week (the epilogue's 11 is "fewer than the week before").
- **Lantern in conversation:** Fenn's "everyone knows" (note `popular`), Gorran's "brought this", Hale's "the sickness leaves with them" (a checkable prediction; `halePromised` pays off in `epi.failedH` and the summary), Amberly's "inspected/safe".
- **Moves before names:** the player does the move (trace, clarify, test, distinguish, concede, revise, match confidence to evidence); the name unlocks in the field notebook with the player's own Lowmarket example. Misnaming a fallacy costs trust.
- **Correction depends on the player's own earlier choice:** the bad-air idea (accepted / tentative / dismissed / reasoned / evidence-already-in-hand) and the harbor "timing is suspicious" line, which Gorran quotes back at the hearing.
- **No visible grading:** no clue or note counts, no score tallies. A verdict card appears only at nodes marked `key: true` (7 moments). Every other explanation (`why`) goes to the journal's **Looking back** tab, with a dot on the Journal button.
- **Rebuilding:** three trade-offs, no favorite, no verdict card — repair the drain / public Case Board / Academy lecture room open to all. Each has a benefit and a cost in the epilogue. If the player promised daily counts at the hearing (`promisedBoard`) and funds something else, the game says how the promise is kept.
- **Outcomes show exposure and trends, not proof.** The repaired pump stays out of service until its water is checked. Boiling is a precaution against germs, not protection from everything. Hale's week-later challenge ("cases were already falling") must be honestly answerable on every route.
- **Endings:** The Rope Goes Up (formerly Clear Water), Careful Watch, The Long Wait, Divided Square. The end screen shows "What happened in Lowmarket" (after the vote vs a week later), the history note, and playtest questions with a Copy results button.
- **Feel:** crowd lines and a ripple through the people on screen when the meter moves; a card slam when evidence lands; daylight warms and dims toward dusk as clues come in (HUD shows afternoon / late afternoon / sunset, with a toast at each change). No time limit.
- **Replay hints:** "If you play again" on the end screen lists up to three things the player missed (lantern in conversation, strong evidence, Hale's promise, the fire mystery, the ledger). Not a score; it's empty after a thorough game.
- **Pacing log** (`S.tm`, playtest only, never shown on screen): time walking / in conversation / in journal and puzzles / standing still, time to reach the hearing, longest stretch with nothing new, evidence shown that answered or missed, ledger readings missed, lantern used in conversation, Oren hints asked, journal tabs opened, mid-scene resumes. It appears only in "Copy results" so playtests can judge pacing and teaching load.
- **Save/resume:** saving mid-conversation stores a checkpoint from the start of that encounter (also at `hear.0`, `rebuild`, `epi`, marked `ckpt: true`). Resume replays the encounter from there, so no gain counts twice. A finished save shows "See your ending."
- **Fire mystery hook** (optional): burned archive door (syllogism puzzle) → Eudora's page defending Ione; lantern-revealed chalk owls → hidden reading bench → lamp-oil invoice. Sets up the next district, the Archive Quarter.

## Content standards

Every argument, rewarded answer and feedback line must claim only what the in-story evidence supports ("points toward," "most known cases," "doesn't establish"). A fallacy in an argument never proves its conclusion false. Characters with grievances are treated fairly (Hale is right about council neglect). v0.1 had an independent reasoning/fact check (30 findings, all fixed), v0.2.1 a GPT code review (5 fixes), and v0.2.2 an independent audit of every epilogue combination (vote × proposal × rebuild × promise; 29 fixes, e.g. the Case Board can't show days before it existed, and the thin-evidence "guess" route now has an honest answer to Hale). Re-check any new text the same way.

## Workflow with Jason

Jason runs reviews through GPT and pastes them in. Evaluate each review, adopt what's right, push back where it's wrong, then implement the approved scope and rerun the tests. Deliver only the deploy zip. Keep replies short and in plain language. Don't add unrequested features.

## Next steps (after playtesting, not before)

1. Real iPhone/iPad test: d-pad, tap-to-walk, readable text, saves surviving Safari closing.
2. Exploration pacing: where walking between people becomes a chore.
3. Teaching load: whether the main route asks too much (19 notebook entries exist; the core six are trace, test, separate grievance from cause, revise, post hoc, match confidence to evidence).
4. Only then: music, more districts (Archive Quarter next), companions, factions, city building.
