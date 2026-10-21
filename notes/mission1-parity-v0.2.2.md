# Mission 1 parity with v0.2.2 (self-check, 2026-10-21)

A Claude agent compared the v0.6.0 candidate with the real v0.2.2 source. This is a self-check, not an independent review.
- **v0.2.2 source used:** commit `82db58c` ("v0.2.2 from Jason"). It is the exact content of Jason's uploaded "Lantern of Reason Source v0.2.2.zip".
- **Baseline:** commit `0126d51` (v0.2.1).
- **What was compared:** `git diff 0126d51 82db58c` holds 39 text and ending edits (the audit's 29 fixes, some touching several strings) and 11 robustness changes. Each was looked for in the current source.

**Result: nothing lost.** Every correction is retained, apart from one clause that v0.3.0 replaced on purpose (see below). The Version strings were bumped as usual.

## How it was checked

- **Run:**
  - A string search for all 61 v0.2.2 strings. 60 were found; the 61st is the deliberate v0.3.0 change.
  - A search for 13 old v0.2.1 phrasings. None are present.
  - A walk of every Mission 1 epilogue path with the real `NODES` and `G` methods: 15,552 paths (vote × 6 proposals × 3 rebuilds × counts promise × Fenn corrected × 3 evidence levels × page × invoice × Hale's promise × bond, and every epilogue choice). It found 0 problems.
  - Six old bugs were put back to test the walker. It caught all six, with 384 to 6,912 problems each.
  - `node tests/check_content.js` passed.
- **Read only:** the robustness code, the end-screen titles and the input CSS.

## What changed, and why it's still correct

- **The carrier answer's explanation.** It no longer says "and the trouble began before the ship". The timing now appears in the player's spoken line, and only when the player holds the clues for it. That change was v0.3.0 (`375a69e`), and the feedback now claims less.
- **The failed-vote epilogue (v0.6.0 wording).** "Hale's promise failed" now reads "Hale said the sickness would leave with the Vessari, and it didn't". Every route hears Hale say it (`hear.1b`).

## The eight items GPT listed

All eight pass, with evidence:

| Item | Result | Evidence |
|---|---|---|
| (a) Case Board copies the ledger | PASS | content.js "copies in every day from her ledger, back to Tobin's boy"; "I copied my ledger onto the board". The walker checked every board path, and the old text, put back, was caught. |
| (b) Honest answer after closing on a guess | PASS | It is unconditional. With thin evidence it says "closed that pump on a guess". Removing that branch was caught. |
| (c) No undiscovered pages or unmade promises | PASS | Oren mentions the page or the invoice only if it was found. The counts promise appears only with `promisedBoard`; Hale's promise scene only with `halePromised`. |
| (d) Fenn's question night depends on correcting her | PASS | Who speaks, what is said and the rebuild outcome all depend on `fennCorrected`. |
| (e) Hearing wording doesn't favor the drain repair | PASS | The strong proposal says "keep it closed until its water is checked". No proposal or label says "fix the drain". |
| (f) "The Rope Goes Up" replaces "Clear Water" | PASS | "Clear Water" appears nowhere in `src/` or `dist/`. |
| (g) Final summaries follow the final pump decisions | PASS | The repair line follows `pumpClosed()` or the week-later closing. All 15,552 paths were consistent. |
| (h) Robustness | PASS (read) | Conversation and title checkpoints; the valve puzzle reopens on resume; saves on `visibilitychange` and `pagehide`; no triggers behind the title; name input 20px and textareas 16px; audio resumes after sleep and on touch or click. The Playwright Mission 1 tests (`resume.py`, `touch.py`, `smoke.py`, `regress.py`, `routes.py`) exercise these in the v0.6.0 suite. |
