# The Symbolic Logic Forge — design (LR FORGE-PLANv2, 2026-11-22)

**Status:** design only, for Jason's look. Nothing is built. Jason asked on 2026-11-22 to start designing it, after v0.8.4. Claude wrote the first draft (FORGE-PLANv1); ChatGPT critiqued it; this is the revision. Next: Jason's go-ahead or changes, then a build on its own branch (v0.8.5), on the same pattern and with the same tests as the other toys.

## What it is for

The Forge is the fifth toy of step 2 in Jason's 2026-11-13 plan. It teaches the skill **Conditionals and truth tables** (`conditionals`, now marked "opening later"). That skill is what the Gate lists for **Mission 4, the Truth Vaults**. Mission 4's notebook expects the player to meet:

- **Forms that always hold:**
  - If P then Q, and P: so Q.
  - If P then Q, and not Q: so not P.
  - P or Q, and not P: so Q.
  - "If P then Q" means the same as "if not Q, then not P."
- **Affirming the consequent** and **denying the antecedent**.
- **Necessary versus sufficient** ("only if").

The game already has the exact evaluator this needs: `PROP` in `src/content.js` (`val` for not / and / or / if / iff, `rows` for every row of a truth table, `valid`). Every answer is computed by it, never looked up.

## The metaphor

**An "if" is a single forged link between two lamps**, the IF lamp and the THEN lamp. Petra, the smith, tests a link in four moulds: one for each way the two lamps can be lit or dark. Those four moulds are the truth table's rows.

- **The link snaps only when the IF lamp is lit and the THEN lamp is dark.** In the other three rows it holds.
- **When the IF lamp is dark,** Petra says: "The IF didn't happen, so this row can't break the link. In logic, that counts as true." Everyday "if" often means more than this, and she says so once.
- **It isn't about causes.** Petra says: "The link doesn't ask whether one lamp lights the other. It only asks whether what it says was broken." This is ChatGPT's point. Mission 4 needs it, because its "if"s are about records, not causes.

**An argument is a chain of links, assembled and then pulled:** the premises are hooked together and hung from the conclusion. Following ChatGPT's main warning, a single link and a chain look different and are tested differently:

- **A link** (one conditional) is tested row by row: does it hold in this row?
- **A chain** (an argument) breaks if there is any row where every premise holds and the conclusion fails. That row is shown on the rack and named.

**The rack of moulds is also a real, readable table.** It has one column per sentence and a final column for the link or chain, so the canvas is never needed.

**Letters.** From the second step, each sentence gets a letter under it (B for "the bar is lifted"), joined to its lamp, with the link written as **B → D**. "Not" (**¬**) arrives in the third step. Full sentences always stay beside the letters. This is what makes it the *Symbolic* Logic Forge. ChatGPT recommended it, and Jason can veto it.

## The four steps (same bench pattern: SHOW → GUIDE → PRACTICE → APPLY)

### 1. SHOW, then hand over: one link

**The link:** "If the bellows are pumped, the fire glows."

- **Petra demonstrates three rows,** saying first what will happen each time:
  - both lamps lit: the link holds;
  - IF lit, THEN dark: it snaps;
  - IF dark, THEN lit: it holds, with the "didn't happen" line.
- **The player does the last row** (both dark), predicting **Holds** or **Snaps**, with help.
- **A wrong guess is played out and then explained,** never refused.

ChatGPT's point: the IF-dark rows are the hard ones, so Petra shows one before the player is asked to do the other.

### 2. GUIDE (help always): "only if", which way round, and what's needed

**The sentence:** "The forge door opens only if the bar is lifted."

1. **Which way does the link run?** The player picks a link: **D → B** ("if the door opens, the bar was lifted") or **B → D** ("if the bar is lifted, the door opens").
2. **Both links are tested on the same row.** The bar is lifted, but the door is jammed shut. The sentence allows that, and so does D → B, which holds. B → D snaps.
   - A wrong pick is played out this way.
   - The right pick sees it too, so both directions are always shown side by side. (ChatGPT: never suggest that one jammed door proves the sentence.)
3. **Needed or enough?** "Is lifting the bar *needed* for the door to open, *enough* to open it, or both?" Answer: needed, not enough.
   - A wrong answer is explained with the jammed-door row.
   - This is an interactive choice, as ChatGPT asked, because Mission 4 depends on it.
4. **Turned around and flipped:** "If the door is open, the bar was lifted" and "If the bar isn't lifted, the door isn't open" snap in exactly the same rows. Petra runs both on the rack.
   - This is the fourth form Mission 4 lists (contraposition).
   - It introduces **¬**, so "not" is shown before it is practised.

### 3. PRACTICE (help after one miss): four chains to pull

**Petra pulls one chain first,** a two-premise demonstration (ChatGPT's point: the move from links to chains needs a bridge). She uses "If P then Q, and P: so Q", and the rack shows that no row has both premises holding and the conclusion failing.

**Then the player gets four chains, in a shuffled order and with varied wording, all about the forge.** None uses Mission 4's cases. They are:

- "if P then Q, and not Q: so not P";
- affirming the consequent;
- denying the antecedent;
- one more valid chain built on step 2's flip.

**For each chain:**

1. **The player says first** whether it **Holds** or **Snaps**.
2. **The player then picks rows to test.** Each tested row lights the premises that hold in it.
3. **A Snaps call is earned by finding the row that breaks the chain.** A Holds call is earned only when every row has been tried (the Cistern's rule that one good pour proves nothing).
4. **The pattern's name is shown only after the chain is settled,** for example "Affirming the consequent: Q can happen for other reasons." ChatGPT: discover first, name after.

### 4. APPLY (help after two misses): new chains, on your own

**Two new chains in a new setting,** the Academy's lamp-lighter:

- **One valid chain** with "only if" in a premise, so the player must turn it the right way round first.
- **One tempting chain** built on the converse.

Everything they use has been shown and practised with help (`academy_content.js` enforces this).

## The card

**If… then** (Tool): "'If P, then Q' is broken only when P happens and Q doesn't. 'Only if' names what is needed, not what is enough. Q happening doesn't show that P did; no P doesn't show no Q. 'If P then Q' says the same as 'if not Q, then not P'."

## ChatGPT's critique: what was adopted

**Adopted:**
- **Items 1 to 8 and 10:**
  - it isn't about causes;
  - the IF-false wording;
  - Petra shows an IF-dark row;
  - a two-premise demonstration before PRACTICE;
  - letters from GUIDE and ¬ before it is practised;
  - a link and a chain made visibly different;
  - both directions tested on the same row;
  - discovery before names, with shuffled forms;
  - a needed-or-enough choice;
  - APPLY with a converse trap.
- **Item 9 (manipulation), in part:** the player picks rows to test and the rack and canvas stay in step. Hand-setting the lamps in the first step is left out, because the four rows are the lesson there.
- **Item 11:** the link and chain distinction, the letters and the direction work are what make this the Forge and not a second Cistern.

**Not adopted:**
- **Item 12, tautologies:** this misreads Mission 4. Its "forms that always hold" are valid argument shapes (the notebook lists them), not formulas true on every row. Its real point stands, though: the Forge must cover Mission 4's shapes. Contraposition is now in GUIDE.

## Still missing, and why

**"Or" ("P or Q, and not P: so Q").** Mission 4 uses it, and its lock boards use "or".

Teaching "or" honestly needs its own table (inclusive "or": true when either or both are true) and its own practice with help. Putting it into this bench would make the final step lean on something barely shown. **Proposal:** a second Forge bench, **"Either… or"**: an and/or table, the "either… or" chain, and the exclusive "or" trap. It would open the same way the Argument Workshop has more than one bench. It needs Jason's go-ahead after the first bench has been played.

**Also left out:** "if and only if", and proofs (rules applied step by step). These are later benches, if ever.

## What a build touches (for the v0.8.5 estimate)

**`src/academy.js`:**
- a new workshop `forge` with bench id `conditionals` (four `kind: 'forge'` steps);
- Petra (speaker, look, entity);
- a door on the existing LOGIC FORGE building (x 24–28, y 9–12), replacing the "opening later" sign (`ac.forge`);
- the skill without `later`;
- the new card;
- Oren's hint order (after the Hall, before the Liar).

**`src/engine.js`:** the notice-board map entry (`forge`, now `later: true`), and a Forge section on the Cistern's model (`openForge`, the rack, the link and chain drawing, `fgFit` for phones), plus a `forge` test hook.

**`tests/academy_content.js`:**
- every row's feedback starts with its computed verdict;
- the demonstration never shows the player's breaking row;
- each chain's breaking row is computed by `PROP`;
- both directions of "only if" are tested on one row;
- nothing first appears in APPLY;
- new mutations.

**Tests:**
- a new `tests/forge.py` at iPhone 13, iPhone SE, desktop and keyboard;
- updates to `academy.py` (the card count 10 → 11, and one more learned skill at the Gate) and `academy_backup.py` (the bench step count comes from the data);
- `backup-unit.js` checks that the new bench's progress travels in backups.

**Not touched:** `content.js`, the missions, the campaign save format and the backup format (Academy benches already travel in format 2).

## Questions for Jason

1. Is the link-and-chain forge the right picture, and Petra the right host?
2. Letters (B → D, ¬) from the second step: yes or no?
3. Build the first bench now (v0.8.5), and decide on the "Either… or" bench after playing it?
