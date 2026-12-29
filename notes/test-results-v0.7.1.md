# Test results, v0.7.1 (Lantern Academy: four bounded improvements, LR ACADEMYv2)

**Build tested:** `dist/lantern-of-reason/index.html`
- sha256 `b48336d7093d7a4bc87e34cf667521f40295fc2cfa69fc499f232bd2ff3bd32d`
- game source commit `f266608` (`src/` and `build.py` unchanged after it; later commits change only notes and `CLAUDE.md`)
- Branch `claude/lantern-v071-academy`, from `claude/lantern-v070-academy` at `115ad67`. Not merged, not deployed. The v0.7.0 playtest site, Netlify, GitHub `main` and the v0.6.6 rollback were not touched.
- Test environment: Chromium 141 via Playwright 1.56.0 (Python), Node 22. Emulated iPhone 13, iPhone SE, iPad Mini and a 1280×800 desktop. Frozen copy (`LR_BUILD`). 2026-11-09. **No real iPhone, iPad or Safari.**

## What v0.7.1 changes

1. **Remarks are taught before they are tested** (GPT's highest priority).
   - SHOW: Tam's bakery argument now has a remark ("Their cinnamon buns are the best in Aster."), revealed in its own frame as Neither, with the take-it-out test.
   - GUIDE: the garden argument has a remark ("The garden looks lovely this year."), and the hint names the test.
   - PRACTICE: Lena's argument has a tempting remark ("Lena is the best rower in the harbor.").
   - APPLY: the ferry argument, now without being told a remark is there.
   - Every sentence has a `why` saying why it is or isn't part of the reasoning. A remark's why shows on success. On a guided step, the second miss on a sentence shows its why; on other steps, the third.
2. **The Adventure Gate shows preparation.**
   - Your next (or first) adventure and the skills that help with it, each marked in words: ✓ learned / started / ready to study, with where / opens later.
   - Then Learned, Ready to study now and Opening in a later version, the Lantern, and all eight adventures in a collapsible list.
   - It says plainly that Academy practice helps in the adventures and that nothing is locked.
3. **Two lantern discoveries**, each with a visible clue nearby and a hidden card.
   - **The Heap.** A sand heap with a chalk stub inside the Paradox Garden's hedge; by lantern light, chalk marks give the heap argument. Three answers, none graded wrong (an exact unknown line / a vague word with clear cases / no heaps), each explained.
   - **Turned Around.** Imani's black cat by the Deduction Hall; by lantern light, charcoal on the wall says ALL RAVENS ARE BLACK, SO ALL BLACK THINGS ARE RAVENS. Two wrong answers are explained and asked again ("it says the same thing" / "so the first sentence must be false too"); the cat is the counterexample.
   - Oren's hints point to the visible clue, never the hidden thing.
4. **Socrates is worth revisiting.**
   - After his card, a second imagined conversation, labelled as imagined: Dion's "a true friend always agrees with you". Socrates asks about one case (a friend who warns you off a leaky boat in a storm), and Dion grants that the friend is a true friend.
   - Two plausible wrong answers are explained and asked again: redefining "true friend" so no case could count, and "mostly" in place of "always".
   - Afterwards Socrates offers to go through it again. It gives no card, so replaying it awards nothing.

Unchanged: all mission text, puzzles, answers and evidence (`content.js` and `mission*.js` are identical to v0.7.0), the campaign save format, backups, replays. Older Academy saves load (the new `done` record is optional).

## Summary

| Result | Count |
|---|---|
| Passed | 77 browser runs, plus `check_content.js`, `backup-unit.js` (215 checks), `academy_content.js`, `academy_content.js --mutate` (15 of 15 mistakes caught) and the two static compatibility checks; random play: seeds 51–60, 10 of 10 passed (10 more browser runs, 87 in all) |
| Failed | 0 |
| Interrupted | 0 |

## What ran

New or extended for v0.7.1:
- **`tests/academy_content.js`:** a new rule that nothing may first appear in a bench's final step.
  - Each step's concepts are derived, not typed in: sentence roles; counterexample / fits the claim / outside the condition; valid / invalid; the kind of situation (breaks the argument / a premise false / conclusion true); clue types.
  - Text-only demonstrations declare what they show (`shows`).
  - Sentence roles must also be practised with help before the final step, and every tagged sentence needs a `why`.
  - Also new: the second Socrates scene (labelled; one rewarded answer; wrong answers lead back to the question) and every lantern find (not blocking the path, stops the lantern hint once found, a hidden card, a visible clue within 3 tiles that doesn't name the lantern or the secret).
  - The v0.7.0 rule "a remark only appears in the final step" encoded the gap GPT found, and was removed.
- **Proof the new rule bites:** run on the real v0.7.0 `academy.js`, it reports "neither is in the final step but not shown first" and "never practised with help". It also lists v0.7.0's text-only demonstrations, which had no `shows` declarations then.
- **`--mutate`:** 15 deliberate mistakes, all caught. The six new ones:
  - the v0.7.0 remark gap itself;
  - a remark shown but never practised with help;
  - a clue type first used in the final puzzle;
  - a second Socrates scene rewarding the redefinition;
  - a hidden find that blocks the path;
  - a visible clue that names the lantern.
- **`tests/academy.py` (iPhone 13, touch): 68 checks.** New since v0.7.0:
  - The Gate before any study: nothing learned; five skills ready to study, each saying where; five opening later; the first adventure named; "helps" and "Nothing is locked" said.
  - The first bench's demonstration shows a remark labelled Neither.
  - With help, a second wrong mark on the remark shows its explanation.
  - Socrates' second scene, with both wrong answers explained and asked again, then accepted; revisiting and replaying it awards no card.
  - For the Heap and Turned Around:
    - Oren points to the visible clue;
    - the hidden chalk or charcoal is not on screen, not tappable and never announced before the lantern is raised beside it;
    - the question is answered and the card awarded once;
    - a second visit gives nothing new;
    - the heap's answer is ungraded ("ok") and the converse's two wrong answers are explained.
  - The album holds 9 cards, each with its use; the title shows "9 of 9" after a reload.
  - After study, the Gate lists the five open skills as learned.
  - All v0.7.0 checks still pass, including campaign storage compared byte for byte before and after Academy play.
- `tests/academy.py K` (desktop, keyboard only for the workshops): the same plus arrow keys in the grid. 69 checks.

Unchanged suites on the frozen build: `check_content.js`; `backup-unit.js`; `regress.py`, `route_a.py`, `routes.py` B C D E F G O P W, `resume.py`, `touch.py`, `smoke.py`, `controls.py`, `paging.py`; `mission2.py` A B C H P T; `mission3.py`–`mission6.py` A B C T; `mission7.py` A B C D T; `mission8.py` A B C T; `campaign.py`; `persist.py` S R C M; `replay.py` R F O; `backup_browser.py`; `a11y.py` N K S; `oldsafari.py` on four viewports; `hintwalk.py` 1–8.

Random play (seeds 51–60, run separately on the same frozen build because the whole suite exceeds a 2-hour command limit): all 10 passed. 51 iPhone SE 1053 steps, 13 reloads, ended in Mission 1; 52 iPad Mini 921, 13, Mission 3; 53 iPhone SE 969, 6, Mission 4; 54 iPhone SE 1203, 13, Mission 5; 55 iPhone 13 1211, 13, Mission 8; 56 iPhone 13 782, 13, Mission 7; 57 iPhone 13 286, 4, Mission 8; 58 iPhone SE 1184, 13, Mission 2; 59 iPhone SE 1185, 13, Mission 8; 60 iPad Mini 834, 9, Mission 6. Random play does not enter the Academy.

**Static compatibility:** the JavaScript check has 0 errors for Safari / iOS 13+. The CSS feature list is identical to v0.7.0's (the `::marker` note from v0.7.0 still applies).

**Looked at:** screenshots at iPhone 13 and 1280×800 desktop size (Chromium) of the Gate (fresh, and its preparation lists), the remark frame, the guided remark explanation, the Socrates follow-up and its wrong-answer card, the heap and the hall wall before and after the lantern. Three things were fixed after looking:
- doubled punctuation in the feedback quotes;
- the raven writing sat off the wall's edge and was hidden behind the player;
- with the lantern up, the cat was nearer than the writing, and white chalk barely showed on the cream wall. Now: charcoal on the wall, cat two tiles along.

## NOT RUN

- WebKit / Safari, a real iPhone or iPad, a screen reader.
- Whether the new parts are fun or clear to a young player.
- GPT's review of v0.7.1.

## Concerns for GPT's judgment

1. **Deduction Hall clue types.** The final puzzle uses "not next to" and "somewhere to the left". Both are demonstrated (the demonstration uses every clue type), but neither appears in the guided or practice puzzle (Kit, Lou, Max, Nia, Oli). The new rule passes, because both appear before the final step. A stricter rule ("practised with help", as now required for sentence roles) would need a changed practice puzzle. Not changed, because it wasn't in scope.
2. **The heap question grades no view wrong.** All three answers get "Worth noticing" feedback, following the rule that defensible philosophical positions aren't graded. GPT may want to check the three summaries ("some", "many", "a few" philosophers) for fairness.
3. **Prerequisites stay advisory.** As instructed: several skills the adventures name (cause and correlation, conditionals, fair samples, weighing sources, steelmanning) have no Academy area yet.
4. **Academy progress is still not in save backups** (unchanged since v0.7.0; it needs a backup-format change with migration).
